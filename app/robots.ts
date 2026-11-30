import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/constants";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // The API and MCP server answer here too; they're not pages.
      disallow: ["/api/", "/mcp"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
