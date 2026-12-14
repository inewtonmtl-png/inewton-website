import Image from "next/image";
import Link from "next/link";
import { getAllProducts, getHomeData, getProduct } from "@/lib/catalog";
import { Price } from "@/lib/currency";
import ProductCard from "@/components/ProductCard";
import { CushionMockup, type Cushion } from "@/components/Cushions";
import cushionsData from "@/data/cushions.json";

export default function HomePage() {
  const home = getHomeData();
  const best = home.bestSellers.map((h) => getProduct(h)).filter((p): p is NonNullable<typeof p> => !!p);
  const total = getAllProducts().length;

  return (
    <div className="container">
      <section className="hero">
        <div>
          <span className="badge-art10">ART10 — 10% OFF</span>
          <h1 style={{ marginTop: 14 }}>Canvas wall art that makes a room feel like home.</h1>
          <p>
            Gallery-wrapped canvas prints on solid wood frames — ready to hang, made to last.
            {` ${total.toLocaleString()} designs, from $35 CAD, with free shipping over $75.`}
          </p>
          <Link href="/shop" className="btn btn-gold">Shop all art</Link>{" "}
          <Link href="/shop?cat=Diwali" className="btn btn-outline">Diwali collection</Link>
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
        <h2>
          iNewton T-Shirts{" "}
          <span style={{ background: "#b03a2e", color: "#fff", fontSize: 12, fontWeight: 800, letterSpacing: ".07em", borderRadius: 99, padding: "3px 11px", verticalAlign: "middle" }}>
            COMING SOON
          </span>
        </h2>
        <p className="sub">
          100 subject-only artworks on premium Bella+Canvas tees — buttery-soft Airlume cotton, subject cut out and printed center
          chest, no background. Logo and size inside the neck. Black, White, Navy, Heather Grey
          and Maroon, XS to 3XL, from $34.99 CAD.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 16 }}>
          {[
            { name: "Red Fox Portrait", img: "/tees/red-fox-portrait-canvas-wall-art.svg", color: "#161616", handle: "red-fox-portrait-canvas-wall-art" },
            { name: "African Elephant", img: "/tees/african-elephant-canvas-wall-art.svg", color: "#5e1f24", handle: "african-elephant-canvas-wall-art" },
            { name: "Angry Panda", img: "/tees/angry-panda-canvas-wall-art.svg", color: "#1d2a4a", handle: "angry-panda-canvas-wall-art" },
            { name: "Armored War Horse", img: "/tees/armored-war-horse-canvas-wall-art.svg", color: "#f7f7f7", handle: "armored-war-horse-canvas-wall-art" },
          ].map((t) => (
            <Link key={t.handle} href={`/tshirts/${t.handle}`} style={{ textDecoration: "none", color: "inherit", border: "1px solid var(--line)", borderRadius: 16, padding: 16, background: "#fff", textAlign: "center" }}>
              <div style={{ position: "relative", display: "inline-block", width: "100%", maxWidth: 210 }}>
                <svg viewBox="0 0 200 200" style={{ width: "100%", height: "auto", display: "block", filter: "drop-shadow(0 12px 20px rgba(0,0,0,.28))" }} aria-hidden>
                  <path d="M70 18 L40 30 L14 66 L44 80 L44 182 L156 182 L156 80 L186 66 L160 30 L130 18 Q100 36 70 18 Z" fill={t.color} stroke="rgba(0,0,0,.25)" strokeWidth="2" />
                  <path d="M70 18 Q100 36 130 18 Q100 28 70 18" fill="rgba(0,0,0,.18)" />
                </svg>
                <Image src={t.img} alt={`${t.name} T-shirt`} width={240} height={400} loading="lazy" style={{ position: "absolute", left: "50%", top: "27%", transform: "translateX(-50%)", width: "52%", height: "auto", maxHeight: "62%", objectFit: "contain" }} />
              </div>
              <div style={{ fontWeight: 800, marginTop: 10 }}>{t.name} T-Shirt</div>
              <div style={{ fontSize: 13, color: "#6f6a61" }}>XS–3XL · 5 colors · from $34.99 CAD</div>
            </Link>
          ))}
        </div>
        <p style={{ marginTop: 18 }}>
          <Link href="/tshirts" className="btn btn-gold">Preview all 100 T-shirt designs</Link>
        </p>
      </section>


      <section className="section">
        <h2>
          iNewton Cushions{" "}
          <span style={{ background: "#b03a2e", color: "#fff", fontSize: 12, fontWeight: 800, letterSpacing: ".07em", borderRadius: 99, padding: "3px 11px", verticalAlign: "middle" }}>
            COMING SOON
          </span>
        </h2>
        <p className="sub">
          50 favorite artworks on soft square cushions — insert included, hidden zipper.
          Only two sizes: 16 × 16 in for $44.99 CAD and 18 × 18 in for $49.99 CAD.
          Match your canvas on the wall with a cushion on the sofa.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 16 }}>
          {(cushionsData as Cushion[]).slice(0, 4).map((c) => (
            <Link key={c.handle} href={`/cushions/${c.handle}`} style={{ textDecoration: "none", color: "inherit", border: "1px solid var(--line)", borderRadius: 16, padding: 12, background: "#fff", textAlign: "center" }}>
              <CushionMockup cushion={c} size={{ label: "18 × 18 in", inches: 18, price: 49.99 }} />
              <div style={{ fontWeight: 800, marginTop: 10 }}>{c.name} Cushion</div>
              <div style={{ fontSize: 13, color: "#6f6a61" }}>16×16 · 18×18 in · from $44.99 CAD</div>
            </Link>
          ))}
        </div>
        <p style={{ marginTop: 18 }}>
          <Link href="/cushions" className="btn btn-gold">Preview all 50 cushion designs</Link>
        </p>
      </section>

      <section className="section">
        <h2>Shop by category</h2>
        <p className="sub">Find the right piece for every wall.</p>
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

      <section className="section">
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


      <section className="section">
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
          and shipped ready to hang — no extra hardware needed. Free shipping over $75 in Canada
          and the US, otherwise $9.99. Shipping only, no local pickup. Montreal, Canada.
        </p>
      </section>
    </div>
  );
}
