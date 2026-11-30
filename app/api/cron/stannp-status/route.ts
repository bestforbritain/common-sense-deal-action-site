import { pollStannpStatuses } from "@/lib/posted/statusPoll";
import { getPostedStore } from "@/lib/posted/store";

export const maxDuration = 300;

/** Hourly (vercel.json): asks Stannp for the status of each sent letter, as we have no webhooks. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorised", { status: 401 });
  }
  if (!process.env.STANNP_API_KEY) return Response.json({ skipped: "STANNP_API_KEY is not set" });
  return Response.json(await pollStannpStatuses(getPostedStore()));
}
