import { NextResponse } from "next/server";
import Stripe from "stripe";

// NOTE: paid orders are fulfilled from the /admin store manager. This
// webhook verifies the event, logs it, and stamps new paid orders as
// "pending" in the Checkout Session metadata so the manager can pick
// them up. It writes nothing else anywhere.
export async function POST(req: Request) {
  const secret = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !webhookSecret) {
    return NextResponse.json(
      { error: "Stripe webhook is not configured on this deployment." },
      { status: 400 }
    );
  }
  const signature = req.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing Stripe signature." }, { status: 400 });
  }
  const rawBody = await req.text();
  const stripe = new Stripe(secret);
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    console.error("Stripe webhook signature verification failed:", err);
    return NextResponse.json({ error: "Invalid Stripe signature." }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    console.log("Paid order received:", {
      sessionId: session.id,
      amountTotal: session.amount_total,
      currency: session.currency,
      customerEmail: session.customer_details?.email ?? session.customer_email ?? null,
      skus: session.metadata?.skus ?? null,
    });
    // Stamp the order "pending" so /admin lists it as To ship. Never fail
    // the webhook over this — the manager defaults missing status to pending.
    if (!session.metadata?.fulfillment_status) {
      try {
        await stripe.checkout.sessions.update(session.id, {
          metadata: { fulfillment_status: "pending" },
        });
      } catch (err) {
        console.error("Could not stamp order status:", err);
      }
    }
  }

  return NextResponse.json({ received: true });
}
