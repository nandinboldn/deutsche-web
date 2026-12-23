"use client";

import { createPortal } from "react-dom";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { CustomerProfile, Product, formatPrice, isValidPhone, localized } from "@/lib/types";
import { submitOrderAction, forgetCustomerAction } from "@/lib/actions";
import { useLanguage } from "./LanguageProvider";
import { t, itemsSelectedText } from "@/lib/i18n";

// Desired display order for categories on the order page
const CATEGORY_ORDER = ["talh", "naiin-boov", "jignmeg", "bialuu", "belen"];

export default function OrderForm({ products, initialProductId, phone, profile, lastOrder }: {
  products: Product[];
  initialProductId?: string;
  phone: string;
  // Set when the browser belongs to a returning customer (see lib/customer.ts)
  profile?: CustomerProfile;
  lastOrder?: { items: { productId: string; qty: number }[] };
}) {
  const { lang } = useLanguage();
  const [qty, setQty] = useState<Record<string, number>>(() =>
    initialProductId ? { [initialProductId]: 1 } : {}
  );

  const formRef = useRef<HTMLFormElement>(null);
  const contactRef = useRef<HTMLDivElement>(null);

  // Returning customers see their saved details as a compact card; "Edit" reveals the inputs.
  const [editing, setEditing] = useState(false);
  const [reordered, setReordered] = useState(false);
  const [switching, startSwitching] = useTransition();
  // True from the moment the order form is submitted until the server answers.
  // Drives the full-screen loader and stops a second tap from sending a duplicate order.
  const [submitting, setSubmitting] = useState(false);
  const collapsed = Boolean(profile) && !editing;

  // Portal mount — avoids transform-ancestor breaking position:fixed
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  const items = useMemo(() =>
    products.filter((p) => (qty[p.id] || 0) > 0)
      .map((p) => ({ productId: p.id, name: p.name, qty: qty[p.id], price: p.price })),
    [qty, products]
  );

  // Group products by category, sorted by CATEGORY_ORDER
  const grouped = useMemo(() => {
    const groups = new Map<string, Product[]>();
    for (const p of products) {
      const cat = p.category ?? "other";
      if (!groups.has(cat)) groups.set(cat, []);
      groups.get(cat)!.push(p);
    }
    return [...groups.entries()].sort(([a], [b]) => {
      const ia = CATEGORY_ORDER.indexOf(a);
      const ib = CATEGORY_ORDER.indexOf(b);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
  }, [products]);

  // Last order, limited to products that are still in stock, priced at today's prices
  const reorder = useMemo(() => {
    if (!lastOrder) return null;
    const byId = new Map(products.map((p) => [p.id, p]));
    const lines = lastOrder.items.filter((i) => i.qty > 0 && byId.has(i.productId));
    if (lines.length === 0) return null;
    return {
      lines,
      units: lines.reduce((sum, i) => sum + i.qty, 0),
      sum: lines.reduce((sum, i) => sum + byId.get(i.productId)!.price * i.qty, 0),
      missing: lastOrder.items.length - lines.length,
    };
  }, [lastOrder, products]);

  const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const itemCount = items.reduce((sum, i) => sum + i.qty, 0);

  function setQuantity(id: string, value: number) {
    setQty((prev) => ({ ...prev, [id]: Math.max(0, value) }));
  }

  function loadLastOrder() {
    if (!reorder) return;
    setQty(Object.fromEntries(reorder.lines.map((i) => [i.productId, i.qty])));
    setReordered(true);
  }

  function switchStore() {
    startSwitching(() => { void forgetCustomerAction(); });
  }

  function handleOrderClick() {
    if (!formRef.current || submitting) return;

    const value = (name: string) =>
      (formRef.current!.querySelector(`[name="${name}"]`) as HTMLInputElement | null)?.value?.trim() ?? "";

    const isContactFilled = value("storeName") && value("address") && isValidPhone(value("phone"));

    if (!isContactFilled) {
      // Make sure the inputs are visible, then bring the person to them
      setEditing(true);
      setTimeout(() => {
        contactRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 0);
      return;
    }

    formRef.current.requestSubmit();
  }

  // The action is wrapped so we can clear the loader if the server sends us back to
  // the form (e.g. validation error). On success the page navigates away and this
  // component unmounts, so the loader stays up until the confirmation page appears.
  async function handleAction(formData: FormData) {
    try {
      await submitOrderAction(formData);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <form
        ref={formRef}
        action={handleAction}
        onKeyDown={(e) => {
          // The visible submit button lives in the sticky bar (outside the <form>), so the
          // browser has no default button for Enter / the phone keyboard's "Go" key.
          // Route it through the same checks as the button.
          const el = e.target as HTMLInputElement;
          if (e.key === "Enter" && el.tagName === "INPUT" && el.type !== "checkbox") {
            e.preventDefault();
            if (itemCount > 0) handleOrderClick();
          }
        }}
        onSubmit={(e) => {
          // Fires for the sticky-bar button and for Enter in a field. Runs before the
          // action starts, as an urgent update, so the loader shows instantly.
          if (submitting) { e.preventDefault(); return; }
          setSubmitting(true);
        }}
        className="max-w-screen-xl mx-auto pb-24"
      >
        <input type="hidden" name="items" value={JSON.stringify(items)} />

        {/* Repeat last order — only for returning customers */}
        {reorder && (
          <div className="px-5 sm:px-12 lg:px-20 mb-8">
            <div className="max-w-xl border border-charcoal/10 bg-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="flex-1 min-w-0">
                <div className="section-label text-charcoal/40 mb-1">{t(lang, "reorderTitle")}</div>
                <div className="text-sm text-charcoal">
                  {lang === "mn"
                    ? `${reorder.lines.length} төрөл · ${reorder.units} ширхэг · ${formatPrice(reorder.sum)}`
                    : `${reorder.lines.length} product${reorder.lines.length === 1 ? "" : "s"} · ${reorder.units} pcs · ${formatPrice(reorder.sum)}`}
                </div>
                {reorder.missing > 0 && (
                  <div className="text-xs text-charcoal/40 mt-1">
                    {lang === "mn"
                      ? `${reorder.missing} бараа одоогоор байхгүй`
                      : `${reorder.missing} item${reorder.missing === 1 ? " is" : "s are"} currently unavailable`}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={loadLastOrder}
                className="btn-primary justify-center sm:flex-shrink-0 !px-4 !py-3"
              >
                {reordered ? "✓ " : ""}{t(lang, "reorderBtn")}
              </button>
            </div>
          </div>
        )}

        {/* Product selection */}
        <div className="px-5 sm:px-12 lg:px-20 mb-10">
          <div className="section-label text-charcoal/40 mb-6 flex items-center gap-4">
            {t(lang, "selectProductsLabel")}
            <span className="flex-1 h-px bg-charcoal/8" />
          </div>
          <div className="space-y-8">
            {grouped.map(([cat, catProducts]) => {
              const first = catProducts[0];
              const catLabel = lang === "mn"
                ? (first.categoryMn ?? cat)
                : (first.categoryEn ?? cat);
              return (
                <div key={cat}>
                  {/* Category header */}
                  <div className="section-label text-charcoal/35 mb-3 flex items-center gap-3">
                    {catLabel}
                    <span className="flex-1 h-px bg-charcoal/8" />
                    <span className="text-charcoal/20 normal-case font-normal">
                      {catProducts.length}
                    </span>
                  </div>
                  {/* Products in this category */}
                  <div className="space-y-3">
                    {catProducts.map((p) => {
                      const q = qty[p.id] || 0;
                      const name = localized(p, "name", lang);
                      const unit = localized(p, "unit", lang);
                      return (
                        <div key={p.id} className={`flex items-center gap-4 border p-4 sm:p-5 transition-all duration-200 ${
                          q > 0 ? "border-brand-green bg-brand-green/5" : "border-charcoal/10 bg-white"
                        } ${!p.inStock ? "opacity-40 pointer-events-none" : ""}`}>
                          <img src={p.image} alt={name} className="w-14 h-14 sm:w-16 sm:h-16 object-cover flex-shrink-0 rounded" />
                          <div className="flex-1 min-w-0">
                            <div className="font-serif font-bold text-[15px] text-charcoal truncate">{name}</div>
                            <div className="text-xs text-charcoal/45 mt-0.5">{formatPrice(p.price)} · {unit}</div>
                          </div>
                          <div className="flex items-center gap-3 flex-shrink-0">
                            <button type="button" onClick={() => setQuantity(p.id, q - 1)}
                              className="w-9 h-9 border border-charcoal/15 flex items-center justify-center text-lg text-charcoal hover:bg-charcoal/5 transition-colors">−</button>
                            <span className="w-6 text-center font-medium text-sm tabular-nums text-charcoal">{q}</span>
                            <button type="button" onClick={() => setQuantity(p.id, q + 1)}
                              className="w-9 h-9 bg-charcoal text-flour flex items-center justify-center text-lg hover:bg-charcoal-soft transition-colors">+</button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Contact details */}
        <div ref={contactRef} className="px-5 sm:px-12 lg:px-20 mb-10 scroll-mt-24">
          <div className="section-label text-charcoal/40 mb-6 flex items-center gap-4">
            {t(lang, "yourDetailsLabel")}
            <span className="flex-1 h-px bg-charcoal/8" />
          </div>

          <div className="space-y-4 max-w-xl">
            {/* Saved details card (returning customer, not editing) */}
            {profile && collapsed && (
              <div className="border border-brand-green bg-brand-green/5 p-4 sm:p-5">
                <div className="section-label text-brand-green mb-2">{t(lang, "welcomeBack")}</div>
                <div className="font-serif font-bold text-lg text-charcoal leading-snug">{profile.storeName}</div>
                <div className="text-sm text-charcoal/60 mt-1">{profile.phone}</div>
                <div className="text-sm text-charcoal/60">{profile.address}</div>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-4">
                  <button type="button" onClick={() => setEditing(true)}
                    className="section-label text-charcoal underline underline-offset-4 decoration-charcoal/30 hover:decoration-charcoal">
                    {t(lang, "editDetails")}
                  </button>
                  <button type="button" onClick={switchStore} disabled={switching}
                    className="section-label text-charcoal/45 hover:text-charcoal disabled:opacity-40">
                    {t(lang, "notYouBtn")}
                  </button>
                </div>
              </div>
            )}

            {/* Inputs stay in the DOM (just hidden) while the card is shown, so the saved
                values are still submitted. Keyed so they reset when the customer switches. */}
            <div key={profile ? "known" : "new"} className={`space-y-4 ${collapsed ? "hidden" : ""}`}>
              <Field label={`${t(lang, "fieldStoreLabel")} *`} name="storeName" required defaultValue={profile?.storeName}
                placeholder={t(lang, "fieldStorePlaceholder")} />
              <Field label={`${t(lang, "fieldPhoneLabel")} *`} name="phone" required type="tel" defaultValue={profile?.phone}
                placeholder="+976 9911 2233" inputMode="tel" />
              <Field label={`${t(lang, "fieldAddressLabel")} *`} name="address" required defaultValue={profile?.address}
                placeholder={t(lang, "fieldAddressPlaceholder")} />
              {profile && (
                <button type="button" onClick={() => setEditing(false)}
                  className="section-label text-charcoal underline underline-offset-4 decoration-charcoal/30 hover:decoration-charcoal">
                  {t(lang, "doneEditing")}
                </button>
              )}
            </div>

            <div>
              <label className="block section-label text-charcoal/40 mb-2">
                {t(lang, "fieldNotesLabel")} <span className="normal-case text-charcoal/25">({t(lang, "fieldOptional")})</span>
              </label>
              <textarea name="notes" rows={3} placeholder={t(lang, "fieldNotesPlaceholder")}
                className="w-full border border-charcoal/12 px-4 py-3 text-[15px] text-charcoal focus:outline-none focus:border-brand-green bg-white transition-colors" />
            </div>

            {/* First-time customers: an account is created with the first order */}
            {!profile && (
              <label className="flex items-start gap-3 cursor-pointer select-none">
                <input type="checkbox" name="remember" value="1" defaultChecked
                  className="mt-0.5 w-4 h-4 accent-[#468456] flex-shrink-0" />
                <span className="text-[13px] leading-snug text-charcoal/55">{t(lang, "rememberLabel")}</span>
              </label>
            )}
          </div>
        </div>
      </form>

      {/* Portal renders outside the page-enter transform wrapper so position:fixed works correctly */}
      {mounted && createPortal(
        <div className="fixed bottom-0 inset-x-0 z-[9999] shadow-[0_-6px_32px_rgba(0,0,0,0.18)]">
          <div className="bg-charcoal text-flour flex items-stretch">

            {/* Left: Call button — always enabled */}
            <a
              href={`tel:${phone}`}
              aria-label={lang === "mn" ? "Утасдах" : "Call"}
              className="flex items-center gap-2.5 px-4 sm:px-8 py-4 border-r border-flour/10 hover:bg-flour/5 active:bg-flour/10 transition-colors flex-shrink-0"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
              <div className="hidden sm:block">
                <div className="section-label text-flour/40 leading-none mb-0.5">{lang === "mn" ? "Утасдах" : "Call"}</div>
                <div className="text-[13px] font-semibold tracking-wide">{phone}</div>
              </div>
            </a>

            {/* Right: Cart summary + submit */}
            <div className="flex-1 min-w-0 flex items-center gap-3 sm:gap-5 pl-3 pr-3 sm:px-8 py-3">
              {/* Cart info */}
              <div className="flex-1 min-w-0">
                {itemCount > 0 ? (
                  <>
                    <div className="section-label !text-[10px] sm:!text-[11px] text-flour/40 leading-none mb-1 truncate">
                      {itemsSelectedText(lang, itemCount)}
                    </div>
                    <div className="font-serif font-bold text-base sm:text-lg tabular-nums leading-none">
                      {formatPrice(total)}
                    </div>
                  </>
                ) : (
                  <div className="section-label !text-[10px] sm:!text-[11px] text-flour/30 leading-tight">
                    {lang === "mn" ? "Бүтээгдэхүүн сонгоогүй" : "No items selected"}
                  </div>
                )}
              </div>

              {/* Count badge */}
              {itemCount > 0 && (
                <span className="hidden sm:flex w-7 h-7 rounded-full bg-brand-green text-brand-cream items-center justify-center font-bold text-xs tabular-nums flex-shrink-0">
                  {itemCount}
                </span>
              )}

              {/* Submit */}
              <button
                type="button"
                onClick={handleOrderClick}
                disabled={itemCount === 0 || submitting}
                aria-busy={submitting}
                className="btn-green flex-shrink-0 whitespace-nowrap justify-center !px-4 sm:!px-7 !py-3 sm:!py-3.5 !text-[10px] sm:!text-[11px] disabled:pointer-events-none disabled:opacity-30 aria-busy:opacity-100 transition-opacity duration-300"
              >
                {submitting ? (
                  <>
                    <span className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin flex-shrink-0" />
                    {t(lang, "submittingBtn")}
                  </>
                ) : t(lang, "submitOrderBtn")}
                {itemCount > 0 && !submitting && (
                  <svg viewBox="0 0 24 24" className="hidden sm:block w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                )}
              </button>
            </div>

          </div>
        </div>,
        document.body
      )}

      {/* Full-screen loader while the order is being sent (also rendered in <body>) */}
      {mounted && submitting && createPortal(
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-[10000] flex items-center justify-center bg-flour/75 backdrop-blur-sm px-6"
        >
          <div className="bg-charcoal text-flour w-full max-w-xs px-8 py-9 text-center shadow-[0_12px_48px_rgba(0,0,0,0.3)]">
            <span className="block w-10 h-10 mx-auto mb-5 rounded-full border-[3px] border-flour/25 border-t-flour animate-spin" />
            <div className="font-serif font-bold text-lg leading-snug">{t(lang, "submittingTitle")}</div>
            <div className="section-label text-flour/45 mt-2 leading-relaxed">{t(lang, "submittingHint")}</div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

function Field({ label, name, required, placeholder, type = "text", inputMode, defaultValue }: {
  label: string; name: string; required?: boolean; placeholder?: string; type?: string;
  inputMode?: "tel" | "text" | "numeric"; defaultValue?: string;
}) {
  return (
    <div>
      <label className="block section-label text-charcoal/40 mb-2">{label}</label>
      <input type={type} name={name} required={required} placeholder={placeholder} inputMode={inputMode} defaultValue={defaultValue}
        className="w-full border border-charcoal/12 px-4 py-3 text-[15px] text-charcoal focus:outline-none focus:border-brand-green bg-white transition-colors" />
    </div>
  );
}
