"use client";

import { useMemo, useState } from "react";
import { Product, formatPrice, localized } from "@/lib/types";
import { deleteProductAction } from "@/lib/actions";
import { useAdminLang } from "./AdminLang";
import { at } from "@/lib/adminI18n";

const CATEGORY_ORDER = ["talh", "naiin-boov", "jignmeg", "bialuu", "belen"];

type StockFilter = "all" | "in" | "out";

export default function AdminProductsView({ products }: { products: Product[] }) {
  const { lang } = useAdminLang();
  const [stock, setStock] = useState<StockFilter>("all");
  const [category, setCategory] = useState<string>("all");
  const [query, setQuery] = useState("");

  const inCount = products.filter((p) => p.inStock).length;
  const outCount = products.length - inCount;

  // Categories that actually exist, in the same order as the order page.
  const categories = useMemo(() => {
    const map = new Map<string, { mn?: string; en?: string }>();
    for (const p of products) {
      const key = p.category || "other";
      if (!map.has(key)) map.set(key, { mn: p.categoryMn, en: p.categoryEn });
    }
    const rank = (k: string) => {
      const i = CATEGORY_ORDER.indexOf(k);
      return i === -1 ? 999 : i;
    };
    return Array.from(map.entries()).sort((a, b) => rank(a[0]) - rank(b[0]));
  }, [products]);

  // In-stock products always come first; otherwise the saved order is kept.
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products
      .filter((p) => (stock === "all" ? true : stock === "in" ? p.inStock : !p.inStock))
      .filter((p) => category === "all" || (p.category || "other") === category)
      .filter((p) => !q || `${p.name} ${p.nameMn ?? ""}`.toLowerCase().includes(q))
      .map((p, i) => ({ p, i }))
      .sort((a, b) => Number(b.p.inStock) - Number(a.p.inStock) || a.i - b.i)
      .map((x) => x.p);
  }, [products, stock, category, query]);

  const filtersActive = stock !== "all" || category !== "all" || query.trim() !== "";
  const resetFilters = () => { setStock("all"); setCategory("all"); setQuery(""); };

  const chip = (active: boolean) =>
    `text-[11px] px-3.5 py-2 rounded-full border whitespace-nowrap transition ${
      active ? "bg-ink text-cream border-ink" : "border-black/15 text-ink/60 hover:border-black/40 hover:text-ink"
    }`;

  return (
    <div className="px-5 sm:px-12 lg:px-20 py-10">
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-serif font-extrabold text-2xl">{at(lang, "productsTitle")}</h1>
        <a
          href="/admin/products/new"
          className="bg-green text-cream px-5 py-2.5 rounded text-[11px] font-medium tracking-[2px] uppercase hover:bg-green-dark transition"
        >
          {at(lang, "addProduct")}
        </a>
      </div>

      {/* Filters */}
      <div className="mb-6 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setStock("all")} className={chip(stock === "all")}>
            {at(lang, "filterAll")} ({products.length})
          </button>
          <button type="button" onClick={() => setStock("in")} className={chip(stock === "in")}>
            {at(lang, "filterInStock")} ({inCount})
          </button>
          <button type="button" onClick={() => setStock("out")} className={chip(stock === "out")}>
            {at(lang, "filterOutStock")} ({outCount})
          </button>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={at(lang, "searchPh")}
            aria-label={at(lang, "searchPh")}
            className="ml-auto w-full sm:w-64 rounded-full border border-black/15 px-4 py-2 text-[13px] bg-white focus:outline-none focus:border-green"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setCategory("all")} className={chip(category === "all")}>
            {at(lang, "allCategories")}
          </button>
          {categories.map(([key, names]) => (
            <button key={key} type="button" onClick={() => setCategory(key)} className={chip(category === key)}>
              {(lang === "mn" ? names.mn || names.en : names.en || names.mn) || key}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 text-xs text-ink/40">
          <span>{at(lang, "shownCount")}: {visible.length} / {products.length}</span>
          {filtersActive && (
            <button type="button" onClick={resetFilters} className="text-green hover:underline">
              {at(lang, "resetFilters")}
            </button>
          )}
        </div>
      </div>

      <div className="space-y-3">
        {visible.map((p) => {
          const name = localized(p, "name", lang);
          const tag = localized(p, "tag", lang);
          return (
            <div
              key={p.id}
              className="flex items-center gap-4 border border-black/10 rounded-lg p-4 flex-wrap sm:flex-nowrap"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.image} alt={name} className="w-14 h-14 rounded object-cover flex-shrink-0" />

              <div className="flex-1 min-w-[160px]">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-serif font-bold text-[15px]">{name}</span>
                  {tag && (
                    <span className="text-[9px] uppercase tracking-wide text-orange border border-orange/30 rounded px-1.5 py-0.5">
                      {tag}
                    </span>
                  )}
                  {!p.inStock && (
                    <span className="text-[9px] uppercase tracking-wide text-ink/40 border border-black/15 rounded px-1.5 py-0.5">
                      {at(lang, "outOfStock")}
                    </span>
                  )}
                  {lang === "mn" && !p.nameMn && (
                    <span className="text-[9px] tracking-wide text-ink/35 border border-dashed border-black/20 rounded px-1.5 py-0.5">
                      {at(lang, "missingMn")}
                    </span>
                  )}
                </div>
                <div className="text-xs text-ink/40 mt-0.5">
                  {p.weight} · {localized(p, "casePack", lang)}
                </div>
              </div>

              <div className="font-serif font-bold text-sm whitespace-nowrap">
                {formatPrice(p.price)}
                <span className="text-ink/40 font-sans font-normal text-xs ml-1">{localized(p, "unit", lang)}</span>
              </div>

              <div className="flex items-center gap-2 ml-auto">
                <a
                  href={`/admin/products/${p.id}`}
                  className="text-[11px] tracking-wider uppercase text-green border border-green/30 rounded px-3.5 py-2 hover:bg-green hover:text-cream transition"
                >
                  {at(lang, "edit")}
                </a>
                <form action={deleteProductAction}>
                  <input type="hidden" name="id" value={p.id} />
                  <button
                    className="text-[11px] tracking-wider uppercase text-orange/80 border border-orange/25 rounded px-3.5 py-2 hover:bg-orange hover:text-white transition"
                  >
                    {at(lang, "delete")}
                  </button>
                </form>
              </div>
            </div>
          );
        })}

        {products.length === 0 && (
          <p className="text-ink/40 text-sm py-10 text-center">{at(lang, "noProducts")}</p>
        )}
        {products.length > 0 && visible.length === 0 && (
          <p className="text-ink/40 text-sm py-10 text-center">{at(lang, "noMatches")}</p>
        )}
      </div>
    </div>
  );
}
