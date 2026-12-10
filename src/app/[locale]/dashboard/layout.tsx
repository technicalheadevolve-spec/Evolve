import { AuthProvider } from "@/components/account/AuthProvider";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}
