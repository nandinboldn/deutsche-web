import { getProducts } from "@/lib/data";
import ProductsCatalogue from "@/components/ProductsCatalogue";

export const metadata = {
  title: "Бүтээгдэхүүн | Deutsche Bäckerei",
  description: "Deutsche Bäckerei-н бүрэн бүтээгдэхүүний жагсаалт.",
};

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  const products = await getProducts();
  return <ProductsCatalogue products={products} />;
}
