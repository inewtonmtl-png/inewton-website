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
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 16 }}>
          {[
            { handle: "red-fox-portrait-canvas-wall-art", color: "#161616" },
            { handle: "african-elephant-canvas-wall-art", color: "#5e1f24" },
            { handle: "angry-panda-canvas-wall-art", color: "#1d2a4a" },
            { handle: "armored-war-horse-canvas-wall-art", color: "#f7f7f7" },
          ].map((pick) => {
            const tee = (teesData as Tee[]).find((t) => t.handle === pick.handle);
            if (!tee) return null;
            return (
              <Link key={tee.handle} href={`/tshirts/${tee.handle}`} style={{ textDecoration: "none", color: "inherit", border: "1px solid var(--line)", borderRadius: 16, padding: 12, background: "#fff", textAlign: "center" }}>
                <TeeMockup tee={tee} colorHex={pick.color} />
                <div style={{ fontWeight: 800, marginTop: 10 }}>{tee.name} T-Shirt</div>
                <div style={{ fontSize: 13, color: "#6f6a61" }}>XS–3XL · 5 colors · from $34.99 CAD</div>
              </Link>
            );
          })}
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
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 16 }}>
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
        <h2>
          iNewton Phone Covers{" "}
          <span style={{ background: "#b03a2e", color: "#fff", fontSize: 12, fontWeight: 800, letterSpacing: ".07em", borderRadius: 99, padding: "3px 11px", verticalAlign: "middle" }}>
            COMING SOON
          </span>
        </h2>
        <p className="sub">
          Upload your own image or choose iNewton artwork — custom covers for Apple iPhone,
          Samsung Galaxy and Google Pixel, in Clear, Black, White, Navy and Pink, gloss or matte.
          Clear $29.99 · Tough $39.99 · MagSafe Tough $44.99 CAD. Preview your exact model today.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 16 }}>
          {[
            { name: "Red Fox Portrait", detail: "iPhone · Black · Tough", img: "/phone-case-scenes/red-fox-iphone.svg", alt: "Red Fox Portrait artwork on a black iPhone cover held in hand" },
            { name: "Starry Night Sky", detail: "Samsung Galaxy · Tough", img: "/phone-case-scenes/starry-night-samsung.svg", alt: "Starry night sky artwork on a Samsung Galaxy cover" },
            { name: "Peacock", detail: "Google Pixel · Clear", img: "/phone-case-scenes/peacock-pixel.svg", alt: "Peacock artwork on a clear Google Pixel cover held in hand" },
            { name: "Moon over Water", detail: "iPhone · Navy · Tough", img: "/phone-case-scenes/moon-iphone.svg", alt: "Moon over water artwork on a navy iPhone cover" },
          ].map((c) => (
            <Link key={c.name} href="/phone-covers" style={{ textDecoration: "none", color: "inherit", border: "1px solid var(--line)", borderRadius: 16, padding: 12, background: "#fff", textAlign: "center" }}>
              <span style={{ position: "relative", display: "block" }}>
                <Image src={c.img} alt={c.alt} width={584} height={880} loading="lazy" style={{ width: "100%", height: "auto", aspectRatio: "584 / 880", objectFit: "cover", borderRadius: 12, display: "block" }} />
                <span style={{ position: "absolute", top: 10, left: 10, background: "#b03a2e", color: "#fff", fontSize: 10, fontWeight: 800, letterSpacing: ".07em", borderRadius: 99, padding: "3px 10px" }}>COMING SOON</span>
              </span>
              <div style={{ fontWeight: 800, marginTop: 10 }}>{c.name} Phone Cover</div>
              <div style={{ fontSize: 13, color: "#6f6a61" }}>{c.detail} · from $29.99 CAD</div>
            </Link>
          ))}
        </div>
        <p style={{ marginTop: 18 }}>
          <Link href="/phone-covers" className="btn btn-gold">Preview your phone cover</Link>
        </p>
      </section>

      <section className="section">
        <h2>
          iNewton Fridge Magnets{" "}
          <span style={{ background: "#b03a2e", color: "#fff", fontSize: 12, fontWeight: 800, letterSpacing: ".07em", borderRadius: 99, padding: "3px 11px", verticalAlign: "middle" }}>
            COMING SOON
          </span>
        </h2>
        <p className="sub">
          Your photo or iNewton artwork on glossy fridge magnets — protective gloss laminate
          layer, rounded corners. 2×2, 3×3 and 4×6 in, packs of 3, 6, 9 or 12, from $19.99 CAD.
          Family, pet and wedding photos, or match the canvas on your wall.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 16 }}>
          {[
            { name: "Red Fox Portrait", detail: "2×2 · 3×3 · 4×6 in", img: "/magnet-scenes/red-fox-magnet.svg", alt: "Red Fox Portrait glossy fridge magnet on a stainless fridge door" },
            { name: "Starry Night Sky", detail: "2×2 · 3×3 · 4×6 in", img: "/magnet-scenes/starry-night-magnet.svg", alt: "Starry night sky glossy fridge magnet on a stainless fridge door" },
            { name: "Peacock", detail: "2×2 · 3×3 · 4×6 in", img: "/magnet-scenes/peacock-magnet.svg", alt: "Peacock feather glossy fridge magnet on a stainless fridge door" },
            { name: "Your Photo", detail: "Upload your own photo", img: "/magnet-scenes/your-photo-magnet.svg", alt: "Family and dog photo glossy fridge magnet on a stainless fridge door" },
          ].map((c) => (
            <Link key={c.name} href="/fridge-magnets" style={{ textDecoration: "none", color: "inherit", border: "1px solid var(--line)", borderRadius: 16, padding: 12, background: "#fff", textAlign: "center" }}>
              <span style={{ position: "relative", display: "block" }}>
                <Image src={c.img} alt={c.alt} width={430} height={500} loading="lazy" style={{ width: "100%", height: "auto", aspectRatio: "430 / 500", objectFit: "cover", borderRadius: 12, display: "block" }} />
                <span style={{ position: "absolute", top: 10, left: 10, background: "#b03a2e", color: "#fff", fontSize: 10, fontWeight: 800, letterSpacing: ".07em", borderRadius: 99, padding: "3px 10px" }}>COMING SOON</span>
              </span>
              <div style={{ fontWeight: 800, marginTop: 10 }}>{c.name} Fridge Magnet</div>
              <div style={{ fontSize: 13, color: "#6f6a61" }}>{c.detail} · from $19.99 CAD</div>
            </Link>
          ))}
        </div>
        <p style={{ marginTop: 18 }}>
          <Link href="/fridge-magnets" className="btn btn-gold">Preview your fridge magnet</Link>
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
          and shipped ready to hang — no extra hardware needed. Free shipping on orders $75+ in Canada
          and the US, otherwise $9.99. Shipping only, no local pickup. Montreal, Canada.
        </p>
      </section>
    </div>
  );
}
