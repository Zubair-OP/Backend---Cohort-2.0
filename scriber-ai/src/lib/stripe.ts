import Stripe from "stripe";

const getStripeSecretKey = () => {
  const secret = process.env.STRIPE_SECRET_KEY;

  if (!secret) {
    throw new Error("STRIPE_SECRET_KEY is not configured");
  }

  return secret;
};

let client: Stripe | null = null;

/**
 * Created on first use, so importing this module never throws when the key is missing
 * (for example during `next build`, or on pages that never touch billing).
 */
export const getStripe = (): Stripe => {
  if (!client) {
    client = new Stripe(getStripeSecretKey(), {
      apiVersion: "2025-07-30.basil" as Stripe.StripeConfig["apiVersion"],
    });
  }

  return client;
};

export const stripe = new Proxy({} as Stripe, {
  get(_target, property) {
    return Reflect.get(getStripe(), property);
  },
});
