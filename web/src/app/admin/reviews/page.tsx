import type { Metadata } from "next";
import { ReviewsAdmin } from "./reviews-admin";

export const metadata: Metadata = {
  title: "Review moderation",
  robots: { index: false, follow: false },
};

export default function ReviewsAdminPage() {
  return <ReviewsAdmin />;
}
