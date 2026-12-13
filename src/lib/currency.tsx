"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";

/**
 * Display currency: CAD (store currency, checkout always CAD) or USD
 * for US visitors. USD amounts are approximate conversions at the daily
 * rate (frankfurter.app, cached for a day, sensible fallback offline).
 * Auto-detects likely-US visitors; the header toggle overrides and is
 * remembered.
 */

export type Currency = "CAD" | "USD";
const KEY = "inewton-currency-v1";
const RATE_KEY = "inewton-usd-rate-v1";
const FALLBACK_RATE = 0.71; // USD per 1 CAD, only if the rate fetch fails

const CANADIAN_TZ = new Set([
  "America/Toronto", "America/Vancouver", "America/Winnipeg", "America/Halifax",
  "America/St_Johns", "America/Edmonton", "America/Regina", "America/Whitehorse",
  "America/Yellowknife", "America/Iqaluit", "America/Blanc-Sablon", "America/Atikokan",
  "America/Creston", "America/Dawson", "America/Fort_Nelson", "America/Inuvik",
  "America/Rankin_Inlet", "America/Resolute", "America/Swift_Current", "America/Moncton",
  "America/Glace_Bay", "America/Goose_Bay", "America/Cambridge_Bay", "America/Pangnirtung",
]);

type Ctx = {
  currency: Currency;
  setCurrency: (c: Currency) => void;
  /** Format a CAD amount in the visitor's display currency. */
  fmt: (cad: number) => string;
};

const CurrencyCtx = createContext<Ctx>({
  currency: "CAD",
  setCurrency: () => {},
  fmt: (n) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`,
});

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<Currency>("CAD");
  const [rate, setRate] = useState(FALLBACK_RATE);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved === "CAD" || saved === "USD") {
        setCurrencyState(saved);
      } else {
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
        const lang = navigator.language || "";
        if (lang.toLowerCase() === "en-us" && !CANADIAN_TZ.has(tz)) {
          setCurrencyState("USD");
        }
      }
      const cached = JSON.parse(localStorage.getItem(RATE_KEY) || "null");
      if (cached && Date.now() - cached.ts < 24 * 60 * 60 * 1000 && cached.rate > 0) {
        setRate(cached.rate);
        return;
      }
    } catch {}
    fetch("https://api.frankfurter.app/latest?from=CAD&to=USD")
      .then((r) => r.json())
      .then((d) => {
        const usd = d?.rates?.USD;
        if (typeof usd === "number" && usd > 0) {
          setRate(usd);
          try {
            localStorage.setItem(RATE_KEY, JSON.stringify({ rate: usd, ts: Date.now() }));
          } catch {}
        }
      })
      .catch(() => {});
  }, []);

  const setCurrency = (c: Currency) => {
    setCurrencyState(c);
    try {
      localStorage.setItem(KEY, c);
    } catch {}
  };

  const fmt = (cad: number) => {
    if (currency === "USD") return `$${(cad * rate).toFixed(2)}`;
    return `$${Number.isInteger(cad) ? cad : cad.toFixed(2)}`;
  };

  return (
    <CurrencyCtx.Provider value={{ currency, setCurrency, fmt }}>
      {children}
    </CurrencyCtx.Provider>
  );
}

export function useCurrency(): Ctx {
  return useContext(CurrencyCtx);
}

/** Drop-in price display for server components. */
export function Price({ cad }: { cad: number }) {
  const { fmt } = useCurrency();
  return <>{fmt(cad)}</>;
}
