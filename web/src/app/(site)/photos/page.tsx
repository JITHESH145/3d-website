import type { Metadata } from "next";
import { sitePhotos } from "@/content/photos";
import { PhotoGallery } from "./photo-gallery";
import "./photos.css";

export const metadata: Metadata = {
  title: "Photos from our sites",
  description: "Kitchens, bedrooms, staircases, living rooms and prayer units designed, built and fitted by Future Nest around Thrissur.",
  alternates: { canonical: "/photos" },
};

export default function PhotosPage() {
  return (
    <main className="photos" id="content">
      <div className="wrap wrap--wide">
        <h1 className="photos__title type-display">Photos from our sites</h1>
        <PhotoGallery photos={sitePhotos} />
      </div>
    </main>
  );
}
