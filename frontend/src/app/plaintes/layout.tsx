import { AppShell } from '@/components/layout/app-shell';

export default function PlaintesLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
