/**
 * Global site configuration. Update links here, never hard-code them in components.
 */
export const site = {
  name: "EVOLVE",
  fullName: "EVOLVE · AISU HUE Community",
  url: "https://evolve-hue.me",
  university: "Horus University Egypt",
  members: "150+",
  committees: 8,
  links: {
    joinForm: "https://forms.gle/Sh9GVM1qyrJsX6cZ8",
    github: "https://github.com/A-I-S-U",
    instagram: "https://www.instagram.com/evolve_hue",
    whatsapp: "https://chat.whatsapp.com/BqktAXW5zgv1pUH0UgRROd",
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
