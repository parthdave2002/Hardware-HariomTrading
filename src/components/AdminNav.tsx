"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, ShoppingBag, MessageCircle, Package, FolderTree, Tag, Image as Img, FileUp, Store } from "lucide-react";
import LogoutButton from "./LogoutButton";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { href: "/admin/leads", label: "Leads", icon: MessageCircle },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/imports", label: "PDF import", icon: FileUp },
  { href: "/admin/categories", label: "Categories", icon: FolderTree },
  { href: "/admin/brands", label: "Brands", icon: Tag },
  { href: "/admin/banners", label: "Hero banners", icon: Img },
];

export default function AdminNav({ name }: { name: string }) {
  const path = usePathname();
  return (
    <aside className="no-print flex w-full flex-col bg-ink text-slate-300 md:sticky md:top-0 md:h-screen md:w-60 md:shrink-0">
      <div className="px-5 py-5"><p className="font-display text-lg font-bold text-white">Admin panel</p><p className="text-xs">{name}</p></div>
      <nav className="flex gap-1 overflow-x-auto px-3 md:flex-1 md:flex-col md:overflow-visible">
        {NAV.map(({ href, label, icon: I }) => {
          const on = href === "/admin" ? path === href : path.startsWith(href);
          return <Link key={href} href={href} className={`flex items-center gap-3 whitespace-nowrap rounded-md px-3 py-2.5 text-sm font-medium ${on ? "bg-enamel text-ink" : "hover:bg-white/10"}`}><I size={18} />{label}</Link>;
        })}
      </nav>
      <div className="flex gap-3 border-t border-white/10 px-5 py-4 text-sm">
        <Link href="/" className="flex items-center gap-1.5 hover:text-white"><Store size={16} /> View store</Link>
        <LogoutButton className="ml-auto hover:text-white" />
      </div>
    </aside>
  );
}
