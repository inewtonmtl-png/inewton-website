import Link from "next/link";
import { getAllProducts } from "@/lib/catalog";

const DESIGN_COUNT = getAllProducts().length.toLocaleString("en-CA");

export default function NotFound() {
  return (
    <div className="container section" style={{ textAlign: "center", maxWidth: 640 }}>
      <div style={{ fontSize: 64 }}>🖼️</div>
      <h2>This wall is blank</h2>
      <p className="sub">
        The page you&apos;re looking for doesn&apos;t exist — but {DESIGN_COUNT} canvases do.
      </p>
      <p>
        <Link href="/shop" className="btn btn-gold">Shop all art</Link>{" "}
        <Link href="/" className="btn btn-outline">Back to home</Link>
      </p>
      <p style={{ fontSize: 14, color: "#6f6a61", marginTop: 18 }}>
        Looking for something specific? Try{" "}
        <Link href="/shop?cat=Christmas">Christmas</Link>,{" "}
        <Link href="/shop?cat=Animals%20%26%20Wildlife">Animals</Link> or{" "}
        <Link href="/faq">our FAQ</Link>.
      </p>
    </div>
  );
}
