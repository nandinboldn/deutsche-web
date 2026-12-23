import { getProduct } from "@/lib/data";
import AdminNav from "@/components/AdminNav";
import AdminProductEditor from "@/components/AdminProductEditor";
import { notFound } from "next/navigation";

export default function EditProductPage({ params }: { params: { id: string } }) {
  const product = getProduct(params.id);
  if (!product) notFound();

  return (
    <main className="min-h-screen">
      <AdminNav active="products" langToggle />
      <AdminProductEditor mode="edit" product={product} />
    </main>
  );
}
