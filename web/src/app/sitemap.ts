import type { MetadataRoute } from "next";
import { projects } from "@/content/projects";
import { site } from "@/content/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: site.url, priority: 1 },
    { url: `${site.url}/photos`, priority: 0.8 },
    { url: `${site.url}/privacy`, priority: 0.2 },
    ...projects.map((project) => ({ url: `${site.url}/projects/${project.slug}`, priority: 0.7 })),
  ];
}
