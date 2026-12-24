import { getOrder } from "@/lib/data";
import ConfirmationView from "@/components/ConfirmationView";

export const dynamic = "force-dynamic";

export default async function ConfirmationPage({ searchParams }: { searchParams: { id?: string } }) {
  const order = searchParams.id ? await getOrder(searchParams.id) : undefined;
  return <ConfirmationView order={order} />;
}
