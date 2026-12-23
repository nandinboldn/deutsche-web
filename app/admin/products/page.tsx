import { getProducts } from "@/lib/data";
import AdminNav from "@/components/AdminNav";
import AdminProductsView from "@/components/AdminProductsView";

export default function AdminProductsPage() {
  const products = getProducts();

  return (
    <main className="min-h-screen">
      <AdminNav active="products" langToggle />
      <AdminProductsView products={products} />
    </main>
  );
}
