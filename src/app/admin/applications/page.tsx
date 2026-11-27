'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Check, Eye, X } from 'lucide-react';
import { toast } from 'sonner';
import { StatusBadge } from '@/components/shared/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import {
  useAdminApplications,
  useApproveApplicationMutation,
  useRejectApplicationMutation,
} from '@/hooks/use-scentora-queries';
import { formatDateTime } from '@/lib/format';
import { useAppStore } from '@/stores/use-app-store';
import type { SellerApplication } from '@/types/domain';

export default function AdminSellerApplicationsPage() {
  const t = useTranslations();
  const locale = useAppStore((s) => s.locale);
  const { data: apps = [], isLoading } = useAdminApplications();
  const approveMutation = useApproveApplicationMutation();
  const rejectMutation = useRejectApplicationMutation();

  const [filter, setFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
  const [inspectApp, setInspectApp] = useState<SellerApplication | null>(null);
  const [rejectTarget, setRejectTarget] = useState<SellerApplication | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const filtered = apps.filter((a) => filter === 'ALL' || a.status === filter);

  const handleApprove = (app: SellerApplication) => {
    approveMutation.mutate(app.id, {
      onSuccess: () => {
        toast.success(`Approved ${app.shopName} — Seller Studio access unlocked for ${app.applicantName}.`);
        setInspectApp(null);
      },
      onError: (err) => toast.error(err instanceof Error ? err.message : 'Approval failed'),
    });
  };

  const handleReject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    if (rejectionReason.trim().length < 10) {
      toast.error('Please enter a detailed rejection reason (at least 10 characters).');
      return;
    }
    rejectMutation.mutate(
      { applicationId: rejectTarget.id, reason: rejectionReason },
      {
        onSuccess: () => {
          toast.success(`Application for ${rejectTarget.shopName} rejected with feedback.`);
          setRejectTarget(null);
          setInspectApp(null);
          setRejectionReason('');
        },
        onError: () => toast.error('Unable to reject application.'),
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-[#9A7A3F] uppercase">
            VENDOR VERIFICATION GATEWAY
          </p>
          <h1 className="mt-1 font-display text-3xl font-medium">{t('admin.applications')}</h1>
        </div>

        <div className="flex gap-1 rounded-lg border border-border bg-card p-1 text-xs">
          {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilter(st)}
              className={`rounded-md px-3 py-1.5 font-medium transition-colors cursor-pointer ${
                filter === st
                  ? 'bg-[#171615] text-[#FAF7F2]'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {st} ({st === 'ALL' ? apps.length : apps.filter((a) => a.status === st).length})
            </button>
          ))}
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Boutique Name</TableHead>
                <TableHead>Applicant</TableHead>
                <TableHead>Location &amp; Reg</TableHead>
                <TableHead>Submitted</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">{t('common.actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                    {t('common.loading')}
                  </TableCell>
                </TableRow>
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                    {t('common.noResults')}
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((app) => (
                  <TableRow key={app.id}>
                    <TableCell>
                      <p className="font-medium">{app.shopName}</p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {app.tiktokUsername && (
                          <Badge variant="secondary" className="font-mono text-[10px]">
                            TikTok: {app.tiktokUsername}
                          </Badge>
                        )}
                        {app.facebookUsername && (
                          <Badge variant="secondary" className="font-mono text-[10px]">
                            FB: {app.facebookUsername}
                          </Badge>
                        )}
                        {app.telegramUsername && (
                          <Badge variant="secondary" className="font-mono text-[10px]">
                            TG: {app.telegramUsername}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <p className="text-sm">{app.applicantName}</p>
                      <p className="text-xs text-muted-foreground">{app.applicantEmail}</p>
                    </TableCell>
                    <TableCell>
                      <p className="text-xs">{app.province}</p>
                      <p className="font-mono text-[11px] text-muted-foreground">
                        {app.businessRegistrationNo || 'No reg # provided'}
                      </p>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDateTime(app.submittedAt, locale)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={app.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setInspectApp(app)}
                        >
                          <Eye className="size-4" />
                          {t('common.view')}
                        </Button>
                        {app.status === 'PENDING' && (
                          <>
                            <Button
                              size="sm"
                              className="bg-emerald-700 text-white hover:bg-emerald-800"
                              disabled={approveMutation.isPending}
                              onClick={() => handleApprove(app)}
                            >
                              <Check className="size-3.5" />
                              {t('admin.approve')}
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => {
                                setRejectTarget(app);
                                setRejectionReason('');
                              }}
                            >
                              <X className="size-3.5" />
                              {t('admin.reject')}
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Application Detail Dialog */}
      <Dialog open={Boolean(inspectApp)} onOpenChange={(o) => !o && setInspectApp(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">{inspectApp?.shopName}</DialogTitle>
            <DialogDescription>
              Applicant: {inspectApp?.applicantName} ({inspectApp?.applicantEmail})
            </DialogDescription>
          </DialogHeader>
          {inspectApp && (
            <div className="space-y-4 text-sm">
              <StatusBadge status={inspectApp.status} />
              <div className="grid grid-cols-2 gap-3 rounded-lg bg-[#FAF7F2] p-4 text-xs">
                <div>
                  <span className="text-muted-foreground">Province</span>
                  <p className="font-medium">{inspectApp.province}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Phone</span>
                  <p className="font-medium">{inspectApp.phone}</p>
                </div>
                <div className="col-span-2">
                  <span className="text-muted-foreground">Address</span>
                  <p className="font-medium">{inspectApp.address}</p>
                </div>
                <div className="col-span-2">
                  <span className="text-muted-foreground">Business Registration / Patent</span>
                  <p className="font-mono font-medium">
                    {inspectApp.businessRegistrationNo || 'Not provided'}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">TikTok</span>
                  <p className="font-mono font-medium">{inspectApp.tiktokUsername || '—'}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Facebook</span>
                  <p className="font-mono font-medium">{inspectApp.facebookUsername || '—'}</p>
                </div>
                <div className="col-span-2">
                  <span className="text-muted-foreground">Telegram</span>
                  <p className="font-mono font-medium">{inspectApp.telegramUsername || '—'}</p>
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Boutique Narrative
                </p>
                <p className="mt-1 text-sm text-muted-foreground">{inspectApp.description}</p>
              </div>
              {inspectApp.rejectionReason && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
                  <p className="font-semibold">Recorded Rejection Reason:</p>
                  <p className="mt-1">{inspectApp.rejectionReason}</p>
                </div>
              )}
              {inspectApp.status === 'PENDING' && (
                <DialogFooter>
                  <Button
                    variant="destructive"
                    onClick={() => {
                      setRejectTarget(inspectApp);
                      setRejectionReason('');
                    }}
                  >
                    {t('admin.reject')}
                  </Button>
                  <Button
                    className="bg-emerald-700 text-white hover:bg-emerald-800"
                    onClick={() => handleApprove(inspectApp)}
                  >
                    {t('admin.approve')}
                  </Button>
                </DialogFooter>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Reject Reason Dialog */}
      <Dialog open={Boolean(rejectTarget)} onOpenChange={(o) => !o && setRejectTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">
              Reject {rejectTarget?.shopName}
            </DialogTitle>
            <DialogDescription>{t('admin.rejectionReasonPrompt')}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleReject} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="reject-reason">Rejection Feedback (Visible to Applicant)</Label>
              <Textarea
                id="reject-reason"
                rows={4}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Explain missing documentation or compliance requirements..."
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRejectTarget(null)}>
                {t('common.cancel')}
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={rejectMutation.isPending}
              >
                Confirm Rejection
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
