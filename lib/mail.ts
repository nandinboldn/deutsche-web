// Server-only: "new order" email to the bakery team.
//
// Configure with environment variables (put them in .env.local):
//   SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS
//   ORDER_NOTIFY_TO    – who receives new-order emails (comma separated)
//   ORDER_NOTIFY_FROM  – optional "From" header, defaults to SMTP_USER
//   SITE_URL           – optional, adds a link to /admin/orders in the email
//
// If SMTP_HOST or ORDER_NOTIFY_TO is missing nothing is sent ("skipped"), so the
// site keeps working before email is set up. A failed send never blocks an order.

import nodemailer from "nodemailer";
import { Order, NotifyStatus, formatPrice } from "./types";

const SEND_TIMEOUT_MS = 8000;

type MailConfig = {
  host: string;
  port: number;
  secure: boolean;
  user?: string;
  pass?: string;
  to: string[];
  from: string;
};

function readConfig(): MailConfig | null {
  const host = (process.env.SMTP_HOST || "").trim();
  const to = (process.env.ORDER_NOTIFY_TO || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (!host || to.length === 0) return null;

  const port = parseInt(process.env.SMTP_PORT || "587", 10) || 587;
  const secure = (process.env.SMTP_SECURE || "").toLowerCase() === "true" || port === 465;
  const user = (process.env.SMTP_USER || "").trim() || undefined;
  const pass = process.env.SMTP_PASS || undefined;
  const from = (process.env.ORDER_NOTIFY_FROM || "").trim() || (user ? `Deutsche Bäckerei <${user}>` : "orders@localhost");
  return { host, port, secure, user, pass, to, from };
}

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function oneLine(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

export function buildOrderEmail(order: Order, returning: boolean) {
  const adminUrl = process.env.SITE_URL
    ? `${process.env.SITE_URL.replace(/\/$/, "")}/admin/orders`
    : "";
  const when = new Date(order.createdAt).toLocaleString("mn-MN", { timeZone: "Asia/Ulaanbaatar" });

  const subject = oneLine(
    `Шинэ захиалга #${order.id} — ${order.storeName} — ${formatPrice(order.total)}`
  );

  const lines = order.items.map((i) => `${i.qty} × ${i.name} — ${formatPrice(i.price * i.qty)}`);
  const text = [
    `Шинэ захиалга #${order.id}${returning ? " (тогтмол харилцагч)" : " (шинэ харилцагч)"}`,
    "",
    `Дэлгүүр: ${order.storeName}`,
    `Утас: ${order.phone}`,
    `Хаяг: ${order.address}`,
    order.notes ? `Тэмдэглэл: ${order.notes}` : "",
    "",
    ...lines,
    "",
    `Нийт: ${formatPrice(order.total)}`,
    `Огноо: ${when}`,
    adminUrl ? `\nЗахиалгууд: ${adminUrl}` : "",
  ]
    .filter((l, idx, arr) => l !== "" || arr[idx - 1] !== "")
    .join("\n");

  const rows = order.items
    .map(
      (i) => `<tr>
        <td style="padding:8px 12px;border-bottom:1px solid #eee">${i.qty} × ${esc(i.name)}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #eee;text-align:right;white-space:nowrap">${esc(formatPrice(i.price * i.qty))}</td>
      </tr>`
    )
    .join("");

  const html = `<!doctype html><html><body style="margin:0;background:#F4F1EA;font-family:Arial,Helvetica,sans-serif;color:#191918">
  <div style="max-width:560px;margin:0 auto;padding:24px">
    <div style="background:#468456;color:#F4F1EA;padding:18px 20px">
      <div style="font-size:12px;letter-spacing:.12em;text-transform:uppercase;opacity:.8">Шинэ захиалга${returning ? " · тогтмол харилцагч" : " · шинэ харилцагч"}</div>
      <div style="font-size:22px;font-weight:bold;margin-top:4px">#${esc(order.id)} · ${esc(formatPrice(order.total))}</div>
    </div>
    <div style="background:#fff;padding:20px">
      <p style="margin:0 0 4px;font-size:18px;font-weight:bold">${esc(order.storeName)}</p>
      <p style="margin:0 0 4px"><a href="tel:${esc(order.phone)}" style="color:#468456;font-weight:bold;text-decoration:none">${esc(order.phone)}</a></p>
      <p style="margin:0 0 16px;color:#555">${esc(order.address)}</p>
      <table style="width:100%;border-collapse:collapse;font-size:14px">${rows}
        <tr><td style="padding:12px;font-weight:bold">Нийт</td><td style="padding:12px;text-align:right;font-weight:bold">${esc(formatPrice(order.total))}</td></tr>
      </table>
      ${order.notes ? `<p style="margin:16px 0 0;padding:12px;background:#F4F1EA;font-size:14px"><strong>Тэмдэглэл:</strong> ${esc(order.notes)}</p>` : ""}
      ${adminUrl ? `<p style="margin:20px 0 0"><a href="${esc(adminUrl)}" style="display:inline-block;background:#191918;color:#F4F1EA;padding:12px 20px;text-decoration:none;font-size:12px;letter-spacing:.12em;text-transform:uppercase">Захиалгууд үзэх</a></p>` : ""}
      <p style="margin:20px 0 0;font-size:12px;color:#999">${esc(when)}</p>
    </div>
  </div></body></html>`;

  return { subject, text, html };
}

export async function sendNewOrderEmail(order: Order, returning: boolean): Promise<NotifyStatus> {
  const config = readConfig();
  if (!config) {
    console.warn("[mail] SMTP_HOST / ORDER_NOTIFY_TO not set — new-order email skipped.");
    return "skipped";
  }

  try {
    const transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: config.user && config.pass ? { user: config.user, pass: config.pass } : undefined,
      connectionTimeout: SEND_TIMEOUT_MS,
      greetingTimeout: SEND_TIMEOUT_MS,
      socketTimeout: SEND_TIMEOUT_MS,
    });
    const { subject, text, html } = buildOrderEmail(order, returning);
    await transporter.sendMail({ from: config.from, to: config.to, subject, text, html });
    return "sent";
  } catch (err) {
    console.error("[mail] Failed to send new-order email:", err);
    return "failed";
  }
}
