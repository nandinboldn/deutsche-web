"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { randomUUID } from "crypto";
import {
  addProduct,
  updateProduct,
  deleteProduct,
  addOrder,
  updateOrderStatus,
  setOrderNotify,
  getProducts,
  createCustomer,
  updateCustomer,
  Product,
  OrderItem,
  OrderStatus,
} from "./data";
import { SESSION_COOKIE, ADMIN_PASSWORD } from "./auth";
import { CUSTOMER_COOKIE, CUSTOMER_COOKIE_MAX_AGE, getCurrentCustomer } from "./customer";
import { sendNewOrderEmail } from "./mail";
import { isValidPhone } from "./types";

// ───────── Auth ─────────

export async function loginAction(formData: FormData) {
  const password = String(formData.get("password") || "");
  if (password === ADMIN_PASSWORD) {
    cookies().set(SESSION_COOKIE, "authenticated", {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });
    redirect("/admin");
  }
  redirect("/admin/login?error=1");
}

export async function logoutAction() {
  cookies().delete(SESSION_COOKIE);
  redirect("/admin/login");
}

// ───────── Products (admin only — protected by middleware) ─────────

function readProductForm(formData: FormData): Omit<Product, "id"> {
  return {
    name: String(formData.get("name") || ""),
    tagline: String(formData.get("tagline") || ""),
    description: String(formData.get("description") || ""),
    price: parseFloat(String(formData.get("price") || "0")) || 0,
    unit: String(formData.get("unit") || "per case"),
    weight: String(formData.get("weight") || ""),
    shelfLife: String(formData.get("shelfLife") || ""),
    casePack: String(formData.get("casePack") || ""),
    tag: String(formData.get("tag") || ""),
    image: String(formData.get("image") || ""),
    inStock: formData.get("inStock") === "on",
    category: String(formData.get("category") || "other"),
    categoryMn: String(formData.get("categoryMn") || ""),
    categoryEn: String(formData.get("categoryEn") || ""),
    nameMn: String(formData.get("nameMn") || ""),
    taglineMn: String(formData.get("taglineMn") || ""),
    descriptionMn: String(formData.get("descriptionMn") || ""),
    tagMn: String(formData.get("tagMn") || ""),
    shelfLifeMn: String(formData.get("shelfLifeMn") || ""),
    casePackMn: String(formData.get("casePackMn") || ""),
    unitMn: String(formData.get("unitMn") || ""),
  };
}

export async function createProductAction(formData: FormData) {
  const product: Product = { id: randomUUID(), ...readProductForm(formData) };
  await addProduct(product);
  revalidatePath("/");
  revalidatePath("/admin/products");
  redirect("/admin/products");
}

export async function updateProductAction(formData: FormData) {
  const id = String(formData.get("id"));
  await updateProduct(id, readProductForm(formData));
  revalidatePath("/");
  revalidatePath("/admin/products");
  redirect("/admin/products");
}

export async function deleteProductAction(formData: FormData) {
  const id = String(formData.get("id"));
  await deleteProduct(id);
  revalidatePath("/");
  revalidatePath("/admin/products");
}

// ───────── Orders ─────────

export async function submitOrderAction(formData: FormData) {
  // 1. Items — only trust the product ids and quantities from the browser.
  //    Name and price always come from the server-side catalogue, and products
  //    that are out of stock or deleted are dropped.
  let requested: { productId?: string; qty?: number }[] = [];
  try {
    const parsed = JSON.parse(String(formData.get("items") || "[]"));
    if (Array.isArray(parsed)) requested = parsed;
  } catch {
    requested = [];
  }

  const catalogue = new Map((await getProducts()).map((p) => [p.id, p]));
  const items: OrderItem[] = [];
  for (const line of requested) {
    const product = line.productId ? catalogue.get(String(line.productId)) : undefined;
    const qty = Math.min(Math.floor(Number(line.qty)), 9999);
    if (!product || !product.inStock || !Number.isFinite(qty) || qty <= 0) continue;
    items.push({ productId: product.id, name: product.name, qty, price: product.price });
  }

  if (items.length === 0) {
    redirect("/order?error=empty");
  }

  // 2. Contact details
  const storeName = String(formData.get("storeName") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const address = String(formData.get("address") || "").trim();
  if (!storeName || !address || !isValidPhone(phone)) {
    redirect("/order?error=details");
  }

  // 3. Customer account. Returning browsers are recognised by their cookie and
  //    their saved details are refreshed with whatever was just submitted.
  //    First-time customers get an account created automatically (unless they
  //    untick "remember me"), so the next order is one tap.
  const now = new Date().toISOString();
  let customer = await getCurrentCustomer();
  const returning = Boolean(customer);
  if (customer) {
    await updateCustomer(customer.id, { storeName, phone, address, lastOrderAt: now });
  } else if (formData.get("remember") === "1") {
    customer = {
      id: randomUUID().slice(0, 8),
      token: randomUUID() + randomUUID(),
      storeName,
      phone,
      address,
      createdAt: now,
      lastOrderAt: now,
    };
    await createCustomer(customer);
    cookies().set(CUSTOMER_COOKIE, customer.token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: CUSTOMER_COOKIE_MAX_AGE,
      path: "/",
    });
  }

  // 4. Save the order
  const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const order = {
    id: randomUUID().slice(0, 6).toUpperCase(),
    createdAt: now,
    storeName,
    contactName: String(formData.get("contactName") || ""),
    phone,
    address,
    notes: String(formData.get("notes") || "").trim(),
    items,
    total,
    status: "pending" as OrderStatus,
    customerId: customer?.id,
  };
  await addOrder(order);

  // 5. Tell the team. Failure is recorded on the order but never blocks the customer.
  const mnNames = new Map(
    [...catalogue.values()].map((p) => [p.id, p.nameMn || p.name])
  );
  const notify = await sendNewOrderEmail(
    { ...order, items: items.map((i) => ({ ...i, name: mnNames.get(i.productId) || i.name })) },
    returning
  );
  await setOrderNotify(order.id, notify);

  revalidatePath("/admin/orders");
  redirect(`/order/confirmation?id=${order.id}`);
}

// "Not your store?" — forget this browser's customer account.
export async function forgetCustomerAction() {
  cookies().delete(CUSTOMER_COOKIE);
  redirect("/order");
}

export async function updateOrderStatusAction(formData: FormData) {
  const id = String(formData.get("id"));
  const status = String(formData.get("status")) as OrderStatus;
  await updateOrderStatus(id, status);
  revalidatePath("/admin/orders");
}
