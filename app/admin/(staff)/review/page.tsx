import { redirect } from "next/navigation";
import { firstForReview } from "../../actions";

export const instant = false;

/** Starts the one-by-one review at the oldest letter awaiting approval. */
export default async function ReviewPage() {
  const id = await firstForReview();
  redirect(id ? `/admin/letters/${id}` : "/admin?reviewed=done");
}
