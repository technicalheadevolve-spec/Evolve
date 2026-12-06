import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

// Set by the deploy workflow from GitHub Pages (actions/configure-pages):
//   PAGES_BASE_PATH  "" on a custom domain, "/Evolve" on technicalheadevolve-spec.github.io/Evolve
//   PAGES_BASE_URL   the full site URL, used for canonical links, the sitemap and share previews
const basePath = process.env.PAGES_BASE_PATH ?? "";
const siteUrl = process.env.PAGES_BASE_URL || "https://evolve-hue.me";

const nextConfig: NextConfig = {
  // Static HTML export -> deployable to GitHub Pages (see .github/workflows/deploy.yml)
  output: "export",
  trailingSlash: true,
  basePath,
  env: { NEXT_PUBLIC_BASE_PATH: basePath, NEXT_PUBLIC_SITE_URL: siteUrl },
  images: { loader: "custom", loaderFile: "./src/lib/image-loader.ts" },
};

export default withNextIntl(nextConfig);
