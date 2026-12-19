import type { Metadata } from "next";
import PolicyPage, { CONTACT_EMAIL, type PolicyLang, type PolicySection } from "@/components/PolicyPage";

export const metadata: Metadata = {
  title: "Accessibilité / Accessibility | iNewton",
  description: "Engagement d'accessibilité d'iNewton et comment signaler un obstacle ou demander un format alternatif. Accessibility commitment and how to report a barrier.",
  alternates: { canonical: "https://www.inewton.ca/accessibility" },
};
const S = (h: string, ...p: string[]): PolicySection => ({ h, p });

const fr: PolicyLang = {
  label: "Français", id: "fr", title: "Accessibilité",
  summary: `En résumé : nous voulons que tout le monde puisse magasiner sur inewton.ca. Si un obstacle vous empêche de consulter un produit, de comprendre une politique ou de passer une commande, écrivez à ${CONTACT_EMAIL} : nous vous aiderons directement et corrigerons le problème.`,
  sections: [
    S("1. Notre engagement", "iNewton s'engage à rendre inewton.ca utilisable par le plus grand nombre, y compris les personnes en situation de handicap visuel, auditif, moteur ou cognitif. Nous visons les pratiques reconnues des Règles pour l'accessibilité des contenus Web (WCAG) 2.1, niveau AA, dans la mesure de nos moyens de petite entreprise : textes lisibles et contrastés, navigation au clavier, textes de remplacement pour les images importantes, structure de titres claire et formulaires étiquetés.",
      "Nous savons que tout n'est pas parfait : certaines images de produits et maquettes sont nombreuses et leurs descriptions peuvent être incomplètes, et des services tiers (paiement Stripe, réseaux sociaux) échappent à notre contrôle direct. Nous améliorons le site en continu et traitons les signalements en priorité."),
    S("2. Signaler un obstacle ou demander de l'aide", `Écrivez à ${CONTACT_EMAIL} en décrivant la page, l'obstacle rencontré et, si vous le souhaitez, la technologie d'assistance utilisée. Réponse visée : un jour ouvrable. Nous vous proposerons une solution immédiate (par exemple décrire un produit, confirmer une taille ou un prix, ou vous aider à compléter une commande par courriel) et nous corrigerons la cause sur le site lorsque c'est en notre pouvoir.`,
      "Formats alternatifs : sur demande, nous pouvons fournir le texte de nos politiques, le détail d'un produit ou une confirmation de commande dans un format plus accessible (texte brut par courriel, gros caractères, lecture à voix haute par téléphone convenu d'avance par courriel), sans frais. Indiquez simplement le format souhaité."),
    S("3. Amélioration continue", "Chaque signalement est consigné et sert à prioriser nos correctifs. Si notre réponse ne vous satisfait pas, vous pouvez vous adresser aux organismes compétents, notamment la Commission des droits de la personne et des droits de la jeunesse du Québec; rien ici ne limite vos droits. Cette page est révisée lorsque le site change de façon importante."),
  ],
};

const en: PolicyLang = {
  label: "English", id: "en", title: "Accessibility",
  summary: `In short: we want everyone to be able to shop at inewton.ca. If a barrier stops you from viewing a product, understanding a policy or placing an order, email ${CONTACT_EMAIL}: we will help you directly and fix the problem.`,
  sections: [
    S("1. Our commitment", "iNewton is committed to making inewton.ca usable by as many people as possible, including people with visual, hearing, motor or cognitive disabilities. We aim for the recognized practices of the Web Content Accessibility Guidelines (WCAG) 2.1, level AA, within our means as a small business: readable, contrasted text, keyboard navigation, alt text for important images, clear heading structure and labelled forms.",
      "We know it is not perfect: product images and mockups are numerous and their descriptions may be incomplete, and third-party services (Stripe checkout, social networks) are outside our direct control. We keep improving the site and treat reports as a priority."),
    S("2. Reporting a barrier or asking for help", `Email ${CONTACT_EMAIL} describing the page, the barrier you hit and, if you wish, the assistive technology used. We aim to reply within one business day. We will offer an immediate workaround (for example describing a product, confirming a size or price, or helping you complete an order by email) and fix the cause on the site where it is in our power.`,
      "Alternative formats: on request we can provide our policy texts, product details or an order confirmation in a more accessible format (plain-text email, large print, read aloud by phone arranged in advance by email), free of charge. Just tell us the format you need."),
    S("3. Continuous improvement", "Every report is logged and used to prioritize fixes. If our response does not satisfy you, you may contact the competent bodies, including Quebec's Commission des droits de la personne et des droits de la jeunesse; nothing here limits your rights. This page is reviewed when the site changes significantly."),
  ],
};

export default function AccessibilityPage() {
  return <PolicyPage fr={fr} en={en} />;
}
