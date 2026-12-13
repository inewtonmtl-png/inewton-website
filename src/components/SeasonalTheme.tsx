"use client";

import { useEffect, useState } from "react";

// Automatic seasonal themes for inewton.ca — switches by visitor date:
//   Christmas    Dec 1 – Dec 25    snow, Santa, tree, lights
//   Boxing Day   Dec 26 – Dec 28   sale confetti
//   New Year     Dec 29 – Jan 2    gold confetti
//   Valentine    Feb 7 – Feb 14    falling hearts
//   St Patrick   Mar 14 – Mar 17   shamrocks, green
//   Easter       Good Fri – Easter Mon (computed)  pastel, eggs, bunny
//   Mother's Day week before 2nd Sun of May        hearts, flowers
//   Father's Day week before 3rd Sun of June       blue confetti
//   Quebec Day   Jun 20 – Jun 24 (Saint-Jean)      fleur-de-lis, blue/white
//   Canada Day   Jun 28 – Jul 1    maple leaves, red/white
//   Thanksgiving Fri – 2nd Mon of Oct (Canada)     autumn leaves
//   Diwali       5 days around Diwali (date table) diyas, gold sparkles
//   Halloween    Oct 20 – Oct 31   dark theme, pumpkins, bats
//   Black Friday US Thanksgiving Thu – Cyber Mon   black/gold sale theme
// Preview any theme: ?theme=christmas|boxingday|newyear|valentine|stpatrick|
// easter|mothersday|fathersday|quebecday|canadaday|thanksgiving|diwali|
// halloween|blackfriday  —  ?theme=none turns decorations off.

type Theme =
  | "christmas" | "boxingday" | "newyear" | "valentine" | "stpatrick"
  | "easter" | "mothersday" | "fathersday" | "quebecday" | "canadaday"
  | "thanksgiving" | "diwali" | "halloween" | "blackfriday" | null;

const DAY = 86400000;
function atMidnight(d: Date) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
function nthWeekday(year: number, month: number, weekday: number, n: number) {
  const d = new Date(year, month - 1, 1);
  const offset = (weekday - d.getDay() + 7) % 7;
  return new Date(year, month - 1, 1 + offset + (n - 1) * 7);
}
function easterSunday(year: number) {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}
const DIWALI: Record<number, [number, number]> = {
  2026: [11, 8], 2027: [10, 28], 2028: [11, 16], 2029: [11, 5], 2030: [10, 26],
};

function themeForDate(now: Date): Theme {
  const today = atMidnight(now).getTime();
  const y = now.getFullYear();
  const inWindow = (start: Date, end: Date) =>
    today >= atMidnight(start).getTime() && today <= atMidnight(end).getTime();
  const around = (date: Date, before: number, after: number) =>
    inWindow(new Date(date.getTime() - before * DAY), new Date(date.getTime() + after * DAY));

  // Fixed-date windows (checked across year boundary too)
  for (const yr of [y - 1, y, y + 1]) {
    if (inWindow(new Date(yr, 11, 1), new Date(yr, 11, 25))) return "christmas";
    if (inWindow(new Date(yr, 11, 26), new Date(yr, 11, 28))) return "boxingday";
    if (inWindow(new Date(yr, 11, 29), new Date(yr + 1, 0, 2))) return "newyear";
    if (inWindow(new Date(yr, 1, 7), new Date(yr, 1, 14))) return "valentine";
    if (inWindow(new Date(yr, 2, 14), new Date(yr, 2, 17))) return "stpatrick";
    if (inWindow(new Date(yr, 5, 20), new Date(yr, 5, 24))) return "quebecday";
    if (inWindow(new Date(yr, 5, 28), new Date(yr, 6, 1))) return "canadaday";
    if (inWindow(new Date(yr, 9, 20), new Date(yr, 9, 31))) return "halloween";
  }
  // Moving dates
  const easter = easterSunday(y);
  if (around(easter, 2, 1)) return "easter"; // Good Friday -> Easter Monday
  if (around(nthWeekday(y, 5, 0, 2), 6, 0)) return "mothersday";
  if (around(nthWeekday(y, 6, 0, 3), 6, 0)) return "fathersday";
  if (around(nthWeekday(y, 10, 1, 2), 3, 0)) return "thanksgiving";
  const diwali = DIWALI[y];
  if (diwali && around(new Date(y, diwali[0] - 1, diwali[1]), 4, 1)) return "diwali";
  const usThanks = nthWeekday(y, 11, 4, 4);
  if (around(usThanks, 0, 4)) return "blackfriday"; // Thu -> Cyber Monday
  return null;
}

const GREETINGS: Record<Exclude<Theme, null>, string> = {
  christmas: "🎄 Merry Christmas! 10% OFF with code ART10 🎁",
  boxingday: "🛍️ Boxing Day Sale! 10% OFF with code ART10 🎁",
  newyear: "🎆 Happy New Year! 10% OFF with code ART10 ✨",
  valentine: "💝 Happy Valentine's Day! 10% OFF with code ART10 💕",
  stpatrick: "🍀 Happy St. Patrick's Day! 10% OFF with code ART10 ☘️",
  easter: "🐣 Happy Easter! 10% OFF with code ART10 🌸",
  mothersday: "💐 Happy Mother's Day! 10% OFF with code ART10 💝",
  fathersday: "👔 Happy Father's Day! 10% OFF with code ART10 🎁",
  quebecday: "⚜️ Bonne Saint-Jean! 10% OFF with code ART10 💙",
  canadaday: "🍁 Happy Canada Day! 10% OFF with code ART10 🇨🇦",
  thanksgiving: "🦃 Happy Thanksgiving! 10% OFF with code ART10 🍂",
  diwali: "🪔 Happy Diwali! 10% OFF with code ART10 ✨",
  halloween: "🎃 Happy Halloween! 10% OFF with code ART10 👻",
  blackfriday: "🖤 Black Friday! 10% OFF with code ART10 🔥",
};

const CORNERS: Record<Exclude<Theme, null>, [string, string]> = {
  christmas: ["🎅", "🎄"], boxingday: ["🛍️", "🎁"], newyear: ["🎆", "🥂"],
  valentine: ["💝", "🌹"], stpatrick: ["🍀", "🎩"], easter: ["🐰", "🥚"],
  mothersday: ["💐", "💝"], fathersday: ["👔", "🏆"], quebecday: ["⚜️", "💙"],
  canadaday: ["🍁", "🇨🇦"], thanksgiving: ["🦃", "🎃"], diwali: ["🪔", "✨"],
  halloween: ["🎃", "👻"], blackfriday: ["🛒", "🏷️"],
};

// Falling particle style per theme
const PARTICLES: Record<Exclude<Theme, null>, { kind: string; emoji?: string; colors?: string[] }> = {
  christmas: { kind: "snow" },
  boxingday: { kind: "confetti", colors: ["#b03a2e", "#14532d", "#c9a86a", "#ffffff"] },
  newyear: { kind: "confetti", colors: ["#c9a86a", "#e8c87a", "#ffffff", "#b03a2e", "#1e6b4f"] },
  valentine: { kind: "hearts" },
  stpatrick: { kind: "emoji", emoji: "🍀" },
  easter: { kind: "emoji", emoji: "🌸" },
  mothersday: { kind: "hearts" },
  fathersday: { kind: "confetti", colors: ["#1d4e89", "#c9a86a", "#ffffff", "#7fb3d5"] },
  quebecday: { kind: "emoji", emoji: "⚜️" },
  canadaday: { kind: "emoji", emoji: "🍁" },
  thanksgiving: { kind: "emoji", emoji: "🍂" },
  diwali: { kind: "sparkle" },
  halloween: { kind: "embers" },
  blackfriday: { kind: "confetti", colors: ["#111111", "#c9a86a", "#e8c87a", "#ffffff"] },
};

export default function SeasonalTheme() {
  const [theme, setTheme] = useState<Theme>(null);

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("theme");
    const valid: Theme[] = ["christmas","boxingday","newyear","valentine","stpatrick","easter","mothersday","fathersday","quebecday","canadaday","thanksgiving","diwali","halloween","blackfriday"];
    let t: Theme;
    if (param === "none") t = null;
    else if (param && valid.includes(param as Theme)) t = param as Theme;
    else t = themeForDate(new Date());
    setTheme(t);
    if (t) document.body.dataset.theme = t;
    else delete document.body.dataset.theme;
  }, []);

  useEffect(() => {
    if (!theme) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const spec = PARTICLES[theme];
    const canvas = document.createElement("canvas");
    canvas.className = "season-canvas";
    canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);
    const onResize = () => { w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight; };
    window.addEventListener("resize", onResize);

    const colors = spec.colors || ["#c9a86a"];
    type P = { x: number; y: number; r: number; s: number; drift: number; phase: number; color: string; rot: number };
    const count = spec.kind === "snow" ? 130 : spec.kind === "emoji" ? 34 : 75;
    const parts: P[] = Array.from({ length: count }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      r: 1.5 + Math.random() * 3, s: 0.4 + Math.random() * 1.1,
      drift: Math.random() * 1.2 - 0.6, phase: Math.random() * Math.PI * 2,
      color: colors[Math.floor(Math.random() * colors.length)],
      rot: Math.random() * Math.PI,
    }));

    let raf = 0, tick = 0;
    const drawHeart = (x: number, y: number, size: number) => {
      ctx.save(); ctx.translate(x, y); ctx.scale(size / 10, size / 10);
      ctx.beginPath(); ctx.moveTo(0, 3);
      ctx.bezierCurveTo(-5, -2, -2, -6, 0, -3);
      ctx.bezierCurveTo(2, -6, 5, -2, 0, 3);
      ctx.fill(); ctx.restore();
    };
    const frame = () => {
      tick += 0.008;
      ctx.clearRect(0, 0, w, h);
      for (const p of parts) {
        const sway = Math.sin(tick * 2 + p.phase) * 0.6;
        if (spec.kind === "embers" || spec.kind === "sparkle") {
          p.y -= p.s * 0.7; p.x += sway * 0.4;
          if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
          ctx.fillStyle = spec.kind === "embers" ? "rgba(255,140,40,0.75)" : "rgba(232,200,122,0.9)";
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.7, 0, Math.PI * 2); ctx.fill();
          continue;
        }
        p.y += p.s; p.x += p.drift + sway * 0.5; p.rot += 0.02;
        if (p.y > h + 16) { p.y = -16; p.x = Math.random() * w; }
        if (p.x > w + 16) p.x = -16;
        if (p.x < -16) p.x = w + 16;
        if (spec.kind === "snow") {
          ctx.fillStyle = "rgba(255,255,255,0.92)";
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        } else if (spec.kind === "hearts") {
          ctx.fillStyle = "rgba(219,64,110,0.65)";
          drawHeart(p.x, p.y, 6 + p.r * 2.4);
        } else if (spec.kind === "emoji" && spec.emoji) {
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.sin(tick + p.phase) * 0.5);
          ctx.font = `${15 + p.r * 4}px serif`; ctx.textAlign = "center";
          ctx.globalAlpha = 0.85; ctx.fillText(spec.emoji, 0, 0); ctx.restore();
        } else {
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.fillStyle = p.color; ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r);
          ctx.restore();
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      canvas.remove();
    };
  }, [theme]);

  if (!theme) return null;
  const [left, right] = CORNERS[theme];
  const bulbs = Array.from({ length: 48 }, (_, i) => i);
  const bulbColors = ["#e74c3c", "#f1c40f", "#2ecc71", "#3498db", "#e67e22"];

  return (
    <div className="season-decor" aria-hidden="true">
      {theme === "christmas" && (
        <div className="season-lights">
          {bulbs.map((i) => (
            <span key={i} className="season-bulb"
              style={{ background: bulbColors[i % bulbColors.length], animationDelay: `${(i % 6) * 0.25}s` }} />
          ))}
        </div>
      )}
      {theme === "halloween" && (
        <div className="season-bats">
          <span className="season-bat" style={{ animationDelay: "0s" }}>🦇</span>
          <span className="season-bat" style={{ animationDelay: "6s" }}>🦇</span>
          <span className="season-bat" style={{ animationDelay: "13s" }}>🦇</span>
        </div>
      )}
      <div className="season-corner season-left">{left}</div>
      <div className="season-corner season-right">{right}</div>
      <div className="season-greeting">{GREETINGS[theme]}</div>
    </div>
  );
}
