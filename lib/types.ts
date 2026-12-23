// Client-safe types & helpers — no fs/path imports here.
// This file can be imported from both server and client components.

export type Product = {
  id: string;
  name: string;
  tagline: string;
  description: string;
  price: number;
  unit: string;
  weight: string;
  shelfLife: string;
  casePack: string;
  tag?: string;
  image: string;
  inStock: boolean;
  // Category for filtering on the catalogue page
  category?: string;        // slug e.g. "talh"
  categoryMn?: string;      // display e.g. "Талх"
  categoryEn?: string;      // display e.g. "Bread"
  // Optional Mongolian translations. If left blank, the site falls back
  // to the English field above — so adding products without translating
  // them never breaks the page, it just won't show Mongolian for that item.
  nameMn?: string;
  taglineMn?: string;
  descriptionMn?: string;
  tagMn?: string;
  shelfLifeMn?: string;
  casePackMn?: string;
  unitMn?: string;
};

export type Lang = "en" | "mn";

const LOCALIZABLE_FIELDS = ["name", "tagline", "description", "tag", "shelfLife", "casePack", "unit"] as const;
type LocalizableField = (typeof LOCALIZABLE_FIELDS)[number];

export function localized(product: Product, field: LocalizableField, lang: Lang): string {
  const record = product as unknown as Record<string, string | undefined>;
  if (lang === "mn") {
    const mnValue = record[`${field}Mn`];
    if (mnValue) return mnValue;
  }
  return record[field] || "";
}

export type OrderItem = {
  productId: string;
  name: string;
  qty: number;
  price: number;
};

export type OrderStatus = "pending" | "confirmed" | "fulfilled" | "cancelled";

// Result of the "new order" email to the bakery team.
//   sent    – delivered to the SMTP server
//   failed  – SMTP configured but sending failed (see server logs)
//   skipped – SMTP not configured yet (nothing was attempted)
export type NotifyStatus = "sent" | "failed" | "skipped";

// What we remember about a returning customer's store. Safe to send to the browser.
export type CustomerProfile = {
  storeName: string;
  phone: string;
  address: string;
};

export type Order = {
  id: string;
  createdAt: string;
  storeName: string;
  contactName: string;
  phone: string;
  address: string;
  notes?: string;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  customerId?: string;
  notify?: NotifyStatus;
};

export function formatPrice(price: number): string {
  return price.toLocaleString("en-US") + "₮";
}

// Shared by the order form (client) and submitOrderAction (server) so both
// agree on what a usable phone number is: at least 6 digits, nothing but
// digits and common separators.
export function isValidPhone(phone: string): boolean {
  const trimmed = phone.trim();
  if (!/^[+\d\s()-]+$/.test(trimmed)) return false;
  return (trimmed.match(/\d/g) || []).length >= 6;
}
