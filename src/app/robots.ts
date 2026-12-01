import type { MetadataRoute } from "next";

/** Demonstração: nada deve aparecer em buscadores. */
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", disallow: "/" }] };
}
