/**
 * Global site configuration. Update links here, never hard-code them in components.
 */
export const site = {
  name: "EVOLVE",
  fullName: "EVOLVE · AISU HUE Community",
  /** full site URL; the deploy workflow sets it from GitHub Pages (see next.config.ts) */
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://evolve-hue.me",
  /** "" at the domain root, "/Evolve" when served as a GitHub project site */
  basePath: process.env.NEXT_PUBLIC_BASE_PATH ?? "",
  university: "Horus University Egypt",
  members: "150+",
  committees: 8,
  links: {
    joinForm: "https://forms.gle/Sh9GVM1qyrJsX6cZ8",
    github: "https://github.com/technicalheadevolve-spec",
    repo: "https://github.com/technicalheadevolve-spec/Evolve",
    instagram: "https://www.instagram.com/evolve_hue",
    whatsapp: "https://chat.whatsapp.com/BqktAXW5zgv1pUH0UgRROd",
    facebook: "https://www.facebook.com/profile.php?id=61590078096233",
  },
  contact: {
    email: "evolvehue@gmail.com",
    phone: "+20 12 02710928",
    phoneHref: "tel:+201202710928",
    location: "Horus University Egypt, New Damietta",
  },
} as const;

export const navItems = [
  { href: "/about", key: "about" },
  { href: "/tracks", key: "tracks" },
  { href: "/events", key: "events" },
  { href: "/projects", key: "projects" },
  { href: "/blog", key: "blog" },
  { href: "/team", key: "team" },
  { href: "/contact", key: "contact" },
] as const;

export type NavKey = (typeof navItems)[number]["key"];
