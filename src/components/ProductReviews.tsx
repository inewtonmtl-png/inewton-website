"use client";

import { useEffect, useState } from "react";

// Customer reviews under a canvas product (2026-12-21).
// Only owner-approved reviews are listed; the form submits to a
// pending queue. Honest empty state — never fake reviews.

type PublicReview = {
  name: string;
  stars: number;
  comment: string;
  date: string;
};

function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span
      aria-label={`${value} out of 5 stars`}
      style={{ color: "#c9a86a", fontSize: size, letterSpacing: 2 }}
    >
      {"★".repeat(value)}
      <span style={{ color: "#ddd5c4" }}>{"★".repeat(5 - value)}</span>
    </span>
  );
}

export default function ProductReviews({
  handle,
  title,
}: {
  handle: string;
  title: string;
}) {
  const [reviews, setReviews] = useState<PublicReview[] | null>(null);
  const [average, setAverage] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/reviews?handle=${encodeURIComponent(handle)}`)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        setReviews(Array.isArray(data.reviews) ? data.reviews : []);
        setAverage(typeof data.average === "number" ? data.average : null);
      })
      .catch(() => {
        if (!cancelled) setReviews([]);
      });
    return () => {
      cancelled = true;
    };
  }, [handle]);

  const submit = async () => {
    if (sending) return;
    setError(null);
    if (stars < 1) {
      setError("Please pick a star rating (1–5).");
      return;
    }
    setSending(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ handle, name, stars, comment, website }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Please try again.");
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      setSending(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "12px 14px",
    borderRadius: 10,
    border: "1px solid var(--line, #e7e0d3)",
    background: "#fff",
    fontSize: 16,
    boxSizing: "border-box",
  };

  return (
    <section
      aria-label={`Customer reviews for ${title}`}
      style={{
        gridColumn: "1 / -1",
        marginTop: 36,
        borderTop: "1px solid var(--line, #e7e0d3)",
        paddingTop: 24,
      }}
    >
      <h2 style={{ fontSize: 24, margin: "0 0 6px" }}>Customer reviews</h2>
      {reviews === null ? (
        <p style={{ color: "#6f6a61", fontSize: 14 }}>Loading reviews…</p>
      ) : reviews.length === 0 ? (
        <p style={{ color: "#6f6a61", fontSize: 15 }}>
          No reviews yet — be the first to review this artwork.
        </p>
      ) : (
        <>
          <p style={{ margin: "0 0 16px", fontSize: 15 }}>
            <Stars value={Math.round(average ?? 0)} size={18} />{" "}
            <b>{average?.toFixed(1)} / 5</b> · {reviews.length}{" "}
            {reviews.length === 1 ? "review" : "reviews"}
          </p>
          <div style={{ display: "grid", gap: 14, maxWidth: 720 }}>
            {reviews.map((r, i) => (
              <article
                key={`${r.date}-${i}`}
                style={{
                  background: "#fff",
                  border: "1px solid var(--line, #e7e0d3)",
                  borderRadius: 12,
                  padding: "14px 16px",
                }}
              >
                <Stars value={r.stars} />
                <p style={{ margin: "8px 0", fontSize: 15, lineHeight: 1.55 }}>
                  {r.comment}
                </p>
                <p style={{ margin: 0, fontSize: 13, color: "#6f6a61" }}>
                  {r.name} ·{" "}
                  {new Date(`${r.date}T00:00:00`).toLocaleDateString("en-CA", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </p>
              </article>
            ))}
          </div>
        </>
      )}

      <div
        style={{
          marginTop: 28,
          maxWidth: 720,
          background: "#fffdf4",
          border: "1px solid var(--line, #e7e0d3)",
          borderRadius: 12,
          padding: "18px 16px",
        }}
      >
        <h3 style={{ margin: "0 0 4px", fontSize: 18 }}>Leave a review</h3>
        {done ? (
          <p style={{ margin: "8px 0 0", fontSize: 15 }}>
            Thanks! Your review will appear after approval. ⭐
          </p>
        ) : (
          <>
            <p style={{ margin: "0 0 14px", fontSize: 13, color: "#6f6a61" }}>
              Your display name, star rating and comment are published after
              approval. No email needed. No links, please.
            </p>
            <div style={{ display: "grid", gap: 12 }}>
              <div
                role="radiogroup"
                aria-label="Your star rating"
                style={{ display: "flex", gap: 4 }}
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={stars === n}
                    aria-label={`${n} star${n > 1 ? "s" : ""}`}
                    onClick={() => setStars(n)}
                    style={{
                      width: 52,
                      height: 52,
                      fontSize: 30,
                      lineHeight: 1,
                      borderRadius: 12,
                      cursor: "pointer",
                      border:
                        stars >= n
                          ? "2px solid #c9a86a"
                          : "1px solid var(--line, #e7e0d3)",
                      background: stars >= n ? "#fff7e0" : "#fff",
                      color: stars >= n ? "#c9a86a" : "#ddd5c4",
                    }}
                  >
                    ★
                  </button>
                ))}
              </div>
              <input
                style={inputStyle}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name (shown with your review)"
                maxLength={40}
                autoComplete="name"
              />
              <textarea
                style={{ ...inputStyle, minHeight: 96, resize: "vertical" }}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="How does it look on your wall?"
                maxLength={1000}
              />
              {/* Honeypot: hidden from people, bots fill it. */}
              <input
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                style={{
                  position: "absolute",
                  left: -9999,
                  width: 1,
                  height: 1,
                  opacity: 0,
                }}
              />
              {error && (
                <p style={{ margin: 0, color: "#a33", fontSize: 14 }}>{error}</p>
              )}
              <button
                type="button"
                className="btn btn-gold"
                onClick={submit}
                disabled={sending}
                style={{ justifySelf: "start", minHeight: 48 }}
              >
                {sending ? "Sending…" : "Submit review"}
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
