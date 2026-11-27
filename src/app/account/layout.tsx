import { AccountShell } from '@/components/account/account-shell';

export const instant = false;

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return <AccountShell>{children}</AccountShell>;
}
