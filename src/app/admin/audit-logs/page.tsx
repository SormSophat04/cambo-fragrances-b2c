'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useAdminAuditLogs } from '@/hooks/use-scentora-queries';
import { formatDateTime } from '@/lib/format';
import { useAppStore } from '@/stores/use-app-store';

export default function AdminAuditLogsPage() {
  const t = useTranslations();
  const locale = useAppStore((s) => s.locale);
  const { data: logs = [], isLoading } = useAdminAuditLogs();

  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');

  const uniqueActions = Array.from(new Set(logs.map((l) => l.action)));
  const filtered = logs.filter((l) => {
    const matchAction = actionFilter === 'ALL' || l.action === actionFilter;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      l.summary.toLowerCase().includes(q) ||
      l.actorName.toLowerCase().includes(q) ||
      (l.details?.toLowerCase().includes(q) ?? false);
    return matchAction && matchSearch;
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-[0.2em] text-[#9A7A3F] uppercase">
          GOVERNANCE TRACEABILITY
        </p>
        <h1 className="mt-1 font-display text-3xl font-medium">{t('admin.auditLogs')}</h1>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search audit summary or details..."
            className="bg-card pl-9"
          />
        </div>
        <Select value={actionFilter} onValueChange={(v) => setActionFilter(v ?? 'ALL')}>
          <SelectTrigger className="w-56 bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Governance Actions</SelectItem>
            {uniqueActions.map((act) => (
              <SelectItem key={act} value={act}>
                {act}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Timestamp</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Summary &amp; Details</TableHead>
                <TableHead>Target</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                    {t('common.loading')}
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                      {formatDateTime(log.createdAt, locale)}
                    </TableCell>
                    <TableCell>
                      <p className="text-sm font-medium">{log.actorName}</p>
                      <p className="text-[10px] uppercase tracking-wider text-[#9A7A3F]">
                        {log.actorRole}
                      </p>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-mono text-[10px]">
                        {log.action}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <p className="text-sm font-medium">{log.summary}</p>
                      {log.details && (
                        <p className="mt-0.5 text-xs text-muted-foreground">{log.details}</p>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {log.targetType}: {log.targetId}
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
