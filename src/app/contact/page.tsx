import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL } from "@/components/PolicyPage";

export const metadata: Metadata = {
  title: "Nous joindre / Contact Us | iNewton",
  description: "Écrivez à iNewton (Montréal) : commande, retour, impression personnalisée — réponse sous un jour ouvrable. Email iNewton in Montreal, reply within one business day.",
  alternates: { canonical: "https://www.inewton.ca/contact" },
};

export default function ContactPage() {
  return (
    <div className="container section" style={{ maxWidth: 820 }}>
      <p style={{ margin: "0 0 18px", fontSize: 14 }}>
        <a href="#fr">Français</a>
        {"  ·  "}
        <a href="#en">English</a>
      </p>

      <section id="fr" lang="fr">
        <h2>Nous joindre</h2>
        <p className="sub">Une question, une commande, un retour? Écrivez-nous.</p>
        <p style={{ lineHeight: 1.65 }}>
          Courriel : <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> —{" "}
          <b>réponse visée sous un jour ouvrable</b>. Pour une commande, un retour ou un
          remplacement, indiquez votre numéro de commande; pour un article endommagé,
          joignez des photos (vue d&apos;ensemble, gros plan, emballage) dans les 7 jours
          suivant la livraison.
        </p>
        <p style={{ lineHeight: 1.65 }}>
          <b>Impression personnalisée :</b> joignez le fichier image original (pas une
          capture d&apos;écran) et la taille souhaitée; nous confirmerons le prix et la
          faisabilité avant toute impression. En envoyant une image, vous confirmez détenir
          les droits nécessaires pour la faire imprimer (voir les{" "}
          <Link href="/terms">Conditions de vente</Link>).
        </p>
        <p style={{ lineHeight: 1.65 }}>
          iNewton, Montréal, Québec, Canada. Vente par expédition seulement : aucun
          ramassage local, aucune salle d&apos;exposition. Expédition gratuite dès 75 $ CAD
          de marchandises, sinon 9,99 $. N&apos;expédiez aucun retour avant notre
          autorisation : les instructions et l&apos;adresse de retour vous seront données
          dans le courriel d&apos;autorisation (voir{" "}
          <Link href="/returns">Retours et remboursements</Link>).
        </p>
        <p style={{ lineHeight: 1.65 }}>
          Vie privée : la personne en charge de la protection des renseignements personnels
          est le propriétaire d&apos;iNewton, joignable à la même adresse (voir{" "}
          <Link href="/privacy">Confidentialité</Link>). Accessibilité : signalez tout
          obstacle ou demandez un format alternatif par courriel (voir{" "}
          <Link href="/accessibility">Accessibilité</Link>). Réponses rapides :{" "}
          <Link href="/faq">FAQ</Link>.
        </p>
      </section>

      <hr style={{ border: "none", borderTop: "1px solid var(--line)", margin: "36px 0" }} />

      <section id="en" lang="en">
        <h2>Contact us</h2>
        <p className="sub">A question, an order, a return? Email us.</p>
        <p style={{ lineHeight: 1.65 }}>
          Email: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> —{" "}
          <b>we aim to reply within one business day</b>. For an order, return or
          replacement, include your order number; for a damaged item, attach photos
          (overall view, close-up, packaging) within 7 days of delivery.
        </p>
        <p style={{ lineHeight: 1.65 }}>
          <b>Custom print:</b> attach the original image file (not a screenshot) and the
          size you want; we will confirm price and feasibility before printing anything.
          By sending an image you confirm you hold the rights needed to have it printed
          (see the <Link href="/terms">Terms of Sale</Link>).
        </p>
        <p style={{ lineHeight: 1.65 }}>
          iNewton, Montreal, Quebec, Canada. Shipping only: no local pickup, no showroom.
          Free shipping on merchandise subtotals of $75 CAD or more, otherwise $9.99. Do
          not ship any return before our authorization: instructions and the return
          address are provided in the authorization email (see{" "}
          <Link href="/returns">Returns &amp; refunds</Link>).
        </p>
        <p style={{ lineHeight: 1.65 }}>
          Privacy: the person in charge of the protection of personal information is the
          owner of iNewton, reachable at the same address (see{" "}
          <Link href="/privacy">Privacy</Link>). Accessibility: report any barrier or ask
          for an alternative format by email (see{" "}
          <Link href="/accessibility">Accessibility</Link>). Quick answers:{" "}
          <Link href="/faq">FAQ</Link>.
        </p>
        <p style={{ lineHeight: 1.65 }}>
          You can also find us on{" "}
          <a href="https://www.instagram.com/inewton.ca/" target="_blank" rel="noreferrer">Instagram</a>
          ,{" "}
          <a href="https://www.tiktok.com/@inewton.ca" target="_blank" rel="noreferrer">TikTok</a>
          {" "}and{" "}
          <a href="https://www.facebook.com/profile.php?id=61555559154211" target="_blank" rel="noreferrer">Facebook</a>
          {" "}(@inewton.ca).
        </p>
      </section>
    </div>
  );
}
