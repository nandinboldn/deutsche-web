import AdminNav from "@/components/AdminNav";
import AdminProductEditor from "@/components/AdminProductEditor";

export default function NewProductPage() {
  return (
    <main className="min-h-screen">
      <AdminNav active="products" langToggle />
      <AdminProductEditor mode="new" />
    </main>
  );
}
