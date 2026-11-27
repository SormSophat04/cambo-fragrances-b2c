'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Info, Search } from 'lucide-react';
import { toast } from 'sonner';
import { PriceDisplay } from '@/components/shared/price-display';
import { StatusBadge } from '@/components/shared/status-badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  useAdminCustomers,
  useToggleCustomerActiveMutation,
} from '@/hooks/use-scentora-queries';
import { formatDate } from '@/lib/format';
import { useAppStore } from '@/stores/use-app-store';

export default function AdminCustomersPage() {
  const t = useTranslations();
  const locale = useAppStore((s) => s.locale);
  const { data: rows = [], isLoading } = useAdminCustomers();
  const toggleActive = useToggleCustomerActiveMutation();

  const [search, setSearch] = useState('');

  const filtered = rows.filter((r) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      r.user.fullName.toLowerCase().includes(q) ||
      r.user.email.toLowerCase().includes(q) ||
      r.user.phone.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-[0.2em] text-[#9A7A3F] uppercase">
          CLIENT DIRECTORY
        </p>
        <h1 className="mt-1 font-display text-3xl font-medium">{t('admin.customers')}</h1>
      </div>

      <Alert className="border-border bg-card">
        <Info className="size-4 text-[#9A7A3F]" />
        <AlertDescription className="text-xs text-muted-foreground">
          Customer accounts can apply to become sellers via the verified approval workflow, but
          cannot be promoted to Admin here. Admin accounts are provisioned separately.
        </AlertDescription>
      </Alert>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search client name, email, phone..."
          className="bg-card pl-9"
        />
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Client</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead>Orders / Spend</TableHead>
                <TableHead>Seller Workflow</TableHead>
                <TableHead className="text-right">Account Active</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                    {t('common.loading')}
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map(({ user, orderCount, totalSpentUsd, vendorStatus, shopName }) => (
                  <TableRow key={user.id}>
                    <TableCell>
                      <p className="font-medium">{user.fullName}</p>
                      <p className="text-xs text-muted-foreground">{user.email}</p>
                    </TableCell>
                    <TableCell className="text-xs">{user.phone}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDate(user.createdAt, locale)}
                    </TableCell>
                    <TableCell>
                      <PriceDisplay amountUsd={totalSpentUsd} className="font-semibold" />
                      <p className="text-xs text-muted-foreground">{orderCount} orders</p>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge
                          status={vendorStatus === 'SUSPENDED' ? 'SUSPENDED' : user.sellerStatus}
                        />
                        {shopName && (
                          <span className="text-xs text-muted-foreground">{shopName}</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Switch
                        checked={user.isActive}
                        onCheckedChange={(checked) =>
                          toggleActive.mutate(
                            { customerId: user.id, isActive: Boolean(checked) },
                            {
                              onSuccess: () =>
                                toast.success(
                                  `${user.fullName} ${checked ? 'activated' : 'disabled'}.`
                                ),
                            }
                          )
                        }
                      />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
