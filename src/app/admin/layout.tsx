import { redirect } from "next/navigation";
import { getSession, isStaff } from "@/lib/auth";
import AdminNav from "@/components/AdminNav";

export const metadata = { title: "Admin" };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const s = await getSession();
  if (!isStaff(s)) redirect("/login?next=/admin");
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <AdminNav name={s!.name} />
      <div className="min-w-0 flex-1 p-4 md:p-8">{children}</div>
    </div>
  );
}
