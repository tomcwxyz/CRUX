import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/","/records","/author","/discover","/live","/declare","/read"] }, sitemap: "https://crux.good-ship.co.uk/sitemap.xml" };
}
