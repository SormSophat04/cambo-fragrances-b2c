'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import {
  AlertTriangle,
  ArrowRight,
  DollarSign,
  Package,
  ShoppingBag,
  Star,
  TrendingUp,
  Wallet,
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
import { useSellerAnalytics, useSellerOverview } from '@/hooks/use-scentora-queries';
import { formatDate } from '@/lib/format';
import type { AnalyticsTimeframe } from '@/services/seller.service';
import { useAppStore } from '@/stores/use-app-store';

export default function SellerOverviewPage() {
  const t = useTranslations();
  const locale = useAppStore((s) => s.locale);
  const [timeframe, setTimeframe] = useState<AnalyticsTimeframe>('90d');

  const { data: overview, isLoading } = useSellerOverview();
  const { data: analytics } = useSellerAnalytics(timeframe, 'ALL');

  if (isLoading || !overview) {
    return <DashboardSkeleton />;
  }

  const { vendor, metrics, recentOrders, lowStockItems } = overview;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-[#9A7A3F] uppercase">
            {vendor.province} · VENDOR STUDIO
          </p>
          <h1 className="mt-1 font-display text-3xl font-medium sm:text-4xl">{vendor.shopName}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" render={<Link href={`/vendors/${vendor.slug}`} />}>
            {t('home.visitBoutique')}
          </Button>
          <Button
            className="bg-[#3B241B] text-[#FAF7F2]"
            render={<Link href="/seller/products" />}
          >
            {t('seller.addProduct')}
          </Button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <KpiCard
          label={t('seller.kpiRevenue')}
          value={<PriceDisplay amountUsd={metrics.grossRevenueUsd} />}
          subtext={`${metrics.totalOrders} boutique orders`}
          icon={DollarSign}
          highlight
        />
        <KpiCard
          label={t('seller.kpiNetEarnings')}
          value={<PriceDisplay amountUsd={metrics.netEarningsUsd} />}
          subtext="After Scentora marketplace commission"
          icon={TrendingUp}
        />
        <KpiCard
          label={t('seller.kpiPendingPayout')}
          value={<PriceDisplay amountUsd={metrics.unsettledBalanceUsd} />}
          subtext="Delivered orders awaiting settlement batch"
          icon={Wallet}
        />
        <KpiCard
          label={t('seller.kpiOrders')}
          value={metrics.totalOrders}
          subtext={`${metrics.activeProducts} approved · ${metrics.pendingProducts} pending review`}
          icon={ShoppingBag}
        />
        <KpiCard
          label={t('seller.kpiLowStock')}
          value={metrics.lowStockCount}
          subtext={`Threshold ≤ ${vendor.lowStockThreshold} bottles`}
          icon={AlertTriangle}
        />
        <KpiCard
          label={t('seller.kpiRating')}
          value={`${metrics.ratingAverage.toFixed(1)} / 5.0`}
          subtext={`${metrics.ratingCount} client ratings`}
          icon={Star}
        />
      </div>

      {/* Revenue Chart + Low Stock Alerts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Card className="xl:col-span-8">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
            <CardTitle className="font-display text-2xl font-medium">
              {t('seller.analytics')}
            </CardTitle>
            <div className="flex gap-1 rounded-lg border border-border bg-background p-0.5 text-xs">
              {(['7d', '30d', '90d', 'all'] as const).map((tf) => (
                <button
                  key={tf}
                  type="button"
                  onClick={() => setTimeframe(tf)}
                  className={`rounded px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                    timeframe === tf
                      ? 'bg-[#3B241B] text-[#FAF7F2]'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {tf.toUpperCase()}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="h-72">
            {analytics && analytics.revenueSeries.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={240}>
                <AreaChart data={analytics.revenueSeries}>
                  <defs>
                    <linearGradient id="goldFill" x1="0" y1="0" x2="0" y2="1">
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
                    dataKey="grossUsd"
                    name="Gross ($)"
                    stroke="#3B241B"
                    strokeWidth={2}
                    fill="url(#goldFill)"
                  />
                  <Area
                    type="monotone"
                    dataKey="netUsd"
                    name="Net ($)"
                    stroke="#C2A061"
                    strokeWidth={2}
                    fillOpacity={0}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                No sales data in the selected period.
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="xl:col-span-4">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="font-display text-2xl font-medium">
              {t('seller.kpiLowStock')}
            </CardTitle>
            <Button variant="ghost" size="sm" render={<Link href="/seller/inventory" />}>
              {t('common.view')}
              <ArrowRight className="size-3.5" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {lowStockItems.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                All bottle sizes are well stocked.
              </p>
            ) : (
              lowStockItems.map(({ variant, product }) => (
                <div
                  key={variant.id}
                  className="flex items-center justify-between rounded-lg border border-border bg-background p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{product.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {variant.sizeMl}ml · {variant.sku}
                    </p>
                  </div>
                  <Badge variant={variant.stock === 0 ? 'destructive' : 'outline'}>
                    {variant.stock} left
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Boutique Orders */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="font-display text-2xl font-medium">Recent Orders</CardTitle>
          <Button variant="outline" size="sm" render={<Link href="/seller/orders" />}>
            Manage Orders
            <ArrowRight className="size-3.5" />
          </Button>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order #</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentOrders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="font-mono text-xs font-semibold">
                    {order.orderNumber}
                  </TableCell>
                  <TableCell>{order.customerName}</TableCell>
                  <TableCell>
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <Package className="size-3.5" />
                      {order.items.reduce((s, i) => s + i.quantity, 0)} bottle(s)
                    </span>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDate(order.createdAt, locale)}
                  </TableCell>
                  <TableCell>
                    <PriceDisplay amountUsd={order.totalUsd} />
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
