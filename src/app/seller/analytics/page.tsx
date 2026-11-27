'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { DollarSign, ShoppingBag, TrendingUp, Wallet } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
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
import { useCategories, useSellerAnalytics } from '@/hooks/use-scentora-queries';
import type { AnalyticsTimeframe } from '@/services/seller.service';

const PIE_COLORS = ['#171615', '#C2A061', '#8C7352'];

export default function SellerAnalyticsPage() {
  const t = useTranslations();
  const [timeframe, setTimeframe] = useState<AnalyticsTimeframe>('90d');
  const [categoryId, setCategoryId] = useState('ALL');

  const { data: categories = [] } = useCategories();
  const { data, isLoading } = useSellerAnalytics(timeframe, categoryId);

  if (isLoading || !data) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-[#9A7A3F] uppercase">
            PERFORMANCE INTELLIGENCE
          </p>
          <h1 className="mt-1 font-display text-3xl font-medium">{t('seller.analytics')}</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select value={categoryId} onValueChange={(v) => setCategoryId(v ?? 'ALL')}>
            <SelectTrigger className="w-44 bg-card">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Olfactory Families</SelectItem>
              {categories.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="flex gap-1 rounded-lg border border-border bg-card p-1 text-xs">
            {(
              [
                { id: '7d', label: t('seller.timeframe7d') },
                { id: '30d', label: t('seller.timeframe30d') },
                { id: '90d', label: t('seller.timeframe90d') },
                { id: 'all', label: t('seller.timeframeAll') },
              ] as const
            ).map((tf) => (
              <button
                key={tf.id}
                type="button"
                onClick={() => setTimeframe(tf.id)}
                className={`rounded px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                  timeframe === tf.id
                    ? 'bg-[#171615] text-[#FAF7F2]'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {tf.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label={t('seller.kpiRevenue')}
          value={<PriceDisplay amountUsd={data.summary.totalGrossUsd} />}
          icon={DollarSign}
          highlight
        />
        <KpiCard
          label={t('seller.kpiNetEarnings')}
          value={<PriceDisplay amountUsd={data.summary.totalNetUsd} />}
          subtext={`Commission: $${data.summary.totalCommissionUsd.toFixed(2)}`}
          icon={Wallet}
        />
        <KpiCard
          label={t('seller.kpiOrders')}
          value={data.summary.orderCount}
          icon={ShoppingBag}
        />
        <KpiCard
          label="Avg Order Value"
          value={<PriceDisplay amountUsd={data.summary.avgOrderValueUsd} />}
          icon={TrendingUp}
        />
      </div>

      {/* Revenue Over Time */}
      <Card>
        <CardHeader>
          <CardTitle className="font-display text-2xl font-medium">
            Gross Revenue vs. Net Boutique Earnings (USD)
          </CardTitle>
        </CardHeader>
        <CardContent className="h-80">
          {data.revenueSeries.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={240}>
              <AreaChart data={data.revenueSeries}>
                <defs>
                  <linearGradient id="sellerGross" x1="0" y1="0" x2="0" y2="1">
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
                  name="Gross Revenue ($)"
                  stroke="#171615"
                  strokeWidth={2}
                  fill="url(#sellerGross)"
                />
                <Area
                  type="monotone"
                  dataKey="netUsd"
                  name="Net Earnings ($)"
                  stroke="#C2A061"
                  strokeWidth={2}
                  fillOpacity={0}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              No sales recorded for the selected filters.
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Top Perfumes Bar Chart */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="font-display text-2xl font-medium">
              Top Fragrances by Revenue
            </CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            {data.topProducts.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={240}>
                <BarChart data={data.topProducts} layout="vertical" margin={{ left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E6DFD3" />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#6C665E' }} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={140}
                    tick={{ fontSize: 11, fill: '#171615' }}
                  />
                  <Tooltip />
                  <Bar dataKey="revenueUsd" name="Revenue ($)" fill="#171615" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                No product revenue in this range.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Bottle Volume Distribution */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="font-display text-2xl font-medium">
              Volume Mix (30ml / 50ml / 100ml)
            </CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={240}>
              <PieChart>
                <Pie
                  data={data.sizeDistribution}
                  dataKey="revenueUsd"
                  nameKey="size"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={88}
                  paddingAngle={4}
                  label={({ name }) => String(name)}
                >
                  {data.sizeDistribution.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
