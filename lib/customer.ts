// Server-only: reads the "returning customer" cookie.
import { cookies } from "next/headers";
import { getCustomerByToken, CustomerRecord } from "./data";

export const CUSTOMER_COOKIE = "db_customer";
export const CUSTOMER_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // one year

export async function getCurrentCustomer(): Promise<CustomerRecord | undefined> {
  const token = cookies().get(CUSTOMER_COOKIE)?.value;
  return token ? await getCustomerByToken(token) : undefined;
}
