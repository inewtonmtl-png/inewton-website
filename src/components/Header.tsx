"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/lib/cart";
import { useCurrency } from "@/lib/currency";

function nthWeekday(year: number, month: number, weekday: number, n: number): Date {
  const d = new Date(year, month, 1);
  const first = 1 + ((weekday - d.getDay() + 7) % 7);
  return new Date(year, month, first + (n - 1) * 7);
}

/** Next big gift-giving date within 21 days, for the countdown banner. */
function countdown(): string | null {
  const now = new Date();
  const year = now.getFullYear();
  const blackFriday = (() => {
    const d = new Date(year, 10, 1);
    const firstThursday = 1 + ((4 - d.getDay() + 7) % 7);
    return new Date(year, 10, firstThursday + 22);
  })();
  const events: { label: string; emoji: string; date: Date }[] = [
    { label: "Christmas", emoji: "🎄", date: new Date(year, 11, 25) },
    { label: "New Year", emoji: "🎆", date: new Date(year + 1, 0, 1) },
    { label: "Valentine's Day", emoji: "💝", date: new Date(year, 1, 14) },
    { label: "Valentine's Day", emoji: "💝", date: new Date(year + 1, 1, 14) },
    { label: "Mother's Day", emoji: "💐", date: nthWeekday(year, 4, 0, 2) },
    { label: "Father's Day", emoji: "🏆", date: nthWeekday(year, 5, 0, 3) },
    { label: "Canada Day", emoji: "🍁", date: new Date(year, 6, 1) },
    { label: "Halloween", emoji: "🎃", date: new Date(year, 9, 31) },
    { label: "Black Friday", emoji: "🛍️", date: blackFriday },
  ];
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  for (const e of events.sort((a, b) => a.date.getTime() - b.date.getTime())) {
    const days = Math.round((e.date.getTime() - startOfDay.getTime()) / 86400000);
    if (days >= 0 && days <= 21) {
      if (days === 0) return `${e.emoji} Happy ${e.label}!`;
      return `${e.emoji} ${days} day${days === 1 ? "" : "s"} to ${e.label} — order soon, made to order in Montreal`;
    }
  }
  return null;
}

export default function Header() {
  const { count } = useCart();
  const { currency, setCurrency } = useCurrency();
  const [banner, setBanner] = useState<string | null>(null);

  useEffect(() => {
    setBanner(countdown());
  }, []);

  return (
    <header>
      <div className="announce">
        {banner ? (
          <>{banner} &nbsp;·&nbsp; <b>ART10</b> 10% off &nbsp;·&nbsp; Free shipping $75+</>
        ) : (
          <><b>ART10</b> — 10% off your first order &nbsp;·&nbsp; Free shipping $75+</>
        )}
      </div>
      <div className="site-header">
        <div className="container header-inner">
          <Link href="/" className="logo" aria-label="iNewton — home">
            <Image src="/logo.png" alt="iNewton" width={977} height={268} priority />
          </Link>
          <nav className="nav">
            <Link href="/">Home</Link>
            <Link href="/shop">Shop All</Link>
            <Link href="/shop?cat=Diwali">Diwali</Link>
            <Link href="/shop?cat=Christmas">Christmas</Link>
            <Link href="/shop?cat=Religious%20%26%20Spiritual">Religious</Link>
            <Link href="/shop?cat=Animals%20%26%20Wildlife">Animals</Link>
            <Link href="/tshirts">T-Shirts 🔜</Link>
            <Link href="/cushions">Cushions 🔜</Link>
            <Link href="/phone-covers">Phone Covers 🔜</Link>
            <Link href="/fridge-magnets">Fridge Magnets 🔜</Link>
          </nav>
          <div className="header-right">
            <span
              role="group"
              aria-label="Display currency"
              style={{ display: "inline-flex", border: "1px solid var(--line)", borderRadius: 99, overflow: "hidden", marginRight: 12, fontSize: 12, fontWeight: 700 }}
            >
              {(["CAD", "USD"] as const).map((c) => (
                <button
                  key={c}
                  onClick={() => setCurrency(c)}
                  aria-pressed={currency === c}
                  style={{
                    border: 0, cursor: "pointer", padding: "5px 10px",
                    background: currency === c ? "var(--gold, #c9a86a)" : "transparent",
                    color: currency === c ? "#fff" : "inherit",
                  }}
                >
                  {c}
                </button>
              ))}
            </span>
            <Link href="/cart" className="cart-link">
              Cart{count > 0 && <span className="cart-count">{count}</span>}
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
