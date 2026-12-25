import type { Metadata } from "next";
import { ReviewsAdmin } from "./reviews-admin";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default function ReviewsAdminPage() {
  return <ReviewsAdmin />;
}
