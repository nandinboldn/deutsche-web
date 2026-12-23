"use client";

import { Product } from "@/lib/types";
import { createProductAction, updateProductAction } from "@/lib/actions";
import ProductFormFields from "./ProductFormFields";
import { useAdminLang } from "./AdminLang";
import { at } from "@/lib/adminI18n";

export default function AdminProductEditor({ mode, product }: { mode: "new" | "edit"; product?: Product }) {
  const { lang } = useAdminLang();

  return (
    <div className="px-5 sm:px-12 lg:px-20 py-10">
      <a href="/admin/products" className="text-[11px] text-ink/50 hover:text-ink mb-5 inline-block">
        {at(lang, "backToProducts")}
      </a>
      <h1 className="font-serif font-extrabold text-2xl mb-8">
        {at(lang, mode === "new" ? "newTitle" : "editTitle")}
      </h1>

      <form action={mode === "new" ? createProductAction : updateProductAction}>
        {mode === "edit" && product && <input type="hidden" name="id" value={product.id} />}
        <ProductFormFields product={product} />
        <button
          type="submit"
          className="mt-8 bg-green text-cream px-7 py-3.5 rounded text-[11px] font-medium tracking-[2px] uppercase hover:bg-green-dark transition"
        >
          {at(lang, mode === "new" ? "create" : "save")}
        </button>
      </form>
    </div>
  );
}
