import Link from "next/link";

/**
 * Merchant identity as approved by Isaac (2026-12-19): city + email only.
 * Do NOT add a street address or phone number here or anywhere on the site
 * without his new go-ahead. Return address is given only in the return
 * authorization email, never printed on the site.
 */
export const MERCHANT_CITY = "Montreal, Quebec, Canada";
export const CONTACT_EMAIL = "inewton.mtl@gmail.com";
export const POLICY_UPDATED_FR = "19 décembre 2026";
export const POLICY_UPDATED_EN = "December 19, 2026";

export type PolicySection = {
  /** Heading */
  h: string;
  /** Paragraphs. A line starting with "• " renders as a bullet. */
  p?: string[];
  /** Optional table: first row is the header. */
  table?: string[][];
};

export type PolicyLang = {
  /** e.g. "Français" / "English" */
  label: string;
  /** Anchor id, e.g. "fr" / "en" */
  id: string;
  /** Page title in this language */
  title: string;
  /** Short plain-language summary shown at the top */
  summary: string;
  sections: PolicySection[];
};

/**
 * Bilingual policy page: French first, then English (Quebec Charter of the
 * French language), with in-page anchor links to each language.
 * Body text is plain strings so policies stay easy to review and edit.
 */
export default function PolicyPage({
  fr,
  en,
  updatedFr = POLICY_UPDATED_FR,
  updatedEn = POLICY_UPDATED_EN,
}: {
  fr: PolicyLang;
  en: PolicyLang;
  updatedFr?: string;
  updatedEn?: string;
}) {
  return (
    <div className="container section" style={{ maxWidth: 820 }}>
      <p style={{ margin: "0 0 18px", fontSize: 14 }}>
        <a href={`#${fr.id}`}>Français</a>
        {"  ·  "}
        <a href={`#${en.id}`}>English</a>
      </p>
      <PolicyBlock lang={fr} updated={`Dernière mise à jour : ${updatedFr}.`} />
      <hr style={{ border: "none", borderTop: "1px solid var(--line)", margin: "36px 0" }} />
      <PolicyBlock lang={en} updated={`Last updated: ${updatedEn}.`} />
    </div>
  );
}

function PolicyBlock({ lang, updated }: { lang: PolicyLang; updated: string }) {
  return (
    <section id={lang.id} lang={lang.id === "fr" ? "fr" : "en"}>
      <h2>{lang.title}</h2>
      <p className="sub">{updated}</p>
      <div
        className="note"
        style={{ margin: "0 0 22px", lineHeight: 1.6 }}
      >
        {lang.summary}
      </div>
      {lang.sections.map((s) => (
        <div key={s.h} style={{ marginBottom: 20 }}>
          <h3 style={{ margin: "0 0 8px" }}>{s.h}</h3>
          {(s.p ?? []).map((para, i) =>
            para.startsWith("• ") ? (
              <p key={i} style={{ margin: "0 0 6px 18px", lineHeight: 1.65 }}>
                {para}
              </p>
            ) : (
              <p key={i} style={{ margin: "0 0 10px", lineHeight: 1.65 }}>
                {para}
              </p>
            )
          )}
          {s.table && (
            <div style={{ overflowX: "auto" }}>
              <table className="cart-table" style={{ fontSize: 14 }}>
                <thead>
                  <tr>
                    {s.table[0].map((cell) => (
                      <th key={cell}>{cell}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {s.table.slice(1).map((row, i) => (
                    <tr key={i}>
                      {row.map((cell, j) => (
                        <td key={j} style={{ verticalAlign: "top", lineHeight: 1.55 }}>
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ))}
      <p style={{ marginTop: 26, fontSize: 14 }}>
        {lang.id === "fr" ? (
          <>
            Voir aussi : <Link href="/terms">Conditions de vente</Link> ·{" "}
            <Link href="/returns">Retours et remboursements</Link> ·{" "}
            <Link href="/shipping">Expédition</Link> ·{" "}
            <Link href="/privacy">Confidentialité</Link> ·{" "}
            <Link href="/cookies">Témoins (cookies)</Link> ·{" "}
            <Link href="/accessibility">Accessibilité</Link> ·{" "}
            <Link href="/contact">Nous joindre</Link>
          </>
        ) : (
          <>
            See also: <Link href="/terms">Terms of sale</Link> ·{" "}
            <Link href="/returns">Returns &amp; refunds</Link> ·{" "}
            <Link href="/shipping">Shipping</Link> ·{" "}
            <Link href="/privacy">Privacy</Link> · <Link href="/cookies">Cookies</Link> ·{" "}
            <Link href="/accessibility">Accessibility</Link> ·{" "}
            <Link href="/contact">Contact us</Link>
          </>
        )}
      </p>
    </section>
  );
}
