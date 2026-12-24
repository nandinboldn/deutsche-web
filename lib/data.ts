// Server-only data access. Never import this file from a "use client"
// component — import from "@/lib/types" instead.
//
// Storage
// -------
// • Production on Vercel: serverless functions have a READ-ONLY disk, so the
//   data lives in Redis (Upstash, free tier) and is reached over its REST API.
//   Enabled automatically when UPSTASH_REDIS_REST_URL/_TOKEN (or Vercel's
//   KV_REST_API_URL/_TOKEN) are set.
// • Local development (no Redis variables): plain JSON files in ./data.
// In both modes the JSON files in ./data are the starting data: a key that
// has never been written to Redis is read from the matching file.

import fs from "fs";
import path from "path";
import { Product, Order, OrderStatus, NotifyStatus } from "./types";

export { formatPrice } from "./types";
export type { Product, Order, OrderItem, OrderStatus } from "./types";

const dataDir = path.join(process.cwd(), "data");

const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "";
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";
const useRedis = Boolean(REDIS_URL && REDIS_TOKEN);

type Collection = "products" | "orders" | "customers";

function filePath(name: Collection) {
  return path.join(dataDir, `${name}.json`);
}

function readFile<T>(name: Collection, fallback: T): T {
  try {
    const file = filePath(name);
    if (!fs.existsSync(file)) return fallback;
    const raw = fs.readFileSync(file, "utf-8");
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

async function redisCommand(cmd: string[]): Promise<unknown> {
  const res = await fetch(REDIS_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${REDIS_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmd),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Redis HTTP ${res.status}`);
  const json = (await res.json()) as { result?: unknown; error?: string };
  if (json.error) throw new Error(`Redis: ${json.error}`);
  return json.result;
}

const redisKey = (name: Collection) => `deutsche:${name}`;

// strict = true is used before a write: if the current value cannot be read we
// must stop, otherwise a failed read would be replaced by the starting data.
async function load<T>(name: Collection, fallback: T, strict = false): Promise<T> {
  if (!useRedis) return readFile<T>(name, fallback);
  try {
    const raw = await redisCommand(["GET", redisKey(name)]);
    if (typeof raw === "string" && raw) return JSON.parse(raw) as T;
    return readFile<T>(name, fallback); // never written yet → starting data
  } catch (err) {
    if (strict) throw err;
    console.error(`[data] could not read ${name} from Redis, using bundled copy:`, err);
    return readFile<T>(name, fallback);
  }
}

async function save(name: Collection, data: unknown): Promise<void> {
  if (useRedis) {
    await redisCommand(["SET", redisKey(name), JSON.stringify(data)]);
    return;
  }
  if (process.env.VERCEL) {
    throw new Error(
      "Өгөгдлийн сан тохируулаагүй байна: Vercel дээр файл руу бичих боломжгүй. " +
        "UPSTASH_REDIS_REST_URL болон UPSTASH_REDIS_REST_TOKEN хувьсагчийг тохируулна уу (README-г үзнэ үү)."
    );
  }
  const file = filePath(name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

// Read-modify-write helper for writes.
async function mutate<T>(name: Collection, fn: (current: T[]) => T[] | void): Promise<void> {
  const current = await load<T[]>(name, [], true);
  const next = fn(current) ?? current;
  await save(name, next);
}

// ───────── Products ─────────

export async function getProducts(): Promise<Product[]> {
  return load<Product[]>("products", []);
}

export async function getInStockProducts(): Promise<Product[]> {
  return (await getProducts()).filter((p) => p.inStock);
}

export async function getProduct(id: string): Promise<Product | undefined> {
  return (await getProducts()).find((p) => p.id === id);
}

export async function addProduct(product: Product): Promise<void> {
  await mutate<Product>("products", (products) => {
    products.push(product);
  });
}

export async function updateProduct(id: string, updates: Partial<Product>): Promise<void> {
  await mutate<Product>("products", (products) => {
    const idx = products.findIndex((p) => p.id === id);
    if (idx !== -1) products[idx] = { ...products[idx], ...updates };
  });
}

export async function deleteProduct(id: string): Promise<void> {
  await mutate<Product>("products", (products) => products.filter((p) => p.id !== id));
}

// ───────── Orders ─────────

export async function getOrders(): Promise<Order[]> {
  const orders = await load<Order[]>("orders", []);
  return orders.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function getOrder(id: string): Promise<Order | undefined> {
  return (await getOrders()).find((o) => o.id === id);
}

export async function addOrder(order: Order): Promise<void> {
  await mutate<Order>("orders", (orders) => {
    orders.push(order);
  });
}

export async function updateOrderStatus(id: string, status: OrderStatus): Promise<void> {
  await mutate<Order>("orders", (orders) => {
    const o = orders.find((x) => x.id === id);
    if (o) o.status = status;
  });
}

export async function setOrderNotify(id: string, notify: NotifyStatus): Promise<void> {
  await mutate<Order>("orders", (orders) => {
    const o = orders.find((x) => x.id === id);
    if (o) o.notify = notify;
  });
}

export async function getLastOrderForCustomer(customerId: string): Promise<Order | undefined> {
  // getOrders() is already sorted newest first.
  return (await getOrders()).find((o) => o.customerId === customerId);
}

export async function getPendingOrderCount(): Promise<number> {
  return (await getOrders()).filter((o) => o.status === "pending").length;
}

// ───────── Customers ─────────
// A customer record is created automatically with the first order and is tied
// to one browser through a random token kept in a long-lived cookie. There is
// no password: the token *is* the login. The record only holds what the order
// form already asks for (store name, phone, address).

export type CustomerRecord = {
  id: string;
  token: string;
  storeName: string;
  phone: string;
  address: string;
  createdAt: string;
  lastOrderAt?: string;
};

async function getCustomers(): Promise<CustomerRecord[]> {
  return load<CustomerRecord[]>("customers", []);
}

export async function getCustomerByToken(token: string): Promise<CustomerRecord | undefined> {
  if (!token) return undefined;
  return (await getCustomers()).find((c) => c.token === token);
}

export async function createCustomer(customer: CustomerRecord): Promise<void> {
  await mutate<CustomerRecord>("customers", (customers) => {
    customers.push(customer);
  });
}

export async function updateCustomer(id: string, updates: Partial<CustomerRecord>): Promise<void> {
  await mutate<CustomerRecord>("customers", (customers) => {
    const idx = customers.findIndex((c) => c.id === id);
    if (idx !== -1) customers[idx] = { ...customers[idx], ...updates };
  });
}
