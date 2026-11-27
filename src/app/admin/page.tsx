'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import {
  ArrowRight,
  CheckSquare,
  DollarSign,
  PackageCheck,
  Percent,
  Store,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { KpiCard } from '@/components/dashboard/kpi-card';
import { DashboardSkeleton } from '@/components/shared/loading-skeletons';
import { PriceDisplay } from '@/components/shared/price-display';
import { StatusBadge } from '@/components/shared/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useAdminAnalytics, useAdminOverview } from '@/hooks/use-scentora-queries';
import { formatDateTime } from '@/lib/format';
import type { AnalyticsTimeframe } from '@/services/seller.service';
import { useAppStore } from '@/stores/use-app-store';

export default function AdminOverviewPage() {
  const t = useTranslations();
  const locale = useAppStore((s) => s.locale);
  const [timeframe, setTimeframe] = useState<AnalyticsTimeframe>('90d');

  const { data: overview, isLoading } = useAdminOverview();
  const { data: analytics } = useAdminAnalytics(timeframe, 'ALL', 'ALL');

  if (isLoading || !overview) {
    return <DashboardSkeleton />;
  }

  const { metrics, recentOrders, recentAuditLogs } = overview;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-[#9A7A3F] uppercase">
            MARKETPLACE GOVERNANCE
          </p>
          <h1 className="mt-1 font-display text-3xl font-medium sm:text-4xl">
            {t('admin.overview')}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {metrics.pendingApplications > 0 && (
            <Button
              className="bg-[#C2A061] text-[#171615] hover:bg-[#D2B275]"
              render={<Link href="/admin/applications" />}
            >
              Review {metrics.pendingApplications} Seller Application(s)
              <ArrowRight className="size-4" />
            </Button>
          )}
          {metrics.pendingProducts > 0 && (
            <Button variant="outline" render={<Link href="/admin/products" />}>
              Moderate {metrics.pendingProducts} Product(s)
            </Button>
          )}
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <KpiCard
          label={t('admin.kpiGmv')}
          value={<PriceDisplay amountUsd={metrics.gmvUsd} />}
          subtext={`${metrics.totalOrders} total marketplace orders`}
          icon={DollarSign}
          highlight
        />
        <KpiCard
          label={t('admin.kpiCommission')}
          value={<PriceDisplay amountUsd={metrics.commissionUsd} />}
          subtext="Marketplace fees accrued"
          icon={Percent}
        />
        <KpiCard
          label={t('admin.kpiActiveVendors')}
          value={metrics.activeVendors}
          subtext={`${metrics.suspendedVendors} suspended boutique(s)`}
          icon={Store}
        />
        <KpiCard
          label={t('admin.kpiPendingApps')}
          value={metrics.pendingApplications}
          subtext="Awaiting Admin verification"
          icon={CheckSquare}
        />
        <KpiCard
          label={t('admin.kpiPendingProducts')}
          value={metrics.pendingProducts}
          subtext={`${metrics.flaggedReviews} flagged review(s)`}
          icon={PackageCheck}
        />
        <KpiCard
          label={t('admin.kpiCustomers')}
          value={metrics.totalCustomers}
          subtext="Registered Cambodia accounts"
          icon={Users}
        />
      </div>

      {/* GMV Chart + Audit Activity */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Card className="xl:col-span-8">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
            <CardTitle className="font-display text-2xl font-medium">
              Marketplace GMV &amp; Commission (USD)
            </CardTitle>
            <div className="flex gap-1 rounded-lg border border-border bg-background p-0.5 text-xs">
              {(['7d', '30d', '90d', 'all'] as const).map((tf) => (
                <button
                  key={tf}
                  type="button"
                  onClick={() => setTimeframe(tf)}
                  className={`rounded px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                    timeframe === tf
                      ? 'bg-[#171615] text-[#FAF7F2]'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {tf.toUpperCase()}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="h-72">
            {analytics && analytics.timeline.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={240}>
                <AreaChart data={analytics.timeline}>
                  <defs>
                    <linearGradient id="adminGmv" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#C2A061" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#C2A061" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E6DFD3" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#6C665E' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#6C665E' }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="gmvUsd"
                    name="GMV ($)"
                    stroke="#171615"
                    strokeWidth={2}
                    fill="url(#adminGmv)"
                  />
                  <Area
                    type="monotone"
                    dataKey="commissionUsd"
                    name="Commission ($)"
                    stroke="#C2A061"
                    strokeWidth={2}
                    fillOpacity={0}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                No transactions in selected timeframe.
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="xl:col-span-4">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="font-display text-2xl font-medium">Audit Trail</CardTitle>
            <Button variant="ghost" size="sm" render={<Link href="/admin/audit-logs" />}>
              All Logs
              <ArrowRight className="size-3.5" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentAuditLogs.map((log) => (
              <div key={log.id} className="rounded-lg border border-border bg-background p-3">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="outline" className="text-[10px]">
                    {log.action}
                  </Badge>
                  <span className="text-[10px] text-muted-foreground">
                    {formatDateTime(log.createdAt, locale)}
                  </span>
                </div>
                <p className="mt-1.5 text-xs font-medium text-foreground">{log.summary}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Recent Marketplace Orders */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="font-display text-2xl font-medium">
            Recent Marketplace Orders
          </CardTitle>
          <Button variant="outline" size="sm" render={<Link href="/admin/orders" />}>
            Monitor All Orders
            <ArrowRight className="size-3.5" />
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order #</TableHead>
                <TableHead>Boutique</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Commission</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentOrders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="font-mono text-xs font-semibold">
                    {order.orderNumber}
                  </TableCell>
                  <TableCell className="font-medium">{order.vendorName}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {order.customerName}
                  </TableCell>
                  <TableCell>
                    <PriceDisplay amountUsd={order.totalUsd} />
                  </TableCell>
                  <TableCell className="text-xs text-[#9A7A3F]">
                    <PriceDisplay amountUsd={order.commissionUsd} /> ({order.commissionRate}%)
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={order.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
