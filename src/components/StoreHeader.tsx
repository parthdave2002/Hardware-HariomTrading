"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export default function StoreHeader({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [pastHero, setPastHero] = useState(false);
  const isHome = pathname === "/";

  useEffect(() => {
    if (!isHome) {
      setPastHero(false);
      return;
    }

    const hero = document.querySelector<HTMLElement>(".store-hero");
    const update = () => setPastHero(hero ? hero.getBoundingClientRect().bottom <= 80 : window.scrollY > 80);
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [isHome]);

  const appearance = isHome ? (pastHero ? "store-header--home-sticky" : "store-header--overlay") : "store-header--standard";

  return <header className={`store-header ${appearance}`}>{children}</header>;
}
