import { getProducts } from "@/lib/data";
import AdminNav from "@/components/AdminNav";
import AdminProductsView from "@/components/AdminProductsView";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const products = await getProducts();

  return (
    <main className="min-h-screen">
      <AdminNav active="products" langToggle />
      <AdminProductsView products={products} />
    </main>
  );
}
