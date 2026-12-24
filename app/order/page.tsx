import { getInStockProducts, getLastOrderForCustomer } from "@/lib/data";
import { getCurrentCustomer } from "@/lib/customer";
import OrderPageView from "@/components/OrderPageView";

export const dynamic = "force-dynamic";
// The order form posts here; saving + sending the team email can take a few seconds.
export const maxDuration = 30;

export default async function OrderPage({
  searchParams,
}: {
  searchParams: { product?: string; error?: string };
}) {
  const products = await getInStockProducts();

  // Returning customer (recognised by cookie): pre-fill the form and offer to
  // repeat their last order. Only plain, non-secret fields go to the browser.
  const customer = await getCurrentCustomer();
  const lastOrder = customer ? await getLastOrderForCustomer(customer.id) : undefined;

  return (
    <OrderPageView
      products={products}
      initialProductId={searchParams.product}
      error={searchParams.error === "empty" || searchParams.error === "details" ? searchParams.error : undefined}
      profile={
        customer
          ? { storeName: customer.storeName, phone: customer.phone, address: customer.address }
          : undefined
      }
      lastOrder={
        lastOrder
          ? { items: lastOrder.items.map((i) => ({ productId: i.productId, qty: i.qty })) }
          : undefined
      }
    />
  );
}
