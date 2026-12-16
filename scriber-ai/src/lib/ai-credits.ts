import { NextResponse } from "next/server";
import connectToDB from "@/lib/mongodb";
import { getCurrentUser } from "@/lib/getCurrentUser";
import UserModel from "@/models/user.model";
import { ApiResponse } from "@/types/api.types";

export type Plan = "free" | "pro" | "premium";

/**
 * AI requests each plan may make in one calendar month (UTC).
 * Every AI route (rewrite, ATS score, summary, skills, ...) uses one credit.
 * Change the numbers here: the pricing page and the API both read them.
 */
export const AI_CREDITS: Record<Plan, number> = {
  free: 5,
  pro: 100,
  premium: Infinity,
};

export const creditsLabel = (plan: Plan) =>
  AI_CREDITS[plan] === Infinity ? "Unlimited AI requests" : `${AI_CREDITS[plan]} AI requests a month`;

/** "2026-12": credits start again on the first of every month */
const currentPeriod = () => new Date().toISOString().slice(0, 7);

const planOf = (plan?: string, status?: string): Plan =>
  (plan === "pro" || plan === "premium") && status === "active" ? plan : "free";

export type AiUsage = { plan: Plan; used: number; limit: number | null; period: string };

/** How many credits a user has used this month, without spending one. */
export async function getAiUsage(userId: string): Promise<AiUsage | null> {
  await connectToDB();
  const user = await UserModel.findById(userId).select("plan subscriptionStatus aiCreditsUsed aiCreditsPeriod").lean();
  if (!user) return null;
  const plan = planOf(user.plan, user.subscriptionStatus);
  const period = currentPeriod();
  const limit = AI_CREDITS[plan];
  return {
    plan,
    used: user.aiCreditsPeriod === period ? user.aiCreditsUsed ?? 0 : 0,
    limit: limit === Infinity ? null : limit,
    period,
  };
}

export type AiCredit =
  | { ok: true; refund: () => Promise<void> }
  | { ok: false; response: NextResponse<ApiResponse>; refund: () => Promise<void> };

const noop = async () => {};

/**
 * Spends one AI credit for the signed-in user, atomically, so two requests at
 * once can't both take the last credit. Call it right before the Gemini call;
 * call refund() if that call fails, so a failed request costs nothing.
 */
export async function reserveAiCredit(): Promise<AiCredit> {
  let userId: string;
  try {
    userId = await getCurrentUser();
  } catch {
    return {
      ok: false,
      refund: noop,
      response: NextResponse.json<ApiResponse>(
        { success: false, message: "Log in to use the AI features" },
        { status: 401 }
      ),
    };
  }

  await connectToDB();
  const period = currentPeriod();

  // A new month: start the count again.
  await UserModel.updateOne(
    { _id: userId, aiCreditsPeriod: { $ne: period } },
    { $set: { aiCreditsPeriod: period, aiCreditsUsed: 0 } }
  );

  const user = await UserModel.findById(userId).select("plan subscriptionStatus").lean();
  if (!user) {
    return {
      ok: false,
      refund: noop,
      response: NextResponse.json<ApiResponse>({ success: false, message: "User not found" }, { status: 404 }),
    };
  }

  const plan = planOf(user.plan, user.subscriptionStatus);
  const limit = AI_CREDITS[plan];
  const filter = limit === Infinity
    ? { _id: userId, aiCreditsPeriod: period }
    : { _id: userId, aiCreditsPeriod: period, aiCreditsUsed: { $lt: limit } };

  const updated = await UserModel.findOneAndUpdate(filter, { $inc: { aiCreditsUsed: 1 } }, { new: true })
    .select("aiCreditsUsed")
    .lean();

  if (!updated) {
    const next = plan === "free" ? "Upgrade to Pro for 100 a month, or Premium for unlimited." : "Upgrade to Premium for unlimited AI.";
    return {
      ok: false,
      refund: noop,
      response: NextResponse.json<ApiResponse>(
        {
          success: false,
          message: `You've used all ${limit} AI requests on your ${plan === "free" ? "Free" : "Pro"} plan this month. ${next}`,
          data: { code: "AI_LIMIT", plan, used: limit, limit },
        },
        { status: 402 }
      ),
    };
  }

  return {
    ok: true,
    refund: async () => {
      await UserModel.updateOne(
        { _id: userId, aiCreditsPeriod: period, aiCreditsUsed: { $gt: 0 } },
        { $inc: { aiCreditsUsed: -1 } }
      ).catch(() => {});
    },
  };
}
