import type { Metadata } from "next";
import PolicyPage, { CONTACT_EMAIL, type PolicyLang } from "@/components/PolicyPage";

export const metadata: Metadata = {
  title: "Témoins (cookies) / Cookies | iNewton",
  description: "iNewton n'utilise aucun témoin publicitaire ni d'analyse : stockage local pour le panier, la devise et la Boîte mystère, et comptage anonyme des visites (nombres seulement). No ad or analytics cookies; anonymous visit counting only.",
  alternates: { canonical: "https://www.inewton.ca/cookies" },
};

const fr: PolicyLang = {
  label: "Français", id: "fr", title: "Politique sur les témoins (cookies) et le stockage local",
  summary: "En résumé : aucun témoin publicitaire, aucun pixel de suivi, aucun outil d'analyse comportementale. Votre navigateur conserve seulement votre panier, votre devise et votre prix Boîte mystère, sur votre appareil. Nous comptons les visites du site en nombres anonymes seulement, sans aucun renseignement personnel. Vous pouvez tout effacer en tout temps.",
  sections: [
    { h: "1. Ce que nous utilisons", p: [
      "Un témoin (cookie) est un petit fichier déposé par un site dans votre navigateur; le stockage local (localStorage) conserve des données sur votre appareil sans les envoyer automatiquement à chaque page. Voici exhaustivement ce que le site utilise, en date du 20 décembre 2026 :",
    ], table: [
      ["Nom", "Type", "Finalité", "Durée"],
      ["inewton-cart-v1", "Stockage local", "Conserver les articles de votre panier entre les visites.", "Jusqu'à effacement par vous ou vidage du panier"],
      ["inewton-currency-v1", "Stockage local", "Mémoriser votre choix d'affichage CAD ou USD approximatif.", "Jusqu'à effacement par vous"],
      ["inewton-usd-rate-v1", "Stockage local", "Mettre en cache le taux de change indicatif USD (frankfurter.app) pour éviter des requêtes répétées.", "Environ 24 heures"],
      ["inewton-mystery-v1", "Stockage local", "Mémoriser votre participation à la Boîte mystère et le prix gagné (10/15/20 %), pour l'appliquer au paiement et éviter les tirages répétés.", "Prix valide 48 heures; trace jusqu'à effacement par vous"],
      ["inewton-visit-counted", "Stockage de session", "Comptage anonyme des visites : indiquer, sur votre appareil seulement et sans jamais être transmis, que la visite de cette session de navigateur a déjà été comptée, afin de compter des nombres totaux de visites et de pages vues. Aucun identifiant, aucun renseignement personnel.", "Jusqu'à la fin de la session du navigateur"],
      ["Session d'administration", "Témoin essentiel", "Maintenir la session du gestionnaire du site (réservé à iNewton, jamais déposé pour un visiteur ordinaire).", "30 jours, administration seulement"],
    ]},
    { h: "2. Ce que nous n'utilisons pas", p: [
      "Aucun témoin publicitaire, aucun pixel Meta/TikTok/Google, aucun outil d'analyse d'audience comportementale ou d'enregistrement de session, aucun suivi entre sites et aucune vente de données de navigation. Le seul comptage est anonyme : des nombres totaux de pages vues et de visites par jour, sans témoin, sans identifiant, sans adresse IP conservée et sans profil — il ne permet pas de savoir qui vous êtes ni quelles pages vous avez vues. Si nous ajoutons un jour des outils de suivi, nous mettrons cette page à jour et obtiendrons le consentement requis par la Loi 25 avant leur activation.",
      "Attention : lorsque vous cliquez vers Stripe (paiement), Instagram, TikTok ou Facebook, ces services déposent leurs propres témoins selon leurs politiques. Les images de produits servies par le CDN Shopify et l'hébergement Vercel reçoivent votre adresse IP et des données d'appareil dans leurs journaux techniques, sans témoin publicitaire de notre part (voir la politique de confidentialité).",
    ]},
    { h: "3. Gérer ou effacer ces données", p: [
      "Vous pouvez effacer le stockage local et les témoins dans les réglages de votre navigateur (historique / données de site pour inewton.ca) et bloquer les témoins tiers. Conséquences : panier vidé, devise revenue au CAD, prix Boîte mystère perdu s'il n'a pas été utilisé. Le site reste utilisable sans stockage local, mais le panier ne survivra pas à un changement de page. La plupart des navigateurs offrent aussi un mode de navigation privée qui efface ces données à la fermeture.",
      `Question sur cette page : ${CONTACT_EMAIL}. Cette politique fait partie de la politique de confidentialité.`,
    ]},
  ],
};

const en: PolicyLang = {
  label: "English", id: "en", title: "Cookies and Local Storage Policy",
  summary: "In short: no advertising cookies, no tracking pixels, no behavioural analytics. Your browser stores only your cart, your currency choice and your Mystery Box prize, on your device. We count website visits as anonymous numbers only, with no personal information. You can clear it all at any time.",
  sections: [
    { h: "1. What we use", p: [
      "A cookie is a small file a site stores in your browser; local storage (localStorage) keeps data on your device without sending it automatically with every page. Here is everything the site uses, as of December 20, 2026:",
    ], table: [
      ["Name", "Type", "Purpose", "Duration"],
      ["inewton-cart-v1", "Local storage", "Keep your cart items between visits.", "Until you clear it or empty the cart"],
      ["inewton-currency-v1", "Local storage", "Remember your CAD or approximate USD display choice.", "Until you clear it"],
      ["inewton-usd-rate-v1", "Local storage", "Cache the indicative USD exchange rate (frankfurter.app) to avoid repeat requests.", "About 24 hours"],
      ["inewton-mystery-v1", "Local storage", "Remember your Mystery Box play and prize (10/15/20%) to apply it at checkout and prevent repeat draws.", "Prize valid 48 hours; record until you clear it"],
      ["inewton-visit-counted", "Session storage", "Anonymous visit counting: mark, on your device only and never transmitted, that this browser session's visit has already been counted, so we can count aggregate visit and page-view numbers. No identifier, no personal information.", "Until the browser session ends"],
      ["Admin session", "Essential cookie", "Keep the site manager signed in (iNewton only, never set for ordinary visitors).", "30 days, admin only"],
    ]},
    { h: "2. What we do not use", p: [
      "No advertising cookies, no Meta/TikTok/Google pixels, no behavioural audience-analytics or session-recording tools, no cross-site tracking and no sale of browsing data. The only counting is anonymous: aggregate page-view and visit numbers per day, with no cookie, no identifier, no stored IP address and no profile — it cannot tell who you are or which pages you viewed. If we ever add tracking tools, we will update this page and obtain the consent Law 25 requires before activating them.",
      "Note: when you click through to Stripe (payment), Instagram, TikTok or Facebook, those services set their own cookies under their policies. Product images served by the Shopify CDN and Vercel hosting receive your IP address and device data in technical logs, with no advertising cookie from us (see the privacy policy).",
    ]},
    { h: "3. Managing or clearing this data", p: [
      "You can clear local storage and cookies in your browser settings (history / site data for inewton.ca) and block third-party cookies. Effects: cart emptied, currency back to CAD, unused Mystery Box prize lost. The site still works without local storage, but the cart will not survive a page change. Most browsers also offer a private-browsing mode that clears this data on close.",
      `Questions about this page: ${CONTACT_EMAIL}. This policy forms part of the privacy policy.`,
    ]},
  ],
};

export default function CookiesPage() {
  return <PolicyPage fr={fr} en={en} updatedFr="20 décembre 2026" updatedEn="December 20, 2026" />;
}
