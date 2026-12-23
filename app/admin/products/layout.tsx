import { AdminLangProvider } from "@/components/AdminLang";

export default function AdminProductsLayout({ children }: { children: React.ReactNode }) {
  return <AdminLangProvider>{children}</AdminLangProvider>;
}
