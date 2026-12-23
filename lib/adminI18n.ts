// Texts for the admin "Products" section (list, add, edit). Mongolian is the default.
import type { Lang } from "./types";

export const ADMIN_TEXT = {
  // nav
  navDashboard:    { mn: "Хяналтын самбар", en: "Dashboard" },
  navProducts:     { mn: "Бүтээгдэхүүн", en: "Products" },
  navOrders:       { mn: "Захиалга", en: "Orders" },
  logout:          { mn: "Гарах", en: "Log out" },
  // list
  productsTitle:   { mn: "Бүтээгдэхүүн", en: "Products" },
  addProduct:      { mn: "+ Бүтээгдэхүүн нэмэх", en: "+ Add product" },
  outOfStock:      { mn: "Нөөцгүй", en: "Out of stock" },
  edit:            { mn: "Засах", en: "Edit" },
  delete:          { mn: "Устгах", en: "Delete" },
  noProducts:      { mn: "Одоогоор бүтээгдэхүүн алга.", en: "No products yet." },
  missingMn:       { mn: "Монгол орчуулга дутуу", en: "" },
  // list filters
  searchPh:        { mn: "Нэрээр хайх…", en: "Search by name…" },
  filterAll:       { mn: "Бүгд", en: "All" },
  filterInStock:   { mn: "Зарагдаж байгаа", en: "In stock" },
  filterOutStock:  { mn: "Нөөцгүй", en: "Out of stock" },
  allCategories:   { mn: "Бүх ангилал", en: "All categories" },
  shownCount:      { mn: "Харуулж байна", en: "Showing" },
  resetFilters:    { mn: "Шүүлтүүр арилгах", en: "Clear filters" },
  noMatches:       { mn: "Энэ шүүлтүүрт тохирох бүтээгдэхүүн алга.", en: "No products match these filters." },
  // add / edit page
  backToProducts:  { mn: "← Бүтээгдэхүүн рүү буцах", en: "← Back to products" },
  newTitle:        { mn: "Бүтээгдэхүүн нэмэх", en: "Add product" },
  editTitle:       { mn: "Бүтээгдэхүүн засах", en: "Edit product" },
  create:          { mn: "Үүсгэх", en: "Create" },
  save:            { mn: "Хадгалах", en: "Save" },
  // form
  enSection:       { mn: "Англи хэлний мэдээлэл", en: "English content" },
  nameEn:          { mn: "Нэр (Англи)", en: "Name (English)" },
  tagEn:           { mn: "Шошго (Англи)", en: "Tag (English)" },
  taglineEn:       { mn: "Товч тайлбар (Англи)", en: "Tagline (English)" },
  descEn:          { mn: "Дэлгэрэнгүй / Орц (Англи)", en: "Description / ingredients (English)" },
  shelfEn:         { mn: "Хадгалах хугацаа (Англи)", en: "Shelf life (English)" },
  caseEn:          { mn: "Хайрцаг (Англи)", en: "Case pack (English)" },
  mnSection:       { mn: "Монгол хэлний мэдээлэл", en: "Mongolian content" },
  mnHint:          { mn: "(хоосон орхисон бол Англи хэлнээс авна)", en: "(if left empty, the English text is used)" },
  nameMn:          { mn: "Нэр (Монгол)", en: "Name (Mongolian)" },
  tagMn:           { mn: "Шошго (Монгол)", en: "Tag (Mongolian)" },
  taglineMn:       { mn: "Товч тайлбар (Монгол)", en: "Tagline (Mongolian)" },
  descMn:          { mn: "Дэлгэрэнгүй (Монгол)", en: "Description (Mongolian)" },
  shelfMn:         { mn: "Хадгалах хугацаа (Монгол)", en: "Shelf life (Mongolian)" },
  caseMn:          { mn: "Хайрцаг (Монгол)", en: "Case pack (Mongolian)" },
  price:           { mn: "Үнэ (₮)", en: "Price (₮)" },
  unitEn:          { mn: "Нэгж (Англи)", en: "Unit (English)" },
  unitMn:          { mn: "Нэгж (Монгол)", en: "Unit (Mongolian)" },
  weight:          { mn: "Жин", en: "Weight" },
  imagePath:       { mn: "Зургийн зам", en: "Image path" },
  imagePh:         { mn: "/pictures/filename.jpg эсвэл https://...", en: "/pictures/filename.jpg or https://..." },
  categoryCode:    { mn: "Ангилал (код)", en: "Category (code)" },
  categoryMn:      { mn: "Ангилал (Монгол)", en: "Category (Mongolian)" },
  categoryEn:      { mn: "Ангилал (Англи)", en: "Category (English)" },
  inStock:         { mn: "Зарагдаж байгаа", en: "In stock" },
  inStockHint:     { mn: "— тэмдэглэхгүй бол захиалах боломжгүй харагдана", en: "— if unticked, it shows as unavailable for ordering" },
} as const;

export type AdminKey = keyof typeof ADMIN_TEXT;

export function at(lang: Lang, key: AdminKey): string {
  return ADMIN_TEXT[key][lang];
}
