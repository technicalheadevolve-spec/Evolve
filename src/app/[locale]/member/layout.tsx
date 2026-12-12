import { AuthProvider } from "@/components/account/AuthProvider";

export default function MemberLayout({ children }: { children: React.ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}
