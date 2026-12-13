import { routing } from "@/i18n/routing";
import { site } from "@/lib/site";

// Static export has no middleware, so "/" is a tiny HTML page that forwards visitors to the
// default locale (English); the language switch in the header goes to Arabic. Works without JS too.
const fallback = `${site.basePath}/${routing.defaultLocale}/`;
const script = `location.replace("${fallback}")`;

export default function RootPage() {
  return (
    <html lang="en">
      <head>
        <title>EVOLVE · AISU HUE Community</title>
        <script dangerouslySetInnerHTML={{ __html: script }} />
        <meta httpEquiv="refresh" content={`0;url=${fallback}`} />
        <link rel="canonical" href={fallback} />
      </head>
      <body>
        <a href={fallback}>EVOLVE</a>
      </body>
    </html>
  );
}
