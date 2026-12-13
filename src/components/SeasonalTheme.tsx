"use client";

import { useEffect, useState } from "react";

// Automatic seasonal themes for inewton.ca.
// The theme switches by itself based on the visitor's date:
//   Christmas  Dec 1 – Dec 26   (snowfall, Santa, Christmas tree, lights)
//   New Year   Dec 27 – Jan 2   (gold confetti)
//   Valentine  Feb 7 – Feb 14   (falling hearts)
//   Halloween  Oct 20 – Oct 31  (dark theme, pumpkins, bats, ghost)
// Preview any theme any time by adding ?theme=christmas (or halloween /
// newyear / valentine) to the URL. ?theme=none turns decorations off.

type Theme = "christmas" | "newyear" | "valentine" | "halloween" | null;

function themeForDate(d: Date): Theme {
  const m = d.getMonth() + 1;
  const day = d.getDate();
  if (m === 12 && day >= 1 && day <= 26) return "christmas";
  if ((m === 12 && day >= 27) || (m === 1 && day <= 2)) return "newyear";
  if (m === 2 && day >= 7 && day <= 14) return "valentine";
  if (m === 10 && day >= 20) return "halloween";
  return null;
}

const GREETINGS: Record<Exclude<Theme, null>, string> = {
  christmas: "🎄 Merry Christmas! 10% OFF with code ART10 🎁",
  newyear: "🎆 Happy New Year! 10% OFF with code ART10 ✨",
  valentine: "💝 Happy Valentine's Day! 10% OFF with code ART10 💕",
  halloween: "🎃 Happy Halloween! 10% OFF with code ART10 👻",
};

export default function SeasonalTheme() {
  const [theme, setTheme] = useState<Theme>(null);

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("theme");
    let t: Theme;
    if (param === "none") t = null;
    else if (param === "christmas" || param === "newyear" || param === "valentine" || param === "halloween")
      t = param;
    else t = themeForDate(new Date());
    setTheme(t);
    if (t) document.body.dataset.theme = t;
    else delete document.body.dataset.theme;
  }, []);

  // Particle layer: snow / hearts / confetti / embers on a fixed canvas.
  useEffect(() => {
    if (!theme) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = document.createElement("canvas");
    canvas.className = "season-canvas";
    canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);
    const onResize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", onResize);

    const confettiColors = ["#c9a86a", "#e8c87a", "#ffffff", "#b03a2e", "#1e6b4f"];
    type P = { x: number; y: number; r: number; s: number; drift: number; phase: number; color: string; rot: number };
    const count = theme === "christmas" ? 130 : 70;
    const parts: P[] = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1.5 + Math.random() * 3,
      s: 0.4 + Math.random() * 1.1,
      drift: Math.random() * 1.2 - 0.6,
      phase: Math.random() * Math.PI * 2,
      color: confettiColors[Math.floor(Math.random() * confettiColors.length)],
      rot: Math.random() * Math.PI,
    }));

    let raf = 0;
    let tick = 0;
    const drawHeart = (x: number, y: number, size: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(size / 10, size / 10);
      ctx.beginPath();
      ctx.moveTo(0, 3);
      ctx.bezierCurveTo(-5, -2, -2, -6, 0, -3);
      ctx.bezierCurveTo(2, -6, 5, -2, 0, 3);
      ctx.fill();
      ctx.restore();
    };
    const frame = () => {
      tick += 0.008;
      ctx.clearRect(0, 0, w, h);
      for (const p of parts) {
        const sway = Math.sin(tick * 2 + p.phase) * 0.6;
        if (theme === "halloween") {
          // embers rise
          p.y -= p.s * 0.7;
          p.x += sway * 0.4;
          if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
          ctx.fillStyle = "rgba(255,140,40,0.75)";
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 0.7, 0, Math.PI * 2);
          ctx.fill();
        } else {
          p.y += p.s;
          p.x += p.drift + sway * 0.5;
          p.rot += 0.02;
          if (p.y > h + 12) { p.y = -12; p.x = Math.random() * w; }
          if (p.x > w + 12) p.x = -12;
          if (p.x < -12) p.x = w + 12;
          if (theme === "christmas") {
            ctx.fillStyle = "rgba(255,255,255,0.92)";
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
          } else if (theme === "valentine") {
            ctx.fillStyle = "rgba(219,64,110,0.65)";
            drawHeart(p.x, p.y, 6 + p.r * 2.4);
          } else {
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r);
            ctx.restore();
          }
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

  const bulbs = Array.from({ length: 48 }, (_, i) => i);
  const bulbColors = ["#e74c3c", "#f1c40f", "#2ecc71", "#3498db", "#e67e22"];

  return (
    <div className="season-decor" aria-hidden="true">
      {theme === "christmas" && (
        <>
          <div className="season-lights">
            {bulbs.map((i) => (
              <span
                key={i}
                className="season-bulb"
                style={{ background: bulbColors[i % bulbColors.length], animationDelay: `${(i % 6) * 0.25}s` }}
              />
            ))}
          </div>
          <div className="season-corner season-left">🎅</div>
          <div className="season-corner season-right">🎄</div>
        </>
      )}
      {theme === "halloween" && (
        <>
          <div className="season-bats">
            <span className="season-bat" style={{ animationDelay: "0s" }}>🦇</span>
            <span className="season-bat" style={{ animationDelay: "6s" }}>🦇</span>
            <span className="season-bat" style={{ animationDelay: "13s" }}>🦇</span>
          </div>
          <div className="season-corner season-left">🎃</div>
          <div className="season-corner season-right">👻</div>
        </>
      )}
      {theme === "newyear" && (
        <>
          <div className="season-corner season-left">🎆</div>
          <div className="season-corner season-right">🥂</div>
        </>
      )}
      {theme === "valentine" && (
        <>
          <div className="season-corner season-left">💝</div>
          <div className="season-corner season-right">🌹</div>
        </>
      )}
      <div className="season-greeting">{GREETINGS[theme]}</div>
    </div>
  );
}
