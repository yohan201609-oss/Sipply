import { DashboardChrome } from "@/components/dashboard-chrome";

export default function AppShellLayout({ children }: { children: React.ReactNode }) {
  return <DashboardChrome>{children}</DashboardChrome>;
}
