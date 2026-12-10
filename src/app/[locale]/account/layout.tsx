import { AuthProvider } from "@/components/account/AuthProvider";

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}
