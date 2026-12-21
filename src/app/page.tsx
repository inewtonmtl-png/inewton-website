import Image from "next/image";
import Link from "next/link";
import { getAllProducts, getHomeData, getProduct } from "@/lib/catalog";
import { Price } from "@/lib/currency";
import ProductCard from "@/components/ProductCard";
import { CushionMockup, type Cushion } from "@/components/Cushions";
import cushionsData from "@/data/cushions.json";
import { TeeMockup, type Tee } from "@/components/Tshirts";
import teesData from "@/data/tshirts.json";

export default function HomePage() {
  const home = getHomeData();
  const best = home.bestSellers.map((h) => getProduct(h)).filter((p): p is NonNullable<typeof p> => !!p);
  const total = getAllProducts().length;
  const foxTee = (teesData as Tee[]).find((t) => t.handle === "red-fox-portrait-canvas-wall-art");
  const foxCushion = (cushionsData as Cushion[])[0];

  return (
    <div className="container">
<section className="hero">
        <div>
          <span className="badge-art10">ART10 — 10% OFF</span>
          <h1 style={{ marginTop: 14 }}>Canvas wall art that makes a room feel like home.</h1>
          <p>
            Gallery-wrapped canvas prints on solid wood frames — ready to hang, made to last.
            {` ${total.toLocaleString()} designs, from $35 CAD, with free shipping on orders $75+.`}
          </p>
          <Link href="/shop" className="btn btn-gold">Shop all art</Link>{" "}
          <Link href="/#departments" className="btn btn-outline">Shop by department</Link>
        </div>
        <div>
          <Image
            src={home.hero.image}
            alt="Red fox portrait canvas in a living room"
            width={1320}
            height={880}
            priority
            style={{ borderRadius: 6 }}
          />
        </div>
      </section>

      <section className="section" id="departments">
        <h2>Shop by Department</h2>
        <p className="sub">Every iNewton product line has its own department — canvas ready to order today, new lines previewing soon.</p>
        <div className="dept-grid">
          <Link href="/shop" className="dept-card featured">
            <Image src={home.hero.image} alt="Canvas wall art in a living room" width={1320} height={495} loading="lazy" className="dept-img" />
            <div className="label">
              <b>🖼️ Canvas Wall Art</b>
              <span>{total.toLocaleString()} designs · gallery-wrapped, ready to hang · from $35 CAD</span>
              <span className="dept-cta">Shop canvas →</span>
            </div>
          </Link>
          <Link href="/tshirts" className="dept-card">
            <span className="dept-badge">COMING SOON</span>
            {foxTee && (
              <span className="dept-mock"><TeeMockup tee={foxTee} colorHex="#161616" /></span>
            )}
            <div className="label">
              <b>👕 T-Shirts</b>
              <span>100 designs · XS–3XL · from $34.99 CAD</span>
              <span className="dept-cta">Preview T-Shirts →</span>
            </div>
          </Link>
          <Link href="/cushions" className="dept-card">
            <span className="dept-badge">COMING SOON</span>
            {foxCushion && (
              <span className="dept-mock"><CushionMockup cushion={foxCushion} size={{ label: "18 × 18 in", inches: 18, price: 49.99 }} /></span>
            )}
            <div className="label">
              <b>🛋️ Cushions</b>
              <span>50 designs · 16×16 &amp; 18×18 in · from $44.99 CAD</span>
              <span className="dept-cta">Preview Cushions →</span>
            </div>
          </Link>
          <Link href="/phone-covers" className="dept-card">
            <span className="dept-badge">COMING SOON</span>
            <Image src="/phone-case-scenes/red-fox-iphone.svg" alt="Red Fox Portrait artwork on a black iPhone cover" width={584} height={438} loading="lazy" className="dept-img" />
            <div className="label">
              <b>📱 Phone Covers</b>
              <span>iPhone · Samsung · Pixel · from $29.99 CAD</span>
              <span className="dept-cta">Preview your cover →</span>
            </div>
          </Link>
          <Link href="/fridge-magnets" className="dept-card">
            <span className="dept-badge">COMING SOON</span>
            <Image src="/magnet-scenes/red-fox-magnet.svg" alt="Red Fox Portrait glossy fridge magnet on a stainless fridge door" width={430} height={323} loading="lazy" className="dept-img" />
            <div className="label">
              <b>🧲 Fridge Magnets</b>
              <span>Your photo or artwork · packs of 3–12 · from $19.99 CAD</span>
              <span className="dept-cta">Preview your magnet →</span>
            </div>
          </Link>
          <Link href="/#floating-frames" className="dept-card">
            <span className="dept-badge">COMING SOON</span>
            <span className="dept-mock" style={{ background: "#efe9db" }}>
              <span style={{ display: "inline-block", lineHeight: 0, padding: 8, background: "#111", boxShadow: "0 14px 30px rgba(0,0,0,.3)" }}>
                <Image src="https://cdn.shopify.com/s/files/1/0950/7622/1175/files/iN100_front.jpg?v=1791677914" alt="Red Fox Portrait canvas in a black floating frame" width={396} height={660} loading="lazy" style={{ width: 110, height: "auto", aspectRatio: "12 / 20", objectFit: "cover", display: "block" }} />
              </span>
            </span>
            <div className="label">
              <b>Floating Frames</b>
              <span>Black · White · Gold · preview on any canvas</span>
              <span className="dept-cta">Preview frames →</span>
            </div>
          </Link>
          <Link href="/#duo-trio-sets" className="dept-card">
            {home.bundles[0] && (
              <Image src={home.bundles[0].image} alt="Duo and Trio canvas sets" width={600} height={450} loading="lazy" className="dept-img" />
            )}
            <div className="label">
              <b>🎁 Duo &amp; Trio Sets</b>
              <span>2 or 3 canvases together · from $59 CAD</span>
              <span className="dept-cta">Shop sets →</span>
            </div>
          </Link>
        </div>
      </section>

<section className="section">
        <h2>Best sellers</h2>
        <p className="sub">A varied pick from across the collection — wildlife, festive, spiritual and more.</p>
        <div className="grid">
          {best.map((p) => (
            <ProductCard
              key={p.handle}
              p={{ handle: p.handle, title: p.title, image: p.images[0].url, minPrice: p.minPrice }}
            />
          ))}
        </div>
      </section>

<section className="section">
        <h2>Canvas by category</h2>
        <p className="sub">Find the right canvas piece for every wall.</p>
        <div className="cat-grid">
          {home.categories.map((c) => (
            <Link key={c.name} href={`/shop?cat=${encodeURIComponent(c.name)}`} className="cat-card">
              <Image src={c.image} alt={c.name} width={800} height={600} loading="lazy" style={{ width: "100%", height: "auto", aspectRatio: "4 / 3", objectFit: "cover" }} />
              <div className="label">
                <b>{c.name}</b>
                <span>{c.count} designs</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

<section className="section" id="duo-trio-sets">
        <h2>Duo &amp; Trio sets</h2>
        <p className="sub">
          Two or three separate gallery-wrapped canvases, sold together at a set price.
          12×20 Duo $59 · Trio $85 · 16×32 Duo $85 · Trio $125.
        </p>
        <div className="bundle-strip">
          {home.bundles.map((b) => {
            const cheapest = Math.min(...b.options.map((o) => o.price));
            return (
              <Link key={b.key} href={`/products/${b.options[0].handle}`} className="bundle">
                <Image src={b.image} alt={b.name} width={600} height={600} loading="lazy" style={{ width: "100%", height: "auto", aspectRatio: "1", objectFit: "cover" }} />
                <div className="b-body">
                  <b>{b.name}</b>
                  <div>
                    <span className="from">From </span>
                    <span className="price"><Price cad={cheapest} /></span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

<section className="section" id="floating-frames">
        <h2>
          Floating frames{" "}
          <span style={{ background: "#b03a2e", color: "#fff", fontSize: 12, fontWeight: 800, letterSpacing: ".07em", borderRadius: 99, padding: "3px 11px", verticalAlign: "middle" }}>
            COMING SOON
          </span>
        </h2>
        <p className="sub">
          Soon you&apos;ll be able to add a slim floating frame around any canvas — the artwork
          appears to float inside the frame for a true gallery look. Preview them today on any
          product page.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 16 }}>
          {[
            { name: "⬛ Black Floater", text: "The gallery classic — works with almost every design.", bg: "#111", img: "https://cdn.shopify.com/s/files/1/0950/7622/1175/files/iN100_front.jpg?v=1791677914", alt: "Red Fox Portrait canvas in a black floating frame" },
            { name: "⬜ White Floater", text: "Bright and airy — nurseries, coastal and light rooms.", bg: "#fafafa", img: "https://cdn.shopify.com/s/files/1/0950/7622/1175/files/iN123_front.jpg?v=1791095895", alt: "Starry Night Sky canvas in a white floating frame" },
            { name: "🟨 Gold Floater", text: "Warm luxury shine — made for religious and festive art.", bg: "linear-gradient(135deg,#a87f2d,#e8c877 45%,#a87f2d)", img: "https://cdn.shopify.com/s/files/1/0950/7622/1175/files/iN001_front.jpg?v=1791092574", alt: "Golden Temple Night canvas in a gold floating frame" },
          ].map((f) => (
            <div key={f.name} style={{ border: "1px solid var(--line)", borderRadius: 16, padding: 18, background: "#fff", textAlign: "center" }}>
              <div style={{ display: "inline-block", lineHeight: 0, padding: 9, background: f.bg, boxShadow: "0 14px 30px rgba(0,0,0,.3)" }}>
                <Image src={f.img} alt={f.alt} width={396} height={660} loading="lazy" style={{ width: 132, height: "auto", aspectRatio: "12 / 20", objectFit: "cover", display: "block", boxShadow: "0 0 0 2px rgba(0,0,0,.35)" }} />
              </div>
              <div style={{ fontWeight: 800, marginTop: 14 }}>{f.name}</div>
              <div style={{ fontSize: 13, color: "#6f6a61", marginTop: 3 }}>{f.text}</div>
            </div>
          ))}
        </div>
      </section>

<section className="section">
        <h2>Why iNewton</h2>
        <p className="sub">
          Printed in true-to-life detail on fade-resistant canvas, hand-stretched over solid pine,
          and shipped ready to hang — no extra hardware needed. Free shipping on orders $75+ in Canada
          and the US, otherwise $9.99. Shipping only, no local pickup. Montreal, Canada.
        </p>
      </section>
    </div>
  );
}
