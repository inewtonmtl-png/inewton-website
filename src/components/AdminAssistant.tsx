"use client";

import { useState } from "react";

// iNewton Assistant — a small rule-based helper inside /admin.
//
// It answers ONLY from the role-filtered summary object the server passes
// in as props (computed from Stripe orders on the server). There is no
// external AI API call, nothing leaves the page, and it is not a general
// AI model: it matches keywords to the store numbers it was given.
// Fields the signed-in department may not see arrive as null, and the
// assistant says so instead of guessing.

export type AssistantSummary = {
  roleLabel: string;
  totalOrders: number | null;
  revenue: string | null;
  averageOrder: string | null;
  ordersLast30Days: number | null;
  revenueLast30Days: string | null;
  uniqueCustomers: number | null;
  repeatCustomers: number | null;
  toShip: number | null;
  shipped: number | null;
  delivered: number | null;
  lateCount: number | null;
  lateToShip: number | null;
  lateDelivery: number | null;
  topProduct: string | null;
  topProductUnits: number | null;
  reviewsTotal: number | null;
  reviewsFiveStar: number | null;
  reviewsAverage: string | null;
  staffAccess: string | null;
};

type Message = { from: "you" | "assistant"; text: string };

const NO_ACCESS =
  "Your department access doesn't include that, so I can't show it here. The owner can see everything, and Accounting can see revenue and analytics.";

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

function answer(question: string, s: AssistantSummary): string {
  const q = question.toLowerCase();

  if (/\b(hi|hello|hey)\b/.test(q) && q.length < 30) {
    return `Hello! I'm the iNewton Assistant. Ask me about orders, late shipments, top products, reviews or visits — I answer from your store data, filtered for ${s.roleLabel} access.`;
  }

  if (/(late|overdue|delay|behind)/.test(q)) {
    if (s.lateCount === null) return NO_ACCESS;
    if (s.lateCount === 0)
      return "Good news — no late orders right now. Late means: still to ship after 5 days, or shipped more than 14 days ago and not delivered yet.";
    return `There ${s.lateCount === 1 ? "is" : "are"} ${plural(s.lateCount, "late order")}: ${s.lateToShip ?? 0} late to ship (waiting more than 5 days) and ${s.lateDelivery ?? 0} late delivery (shipped more than 14 days ago, not delivered). The Dashboard tab lists them with how many days old each one is.`;
  }

  if (/(revenue|sales|money|earn|income|made|average order|aov)/.test(q)) {
    if (s.revenue === null) return NO_ACCESS;
    let text = `Total revenue from paid orders is ${s.revenue}`;
    if (s.averageOrder) text += `, average order ${s.averageOrder}`;
    text += ".";
    if (s.revenueLast30Days)
      text += ` In the last 30 days: ${s.revenueLast30Days} from ${plural(s.ordersLast30Days ?? 0, "order")}.`;
    return text;
  }

  if (/(visit|traffic|visitor|conversion|views|analytics)/.test(q)) {
    return "Customer visits are not tracked yet — the store currently has no visit analytics, and the privacy policy promises visitors that we don't use tracking pixels. Turning visit tracking on needs the owner's go-ahead plus a privacy/cookie policy update first, so I can't give a visit count or conversion rate today. Order and revenue numbers are in the Analytics tab.";
  }

  if (/(review|star|rating|feedback)/.test(q)) {
    if (s.reviewsTotal === null) return NO_ACCESS;
    if (s.reviewsTotal === 0)
      return "No reviews collected yet — reviews will appear per product in the Reviews tab once review collection is turned on. We never show fake reviews.";
    return `There are ${plural(s.reviewsTotal, "review")} so far, ${s.reviewsFiveStar ?? 0} of them 5-star${s.reviewsAverage ? `, average rating ${s.reviewsAverage}` : ""}. The Reviews tab breaks them down per product.`;
  }

  if (/(staff|access|department|password|hr|accounting|graphics|shipping team|support team|who can)/.test(q)) {
    if (s.staffAccess === null) return NO_ACCESS;
    return `${s.staffAccess} Each department signs in with its own password, which the owner sets in Vercel (Settings → Environment Variables → Production) and shares only with that department. See the Staff tab for the full list.`;
  }

  if (/(top|best|selling|popular|product|design)/.test(q)) {
    if (!s.topProduct)
      return "No product sales yet, so there is no top seller. Once paid orders come in, the best-selling design will show here and in Analytics / Design.";
    return `Top-selling design so far: ${s.topProduct} with ${plural(s.topProductUnits ?? 0, "unit")} sold.`;
  }

  if (/(customer|repeat|buyer)/.test(q)) {
    if (s.uniqueCustomers === null) return NO_ACCESS;
    return `There ${s.uniqueCustomers === 1 ? "is" : "are"} ${plural(s.uniqueCustomers, "unique customer")} so far, and ${s.repeatCustomers ?? 0} of them ordered more than once.`;
  }

  if (/(ship|deliver|pending|status|fulfil)/.test(q)) {
    if (s.toShip === null) return NO_ACCESS;
    return `Order status right now: ${s.toShip} to ship, ${s.shipped ?? 0} shipped, ${s.delivered ?? 0} delivered${s.lateCount ? `, and ${plural(s.lateCount, "late order")} needing attention` : ""}.`;
  }

  if (/(order|how many|total)/.test(q)) {
    if (s.totalOrders === null) return NO_ACCESS;
    let text = `There ${s.totalOrders === 1 ? "is" : "are"} ${plural(s.totalOrders, "paid order")} in total`;
    if (s.ordersLast30Days !== null)
      text += `, ${s.ordersLast30Days} of them in the last 30 days`;
    text += `. Status: ${s.toShip ?? 0} to ship, ${s.shipped ?? 0} shipped, ${s.delivered ?? 0} delivered.`;
    return text;
  }

  if (/(help|what can you|options|menu)/.test(q)) {
    return "I can answer from your store data: how many orders, revenue and average order, late orders, shipping status, top-selling design, unique and repeat customers, reviews, customer visits (not tracked yet), and staff access. Try one of the quick questions below.";
  }

  return "I can only answer from your store data, so I don't have that one. Try asking about: orders, revenue, late orders, shipping status, top-selling design, customers, reviews, visits, or staff access.";
}

export default function AdminAssistant({ summary }: { summary: AssistantSummary }) {
  const [messages, setMessages] = useState<Message[]>([
    {
      from: "assistant",
      text: `Hello! I'm the iNewton Assistant — I answer from your store data (${summary.roleLabel} access). Ask me about orders, late shipments, top products, reviews or visits.`,
    },
  ]);
  const [input, setInput] = useState("");

  const quickQuestions = [
    "How many orders?",
    "Any late orders?",
    ...(summary.revenue !== null ? ["What's the revenue?"] : []),
    "Top-selling design?",
    ...(summary.reviewsTotal !== null ? ["How are reviews?"] : []),
    "Customer visits?",
    ...(summary.staffAccess !== null ? ["Staff access status?"] : []),
  ];

  function ask(question: string) {
    const trimmed = question.trim();
    if (!trimmed) return;
    setMessages((prev) => [
      ...prev,
      { from: "you", text: trimmed },
      { from: "assistant", text: answer(trimmed, summary) },
    ]);
    setInput("");
  }

  return (
    <div
      style={{
        background: "#fff",
        border: "1px solid #e7e0d3",
        borderRadius: 8,
        padding: 16,
        maxWidth: 760,
      }}
    >
      <h3 style={{ marginTop: 0, marginBottom: 4 }}>iNewton Assistant</h3>
      <p style={{ marginTop: 0, color: "#6f6a61", fontSize: 13 }}>
        Answers from your store data, filtered for your department. No customer
        data leaves this page.
      </p>

      <div
        style={{
          display: "grid",
          gap: 10,
          maxHeight: 420,
          overflowY: "auto",
          padding: "4px 2px",
        }}
      >
        {messages.map((m, i) => (
          <div
            key={i}
            style={{
              justifySelf: m.from === "you" ? "end" : "start",
              maxWidth: "88%",
              background: m.from === "you" ? "#f3ead9" : "#f7f4ec",
              border: "1px solid #e7e0d3",
              borderRadius: 12,
              padding: "10px 12px",
              fontSize: 14,
              lineHeight: 1.45,
              whiteSpace: "pre-wrap",
              wordBreak: "break-word",
            }}
          >
            {m.text}
          </div>
        ))}
      </div>

      <div
        style={{
          display: "flex",
          gap: 8,
          flexWrap: "wrap",
          marginTop: 14,
        }}
      >
        {quickQuestions.map((q) => (
          <button
            key={q}
            type="button"
            className="chip"
            onClick={() => ask(q)}
            style={{ cursor: "pointer", border: "1px solid #e7e0d3" }}
          >
            {q}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
        style={{ display: "flex", gap: 8, marginTop: 12 }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about orders, late shipments, reviews…"
          aria-label="Ask the iNewton Assistant"
          style={{
            flex: 1,
            minWidth: 0,
            padding: "10px 12px",
            border: "1px solid #e7e0d3",
            borderRadius: 8,
            background: "#fff",
            fontSize: 14,
          }}
        />
        <button type="submit" className="btn btn-gold">
          Ask
        </button>
      </form>
    </div>
  );
}
