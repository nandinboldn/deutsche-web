"use client";

import { Product } from "@/lib/types";
import { useAdminLang } from "./AdminLang";
import { at } from "@/lib/adminI18n";

export default function ProductFormFields({ product }: { product?: Product }) {
  const { lang } = useAdminLang();
  const tr = (k: Parameters<typeof at>[1]) => at(lang, k);
  return (
    <div className="space-y-8 max-w-2xl">
      {/* English fields */}
      <div className="space-y-5">
        <div className="text-[10px] tracking-[2px] uppercase text-ink/40">{tr("enSection")}</div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <TextField label={tr("nameEn")} name="name" defaultValue={product?.name} required />
          <TextField label={tr("tagEn")} name="tag" defaultValue={product?.tag} />
        </div>

        <TextField label={tr("taglineEn")} name="tagline" defaultValue={product?.tagline} placeholder="Short one-line hook" />

        <div>
          <label className="block text-[10px] tracking-wider uppercase text-ink/50 mb-1.5">{tr("descEn")}</label>
          <textarea
            name="description"
            rows={3}
            defaultValue={product?.description}
            className="w-full rounded-lg border border-black/15 px-4 py-3 text-[15px] focus:outline-none focus:border-green bg-white"
          />
        </div>

        <div className="grid grid-cols-2 gap-5">
          <TextField label={tr("shelfEn")} name="shelfLife" defaultValue={product?.shelfLife} placeholder="5 days" />
          <TextField label={tr("caseEn")} name="casePack" defaultValue={product?.casePack} placeholder="12 units" />
        </div>
      </div>

      {/* Mongolian fields */}
      <div className="space-y-5 pt-2 border-t border-black/10">
        <div className="text-[10px] tracking-[2px] uppercase text-ink/40 pt-5">
          {tr("mnSection")} <span className="text-ink/30">{tr("mnHint")}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <TextField label={tr("nameMn")} name="nameMn" defaultValue={product?.nameMn} />
          <TextField label={tr("tagMn")} name="tagMn" defaultValue={product?.tagMn} />
        </div>

        <TextField label={tr("taglineMn")} name="taglineMn" defaultValue={product?.taglineMn} />

        <div>
          <label className="block text-[10px] tracking-wider uppercase text-ink/50 mb-1.5">{tr("descMn")}</label>
          <textarea
            name="descriptionMn"
            rows={3}
            defaultValue={product?.descriptionMn}
            className="w-full rounded-lg border border-black/15 px-4 py-3 text-[15px] focus:outline-none focus:border-green bg-white"
          />
        </div>

        <div className="grid grid-cols-2 gap-5">
          <TextField label={tr("shelfMn")} name="shelfLifeMn" defaultValue={product?.shelfLifeMn} placeholder="5 хоног" />
          <TextField label={tr("caseMn")} name="casePackMn" defaultValue={product?.casePackMn} placeholder="12 ширхэг" />
        </div>
      </div>

      {/* Shared fields */}
      <div className="space-y-5 pt-2 border-t border-black/10">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 pt-5">
          <TextField label={tr("price")} name="price" type="number" defaultValue={product?.price?.toString()} required />
          <TextField label={tr("unitEn")} name="unit" defaultValue={product?.unit || "per case"} />
          <TextField label={tr("unitMn")} name="unitMn" defaultValue={product?.unitMn || "хайрцагт"} />
          <TextField label={tr("weight")} name="weight" defaultValue={product?.weight} placeholder="800g" />
        </div>

        <TextField label={tr("imagePath")} name="image" defaultValue={product?.image} placeholder={tr("imagePh")} />

        {/* Category */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div>
            <label className="block text-[10px] tracking-wider uppercase text-ink/50 mb-1.5">{tr("categoryCode")}</label>
            <select
              name="category"
              defaultValue={product?.category ?? "talh"}
              className="w-full rounded-lg border border-black/15 px-4 py-3 text-[15px] focus:outline-none focus:border-brand-green bg-white"
            >
              <option value="talh">talh</option>
              <option value="naiin-boov">naiin-boov</option>
              <option value="jignmeg">jignmeg</option>
              <option value="bialuu">bialuu</option>
              <option value="belen">belen</option>
              <option value="other">other</option>
            </select>
          </div>
          <TextField label={tr("categoryMn")} name="categoryMn" defaultValue={product?.categoryMn} placeholder="Талх" />
          <TextField label={tr("categoryEn")} name="categoryEn" defaultValue={product?.categoryEn} placeholder="Bread" />
        </div>

        <label className="flex items-center gap-2.5 text-sm cursor-pointer">
          <input
            type="checkbox"
            name="inStock"
            defaultChecked={product?.inStock ?? true}
            className="w-4 h-4 accent-[#468456]"
          />
          <span className="font-medium">{tr("inStock")}</span>
          <span className="text-ink/40 text-[12px]">{tr("inStockHint")}</span>
        </label>
      </div>
    </div>
  );
}

function TextField({
  label,
  name,
  defaultValue,
  required,
  placeholder,
  type = "text",
}: {
  label: string;
  name: string;
  defaultValue?: string;
  required?: boolean;
  placeholder?: string;
  type?: string;
}) {
  return (
    <div>
      <label className="block text-[10px] tracking-wider uppercase text-ink/50 mb-1.5">{label}</label>
      <input
        type={type}
        name={name}
        defaultValue={defaultValue}
        required={required}
        placeholder={placeholder}
        step={type === "number" ? "1" : undefined}
        className="w-full rounded-lg border border-black/15 px-4 py-3 text-[15px] focus:outline-none focus:border-green bg-white"
      />
    </div>
  );
}
