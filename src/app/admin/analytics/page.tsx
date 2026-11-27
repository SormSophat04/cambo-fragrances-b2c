'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { DollarSign, Percent, ShoppingBag, TrendingUp } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { KpiCard } from '@/components/dashboard/kpi-card';
import { DashboardSkeleton } from '@/components/shared/loading-skeletons';
import { PriceDisplay } from '@/components/shared/price-display';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  useAdminAnalytics,
  useAdminCatalogMeta,
  useAdminVendors,
} from '@/hooks/use-scentora-queries';
import type { AnalyticsTimeframe } from '@/services/seller.service';

export default function AdminAnalyticsPage() {
  const t = useTranslations();
  const [timeframe, setTimeframe] = useState<AnalyticsTimeframe>('90d');
  const [vendorId, setVendorId] = useState('ALL');
  const [categoryId, setCategoryId] = useState('ALL');

  const { data: vendorRows = [] } = useAdminVendors();
  const { data: catalogMeta } = useAdminCatalogMeta();
  const { data, isLoading } = useAdminAnalytics(timeframe, vendorId, categoryId);

  if (isLoading || !data) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-[#9A7A3F] uppercase">
            MARKETPLACE BI
          </p>
          <h1 className="mt-1 font-display text-3xl font-medium">{t('admin.analytics')}</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select value={vendorId} onValueChange={(v) => setVendorId(v ?? 'ALL')}>
            <SelectTrigger className="w-44 bg-card">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Boutiques</SelectItem>
              {vendorRows.map(({ vendor }) => (
                <SelectItem key={vendor.id} value={vendor.id}>
                  {vendor.shopName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={categoryId} onValueChange={(v) => setCategoryId(v ?? 'ALL')}>
            <SelectTrigger className="w-44 bg-card">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Olfactory Families</SelectItem>
              {(catalogMeta?.categories ?? []).map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="flex gap-1 rounded-lg border border-border bg-card p-1 text-xs">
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
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label={t('admin.kpiGmv')}
          value={<PriceDisplay amountUsd={data.summary.gmvUsd} />}
          icon={DollarSign}
          highlight
        />
        <KpiCard
          label={t('admin.kpiCommission')}
          value={<PriceDisplay amountUsd={data.summary.commissionUsd} />}
          icon={Percent}
        />
        <KpiCard label="Completed Orders" value={data.summary.orderCount} icon={ShoppingBag} />
        <KpiCard
          label="Avg Order Value"
          value={<PriceDisplay amountUsd={data.summary.avgOrderValueUsd} />}
          icon={TrendingUp}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-2xl font-medium">
            Marketplace GMV &amp; Commission Timeline (USD)
          </CardTitle>
        </CardHeader>
        <CardContent className="h-80">
          {data.timeline.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={240}>
              <AreaChart data={data.timeline}>
                <defs>
                  <linearGradient id="adminBioFill" x1="0" y1="0" x2="0" y2="1">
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
                  fill="url(#adminBioFill)"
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
              No revenue data for this selection.
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-display text-2xl font-medium">
              GMV by Fragrance Boutique
            </CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={240}>
              <BarChart data={data.byVendor}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6DFD3" />
                <XAxis dataKey="vendorName" tick={{ fontSize: 11, fill: '#171615' }} />
                <YAxis tick={{ fontSize: 11, fill: '#6C665E' }} />
                <Tooltip />
                <Bar dataKey="gmvUsd" name="GMV ($)" fill="#171615" radius={[4, 4, 0, 0]} />
                <Bar
                  dataKey="commissionUsd"
                  name="Commission ($)"
                  fill="#C2A061"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-display text-2xl font-medium">
              Revenue by Olfactory Family
            </CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={240}>
              <BarChart data={data.byCategory} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6DFD3" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#6C665E' }} />
                <YAxis
                  type="category"
                  dataKey="categoryName"
                  width={130}
                  tick={{ fontSize: 11, fill: '#171615' }}
                />
                <Tooltip />
                <Bar dataKey="revenueUsd" name="Revenue ($)" fill="#C2A061" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
