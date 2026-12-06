import Link from "next/link";
import "@/styles/globals.css";

// Shown for URLs outside any locale (404.html on GitHub Pages).
export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-neutral p-8 text-center font-sans">
        <div>
          <p className="font-display text-7xl font-extrabold text-secondary">404</p>
          <h1 className="mt-4 text-2xl font-bold text-primary">
            Page not found · الصفحة غير موجودة
          </h1>
          <Link
            href="/en/"
            className="mt-6 inline-block rounded-full bg-primary px-6 py-3 font-semibold text-white"
          >
            Back to home
          </Link>
        </div>
      </body>
    </html>
  );
}
