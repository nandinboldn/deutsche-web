import { getProduct } from "@/lib/data";
import AdminNav from "@/components/AdminNav";
import AdminProductEditor from "@/components/AdminProductEditor";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function EditProductPage({ params }: { params: { id: string } }) {
  const product = await getProduct(params.id);
  if (!product) notFound();

  return (
    <main className="min-h-screen">
      <AdminNav active="products" langToggle />
      <AdminProductEditor mode="edit" product={product} />
    </main>
  );
}
