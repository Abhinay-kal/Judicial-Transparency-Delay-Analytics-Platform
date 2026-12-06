import type { MetadataRoute } from "next";

const SITE_URL = "https://pendency.in";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    "/",
    "/hub",
    "/analytics",
    "/heatmap",
    "/delay-detection",
    "/search",
    "/open-data",
    "/corrections",
  ];

  return routes.map((route) => ({
    url: `${SITE_URL}${route}`,
    changeFrequency: route === "/hub" || route === "/search" ? "daily" : "weekly",
    priority: route === "/" || route === "/hub" ? 1.0 : 0.7,
  }));
}
