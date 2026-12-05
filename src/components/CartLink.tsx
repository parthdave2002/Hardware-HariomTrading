"use client";
import Link from "next/link";
import { FaBagShopping } from "react-icons/fa6";
import { useCart } from "./CartProvider";

export default function CartLink() {
  const { count, ready } = useCart();
  return (
    <Link href="/cart" className="relative grid h-11 w-11 place-items-center rounded-full hover:bg-enamel-light" aria-label={`Cart${ready ? `, ${count} items` : ""}`}>
      <FaBagShopping size={20} />
      {ready && (
        <span className="absolute right-0 top-0 grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-xs font-bold text-white">{count}</span>
      )}
    </Link>
  );
}
