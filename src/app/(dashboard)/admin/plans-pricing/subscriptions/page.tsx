// app/admin/subscriptions/page.tsx
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Wallet, Search, Loader2, RefreshCw, AlertCircle, CheckCircle2,
  XCircle, Clock, ChevronLeft, ChevronRight, CreditCard, Copy, Check,
  RotateCcw, Download, Mail, Calendar, DollarSign, Zap, X, Info,
  PlayCircle, ShieldCheck,
} from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import api from "@/lib/api";
import { cn } from "@/lib/utils";
import { RefundModal, type RefundTargetInvoice } from "./_components/refund-modal";

// ═══════════════════════════════════════════════════════════════
// Types
// ═══════════════════════════════════════════════════════════════

type SubStatus = "pending" | "trialing" | "active" | "past_due" | "canceled" | "expired";
type TabKey = "all" | SubStatus;

interface SubscriptionUser {
  _id: string;
  name?: string;
  email?: string;
  role?: string;
}

interface SubscriptionPlan {
  _id: string;
  name: string;
  slug: string;
  price?: { amount: number; currency: string; billingCycle: string };
}

interface Subscription {
  _id: string;
  user: SubscriptionUser | string;
  plan: SubscriptionPlan | string;
  status: SubStatus;
  billingCycle: "monthly" | "yearly" | "lifetime";
  startDate: string;
  endDate?: string;
  trialEndsAt?: string;
  currentPeriodStart: string;
  currentPeriodEnd?: string;
  canceledAt?: string;
  cancelAtPeriodEnd: boolean;
  expiredAt?: string;
  expireReason?: string;
  autoRenew: boolean;
  dunningAttempts: number;
  gracePeriodOverrideUntil?: string;
  stripeSubscriptionId?: string;
  paypalSubscriptionId?: string;
  planSnapshot?: any;
  createdAt: string;
}

interface Invoice {
  _id: string;
  invoiceNumber: string;
  amount: number;
  amountPaid: number;
  currency: string;
  status: "draft" | "open" | "paid" | "failed" | "void" | "refunded";
  reason: string;
  periodStart: string;
  periodEnd: string;
  provider: string;
  paidAt?: string;
  refundedAt?: string;
  refundedAmount?: number;
  refundReason?: string;
  createdAt: string;
}

interface SubscriptionDetail {
  subscription: Subscription;
  invoices: Invoice[];
}

// ═══════════════════════════════════════════════════════════════
// Metadata
// ═══════════════════════════════════════════════════════════════

const STATUS_META: Record<SubStatus, { label: string; bg: string; text: string; dot: string }> = {
  pending: { label: "Pending", bg: "bg-slate-100", text: "text-slate-600", dot: "bg-slate-400" },
  trialing: { label: "Trialing", bg: "bg-[#E0EAFF]", text: "text-[#0177FB]", dot: "bg-[#0177FB]" },
  active: { label: "Active", bg: "bg-[#E7F6EC]", text: "text-[#036B26]", dot: "bg-[#036B26]" },
  past_due: { label: "Past due", bg: "bg-[#FFF6E5]", text: "text-[#B54708]", dot: "bg-[#B54708]" },
  canceled: { label: "Canceled", bg: "bg-[#FEF3F2]", text: "text-[#9E0A05]", dot: "bg-[#9E0A05]" },
  expired: { label: "Expired", bg: "bg-slate-200", text: "text-slate-700", dot: "bg-slate-500" },
};

const INVOICE_STATUS_META: Record<Invoice["status"], { bg: string; text: string }> = {
  draft:    { bg: "bg-slate-100",   text: "text-slate-600" },
  open:     { bg: "bg-[#FFF6E5]",   text: "text-[#B54708]" },
  paid:     { bg: "bg-[#E7F6EC]",   text: "text-[#036B26]" },
  failed:   { bg: "bg-[#FEF3F2]",   text: "text-[#9E0A05]" },
  void:     { bg: "bg-slate-200",   text: "text-slate-600" },
  refunded: { bg: "bg-[#F4F3FF]",   text: "text-[#5925DC]" },
};

const TAB_LABEL: Record<TabKey, string> = {
  all: "All", pending: "Pending", trialing: "Trialing",
  active: "Active", past_due: "Past due", canceled: "Canceled", expired: "Expired",
};

const TAB_ORDER: TabKey[] = ["all", "pending", "trialing", "active", "past_due", "canceled", "expired"];

function getUser(s: Subscription): SubscriptionUser {
  if (s.user && typeof s.user === "object") return s.user as SubscriptionUser;
  return { _id: String(s.user) };
}

function getPlan(s: Subscription): SubscriptionPlan | null {
  if (s.plan && typeof s.plan === "object") return s.plan as SubscriptionPlan;
  return null;
}

function money(n: number, currency = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency", currency, maximumFractionDigits: 2,
  }).format(n || 0);
}

// ═══════════════════════════════════════════════════════════════
// Page
// ═══════════════════════════════════════════════════════════════

export default function AdminSubscriptionsPage() {
  const [subs, setSubs] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<TabKey>("all");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const limit = 20;
  const [total, setTotal] = useState(0);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [refreshKey, setRefreshKey] = useState(0);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkAction, setBulkAction] = useState<"cancel" | "expire" | "retry" | null>(null);
  const [bulkProcessing, setBulkProcessing] = useState(false);

  const [refundInvoice, setRefundInvoice] = useState<RefundTargetInvoice | null>(null);

  useEffect(() => {
    setSelectedIds(new Set());
  }, [tab, page, debouncedSearch]);

  useEffect(() => {
    const t = setTimeout(() => { setDebouncedSearch(search); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true); else setLoading(true);
    setError(null);
    try {
      const params: any = { page, limit };
      if (tab !== "all") params.status = tab;
      if (debouncedSearch) params.search = debouncedSearch;

      const r = await api.get("/subscriptions/admin/list", {
        params, headers: { "Cache-Control": "no-store" },
      });
      setSubs(r.data.data || []);
      setTotal(r.data.total || 0);
    } catch (e: any) {
      if (!silent) setError(e?.response?.data?.message || "Failed to load subscriptions");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [tab, page, debouncedSearch, refreshKey]);

  const loadCounts = useCallback(async () => {
    const keys: TabKey[] = ["all", "pending", "trialing", "active", "past_due", "canceled", "expired"];
    const results = await Promise.allSettled(
      keys.map(async (k) => {
        const params: any = { limit: 1, page: 1 };
        if (k !== "all") params.status = k;
        const r = await api.get("/subscriptions/admin/list", { params });
        return [k, Number(r.data.total) || 0] as [string, number];
      })
    );
    const c: Record<string, number> = {};
    for (const res of results) {
      if (res.status === "fulfilled") c[res.value[0]] = res.value[1];
    }
    setCounts(c);
  }, [refreshKey]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { loadCounts(); }, [loadCounts]);

  const totalPages = Math.max(1, Math.ceil(total / limit));
  const startIdx = total === 0 ? 0 : (page - 1) * limit + 1;
  const endIdx = Math.min(page * limit, total);

  useEffect(() => {
    if (page > totalPages && total > 0) setPage(totalPages);
  }, [page, totalPages, total]);

  const refreshAll = () => { setRefreshKey((k) => k + 1); loadCounts(); };

  const changeTab = (next: TabKey) => {
    if (next === tab) return;
    setTab(next);
    setPage(1);
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    setSelectedIds((prev) => {
      if (prev.size === subs.length) return new Set();
      return new Set(subs.map((s) => s._id));
    });
  };

  const handleForceExpire = async (sub: Subscription) => {
    const u = getUser(sub);
    if (!confirm(`Force-expire subscription for ${u.email || u.name || "this user"}?\n\nThis cancels in Stripe/PayPal immediately and revokes access.`)) return;
    setProcessingId(sub._id);
    try {
      await api.post(`/subscriptions/admin/${sub._id}/force-expire`, { reason: "admin_expired" });
      toast.success("Subscription expired");
      refreshAll();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to expire");
    } finally {
      setProcessingId(null);
    }
  };

  const handleRetry = async (sub: Subscription) => {
    setProcessingId(sub._id);
    try {
      const r = await api.post(`/subscriptions/admin/${sub._id}/retry-payment`);
      if (r.data.data.success) {
        toast.success(r.data.data.message || "Payment succeeded");
      } else {
        toast.error(r.data.data.message || "Payment failed");
      }
      refreshAll();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Retry failed");
    } finally {
      setProcessingId(null);
    }
  };

  const handleExtendGrace = async (sub: Subscription, days = 3) => {
    if (!confirm(`Extend grace period by ${days} days?`)) return;
    setProcessingId(sub._id);
    try {
      await api.post(`/subscriptions/admin/${sub._id}/extend-grace`, { days });
      toast.success(`Grace extended by ${days} day${days === 1 ? "" : "s"}`);
      refreshAll();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Extend grace failed");
    } finally {
      setProcessingId(null);
    }
  };

  const handleBulk = async (action: "cancel" | "expire" | "retry") => {
    if (selectedIds.size === 0) return;
    const verb =
      action === "cancel" ? "schedule cancellation for" :
      action === "expire" ? "force-expire" :
      "retry payment for";
    if (!confirm(`${verb} ${selectedIds.size} subscription${selectedIds.size === 1 ? "" : "s"}?`)) return;

    setBulkAction(action);
    setBulkProcessing(true);
    try {
      const r = await api.post("/subscriptions/admin/bulk", {
        ids: Array.from(selectedIds),
        action,
      });
      const { succeeded, failed, total } = r.data.data;
      if (failed.length === 0) {
        toast.success(`${succeeded} of ${total} succeeded`);
      } else {
        toast.warning(`${succeeded} of ${total} succeeded`, {
          description: `${failed.length} failed — see console for details.`,
        });
        failed.slice(0, 5).forEach((f: any) => {
          console.error("[bulk]", f.id, f.error);
        });
      }
      setSelectedIds(new Set());
      refreshAll();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Bulk action failed");
    } finally {
      setBulkProcessing(false);
      setBulkAction(null);
    }
  };

  if (loading && subs.length === 0) return <SubsSkeleton />;

  if (error && subs.length === 0) {
    return (
      <div className="flex flex-col items-center py-24 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FEF3F2] to-[#FEE4E2] shadow-lg">
          <AlertCircle className="h-8 w-8 text-[#9E0A05]" />
        </div>
        <h2 className="mt-5 text-xl font-black tracking-tight text-slate-900">Couldn&apos;t load subscriptions</h2>
        <p className="mt-1 max-w-md text-sm text-slate-500">{error}</p>
        <Button className="mt-6 h-11 rounded-xl bg-[#EB5017] font-bold text-white shadow-md shadow-[#EB5017]/25 hover:bg-[#D94512]" onClick={refreshAll}>
          <RefreshCw className="mr-1.5 h-4 w-4" /> Try again
        </Button>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col gap-5 py-2 pb-24">
      {refreshing && (
        <div className="fixed right-6 top-20 z-50 flex items-center gap-2 rounded-full border border-[#FFE1C7] bg-white px-3 py-1.5 shadow-lg">
          <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#EB5017]" />
          <span className="text-xs font-bold text-[#EB5017]">Refreshing…</span>
        </div>
      )}

      {/* HERO */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#EB5017] via-[#D94512] to-[#B33A0F] p-6 shadow-lg sm:p-8">
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-yellow-400/20 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 text-white shadow-lg backdrop-blur">
              <Wallet className="h-8 w-8" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-white/70">Billing</p>
              <h1 className="mt-0.5 text-2xl font-black tracking-tight text-white sm:text-3xl">Subscriptions</h1>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-white/80">
                <span>{counts.all || 0} total</span>
                {(counts.past_due || 0) > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 font-black text-white backdrop-blur">
                    <AlertCircle className="h-3 w-3" /> {counts.past_due} past due
                  </span>
                )}
              </div>
            </div>
          </div>
          <Button onClick={refreshAll} disabled={refreshing} className="h-11 rounded-lg bg-white/15 font-bold text-white backdrop-blur hover:bg-white/25">
            <RefreshCw className={cn("mr-1.5 h-4 w-4", refreshing && "animate-spin")} /> Refresh
          </Button>
        </div>
      </div>

      {/* STATS */}
      <div>
        <p className="mb-2 text-[10px] font-black uppercase tracking-widest text-[#EB5017]">Status breakdown</p>
        <div className="grid gap-3 grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
          <StatMini icon={Clock} label="Trialing" count={counts.trialing || 0} bg="bg-[#E0EAFF]" fg="text-[#0177FB]" active={tab === "trialing"} onClick={() => changeTab("trialing")} />
          <StatMini icon={CheckCircle2} label="Active" count={counts.active || 0} bg="bg-[#E7F6EC]" fg="text-[#036B26]" active={tab === "active"} onClick={() => changeTab("active")} />
          <StatMini icon={AlertCircle} label="Past due" count={counts.past_due || 0} bg="bg-[#FFF6E5]" fg="text-[#B54708]" active={tab === "past_due"} onClick={() => changeTab("past_due")} />
          <StatMini icon={XCircle} label="Canceled" count={counts.canceled || 0} bg="bg-[#FEF3F2]" fg="text-[#9E0A05]" active={tab === "canceled"} onClick={() => changeTab("canceled")} />
          <StatMini icon={XCircle} label="Expired" count={counts.expired || 0} bg="bg-slate-200" fg="text-slate-700" active={tab === "expired"} onClick={() => changeTab("expired")} />
          <StatMini icon={Wallet} label="All" count={counts.all || 0} bg="bg-slate-100" fg="text-slate-600" active={tab === "all"} onClick={() => changeTab("all")} />
        </div>
      </div>

      {/* FILTERS */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by email or name…" className="h-10 rounded-lg pl-9" />
        </div>
        <div className="flex flex-wrap items-center gap-1 sm:ml-auto">
          {TAB_ORDER.map((k) => (
            <button
              key={k}
              onClick={() => changeTab(k)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-all",
                tab === k
                  ? "bg-gradient-to-r from-[#EB5017] to-[#B33A0F] text-white shadow-md shadow-[#EB5017]/25"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              )}
            >
              {TAB_LABEL[k]}
            </button>
          ))}
        </div>
      </div>

      {error && subs.length > 0 && (
        <div className="flex items-center gap-2 rounded-xl border border-[#FEE4E2] bg-[#FEF3F2] px-4 py-2.5 text-xs text-[#9E0A05]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span className="flex-1">{error}</span>
          <Button size="sm" variant="outline" onClick={refreshAll} className="h-7 rounded-md border-[#FEE4E2]">Retry</Button>
        </div>
      )}

      {/* LIST */}
      {subs.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white py-16 text-center shadow-sm">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FEE9DE] to-[#FFD5A8] shadow-lg">
            <Wallet className="h-8 w-8 text-[#EB5017]" />
          </div>
          <h3 className="mt-4 text-lg font-black text-slate-900">
            {debouncedSearch ? "No subscriptions match your search" : `No ${TAB_LABEL[tab].toLowerCase()} subscriptions`}
          </h3>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            {debouncedSearch ? "Try a different keyword." : "Subscriptions will appear here as users subscribe."}
          </p>
        </div>
      ) : (
        <div className={cn("space-y-3 transition-opacity", loading && "opacity-60")}>
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-2 shadow-sm">
            <input
              type="checkbox"
              checked={selectedIds.size > 0 && selectedIds.size === subs.length}
              onChange={toggleSelectAll}
              className="h-4 w-4 rounded border-slate-300 text-[#EB5017] focus:ring-[#EB5017]/20"
            />
            <span className="text-xs font-bold text-slate-600">
              {selectedIds.size > 0 ? `${selectedIds.size} selected` : "Select all"}
            </span>
          </div>

          {subs.map((s) => (
            <SubscriptionRow
              key={s._id}
              sub={s}
              selected={selectedIds.has(s._id)}
              processing={processingId === s._id}
              onToggleSelect={() => toggleSelect(s._id)}
              onViewDetail={() => setDetailId(s._id)}
              onForceExpire={() => handleForceExpire(s)}
              onRetry={() => handleRetry(s)}
              onExtendGrace={() => handleExtendGrace(s)}
            />
          ))}
        </div>
      )}

      {/* BULK ACTION BAR */}
      {selectedIds.size > 0 && (
        <div className="fixed bottom-4 left-1/2 z-40 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-2xl border border-[#EB5017]/30 bg-white px-3 py-2.5 shadow-2xl">
          <span className="rounded-lg bg-[#FEF3EE] px-2.5 py-1 text-xs font-black tabular-nums text-[#EB5017]">
            {selectedIds.size} selected
          </span>
          <div className="h-5 w-px bg-slate-200" />
          <Button
            size="sm" variant="outline" onClick={() => handleBulk("cancel")} disabled={bulkProcessing}
            className="h-8 rounded-lg text-xs"
          >
            {bulkAction === "cancel" ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : <XCircle className="mr-1 h-3.5 w-3.5" />}
            Cancel
          </Button>
          <Button
            size="sm" variant="outline" onClick={() => handleBulk("retry")} disabled={bulkProcessing}
            className="h-8 rounded-lg text-xs"
          >
            {bulkAction === "retry" ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : <PlayCircle className="mr-1 h-3.5 w-3.5" />}
            Retry
          </Button>
          <Button
            size="sm" variant="outline" onClick={() => handleBulk("expire")} disabled={bulkProcessing}
            className="h-8 rounded-lg border-[#FEE4E2] text-xs text-[#9E0A05] hover:bg-[#FEF3F2]"
          >
            {bulkAction === "expire" ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : <Zap className="mr-1 h-3.5 w-3.5" />}
            Expire
          </Button>
          <div className="h-5 w-px bg-slate-200" />
          <button
            onClick={() => setSelectedIds(new Set())}
            disabled={bulkProcessing}
            className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* PAGINATION */}
      {total > 0 && (
        <div className="sticky bottom-2 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/95 px-4 py-3 shadow-xl backdrop-blur">
          <p className="text-sm text-slate-500">
            Showing <span className="font-bold text-slate-900">{startIdx}–{endIdx}</span> of{" "}
            <span className="font-bold text-slate-900">{total}</span> subscription{total === 1 ? "" : "s"}
          </p>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" disabled={page <= 1 || totalPages === 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="rounded-lg">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="px-3 text-sm font-bold tabular-nums text-slate-700">{page} / {totalPages}</span>
            <Button variant="outline" size="sm" disabled={page >= totalPages || totalPages === 1} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="rounded-lg">
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      <SubscriptionDetailModal
        subscriptionId={detailId}
        onClose={() => setDetailId(null)}
        onChanged={refreshAll}
        onRefundInvoice={(inv, subscriptionId) => {
          setRefundInvoice({
            _id: inv._id,
            subscriptionId,
            invoiceNumber: inv.invoiceNumber,
            amount: inv.amount,
            amountPaid: inv.amountPaid,
            currency: inv.currency,
            reason: inv.reason,
            provider: inv.provider,
            status: inv.status,
            periodStart: inv.periodStart,
            periodEnd: inv.periodEnd,
          });
        }}
      />

      <RefundModal
        invoice={refundInvoice}
        open={!!refundInvoice}
        onOpenChange={(v) => { if (!v) setRefundInvoice(null); }}
        onRefunded={() => { setRefundInvoice(null); refreshAll(); }}
      />
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Subcomponents
// ═══════════════════════════════════════════════════════════════

function StatMini({ icon: Icon, label, count, bg, fg, active, onClick }: {
  icon: any; label: string; count: number; bg: string; fg: string; active: boolean; onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "group flex items-start gap-3 rounded-2xl border bg-white p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg",
        active ? "border-[#EB5017]/50 ring-2 ring-[#EB5017]/15" : "border-slate-200/80"
      )}
    >
      <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", bg)}>
        <Icon className={cn("h-5 w-5", fg)} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-lg font-black tabular-nums text-slate-900">{count}</p>
        <p className="text-xs font-bold text-[#667185]">{label}</p>
      </div>
    </button>
  );
}

function SubscriptionRow({
  sub, selected, processing, onToggleSelect, onViewDetail, onForceExpire, onRetry, onExtendGrace,
}: {
  sub: Subscription;
  selected: boolean;
  processing: boolean;
  onToggleSelect: () => void;
  onViewDetail: () => void;
  onForceExpire: () => void;
  onRetry: () => void;
  onExtendGrace: () => void;
}) {
  const user = getUser(sub);
  const plan = getPlan(sub);
  const meta = STATUS_META[sub.status];
  const canExpire = !["expired", "canceled"].includes(sub.status);
  const isPastDue = sub.status === "past_due";

  const planPrice = plan?.price?.amount ?? sub.planSnapshot?.price?.amount ?? 0;
  const planCurrency = plan?.price?.currency ?? sub.planSnapshot?.price?.currency ?? "USD";
  const planName = plan?.name ?? sub.planSnapshot?.name ?? "Unknown plan";

  return (
    <div className={cn(
      "overflow-hidden rounded-2xl border bg-white shadow-sm transition-all hover:border-slate-300 hover:shadow-md",
      selected ? "border-[#EB5017] ring-2 ring-[#EB5017]/15" : "border-slate-200/80"
    )}>
      <div className="flex flex-wrap items-center gap-3 p-4">
        <input
          type="checkbox"
          checked={selected}
          onChange={onToggleSelect}
          className="h-4 w-4 shrink-0 rounded border-slate-300 text-[#EB5017] focus:ring-[#EB5017]/20"
        />

        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#EB5017] to-[#B33A0F] text-sm font-black text-white shadow-md">
          {(user.name || user.email || "?").charAt(0).toUpperCase()}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-black text-slate-900">{user.name || "—"}</p>
            <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wider", meta.bg, meta.text)}>
              <span className={cn("h-1 w-1 rounded-full", meta.dot)} />
              {meta.label}
            </span>
            {sub.cancelAtPeriodEnd && sub.status === "canceled" && (
              <span className="rounded-full bg-[#FEF3F2] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#9E0A05]">
                Cancel at end
              </span>
            )}
            {sub.dunningAttempts > 0 && sub.status === "past_due" && (
              <span className="rounded-full bg-[#FFF6E5] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#B54708]">
                {sub.dunningAttempts} attempt{sub.dunningAttempts === 1 ? "" : "s"}
              </span>
            )}
            {sub.gracePeriodOverrideUntil && (
              <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-violet-700">
                Grace extended
              </span>
            )}
          </div>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-[#667185]">
            <Mail className="h-3 w-3" /> {user.email || "—"}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#667185]">
            <span className="font-bold text-slate-700">{planName}</span>
            <span className="text-slate-300">·</span>
            <span className="tabular-nums">{money(planPrice, planCurrency)}/{sub.billingCycle === "monthly" ? "mo" : sub.billingCycle === "yearly" ? "yr" : "life"}</span>
            {sub.currentPeriodEnd && (
              <>
                <span className="text-slate-300">·</span>
                <span>Renews {format(new Date(sub.currentPeriodEnd), "MMM d, yyyy")}</span>
              </>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {processing && <Loader2 className="h-4 w-4 animate-spin text-[#EB5017]" />}
          {isPastDue && (
            <>
              <Button size="sm" variant="outline" onClick={onRetry} disabled={processing} className="h-9 rounded-lg font-bold text-[#036B26] hover:bg-[#E7F6EC]">
                <PlayCircle className="mr-1 h-3.5 w-3.5" /> Retry
              </Button>
              <Button size="sm" variant="outline" onClick={onExtendGrace} disabled={processing} className="h-9 rounded-lg font-bold text-[#B54708] hover:bg-[#FFF6E5]">
                <Clock className="mr-1 h-3.5 w-3.5" /> +3d
              </Button>
            </>
          )}
          <Button size="sm" variant="outline" onClick={onViewDetail} className="h-9 rounded-lg">
            View
          </Button>
          {canExpire && (
            <Button size="sm" variant="outline" onClick={onForceExpire} disabled={processing} className="h-9 rounded-lg border-[#FEE4E2] font-bold text-[#9E0A05] hover:bg-[#FEF3F2]">
              <Zap className="mr-1 h-3.5 w-3.5" /> Expire
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-100 px-4 py-2 text-[11px] text-[#98A2B3]">
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3 w-3" /> Started {formatDistanceToNow(new Date(sub.startDate), { addSuffix: true })}
        </span>
        {sub.stripeSubscriptionId && (
          <span className="inline-flex items-center gap-1">
            <CreditCard className="h-3 w-3" /> Stripe · {sub.stripeSubscriptionId.slice(-8)}
          </span>
        )}
        {sub.paypalSubscriptionId && (
          <span className="inline-flex items-center gap-1">
            <CreditCard className="h-3 w-3" /> PayPal · {sub.paypalSubscriptionId.slice(-8)}
          </span>
        )}
        {sub.expiredAt && (
          <span className="inline-flex items-center gap-1 text-[#9E0A05]">
            Expired {formatDistanceToNow(new Date(sub.expiredAt), { addSuffix: true })}
          </span>
        )}
        {sub.gracePeriodOverrideUntil && (
          <span className="inline-flex items-center gap-1 text-violet-700">
            <ShieldCheck className="h-3 w-3" /> Grace until {format(new Date(sub.gracePeriodOverrideUntil), "MMM d")}
          </span>
        )}
      </div>
    </div>
  );
}

function SubsSkeleton() {
  return (
    <div className="flex flex-col gap-5 py-2">
      <style jsx>{`
        @keyframes adminShimmer { 0%{background-position:-1000px 0} 100%{background-position:1000px 0} }
        .admin-shimmer { background: linear-gradient(90deg,#FEE9DE 0%,#FFF5EE 50%,#FEE9DE 100%); background-size: 1000px 100%; animation: adminShimmer 2s infinite linear; }
      `}</style>
      <div className="admin-shimmer h-28 rounded-2xl" />
      <div className="grid gap-3 grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
        {[1,2,3,4,5,6].map(i => <div key={i} className="admin-shimmer h-20 rounded-2xl" />)}
      </div>
      <div className="admin-shimmer h-14 rounded-2xl" />
      <div className="space-y-3">
        {[1,2,3].map(i => <div key={i} className="admin-shimmer h-24 rounded-2xl" />)}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Detail modal
// ═══════════════════════════════════════════════════════════════

function SubscriptionDetailModal({
  subscriptionId, onClose, onChanged, onRefundInvoice,
}: {
  subscriptionId: string | null;
  onClose: () => void;
  onChanged: () => void;
  onRefundInvoice: (inv: Invoice, subscriptionId: string) => void;
}) {
  const [data, setData] = useState<SubscriptionDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expiring, setExpiring] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [extending, setExtending] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!subscriptionId) return;
    setLoading(true);
    setError(null);
    try {
      const r = await api.get(`/subscriptions/admin/${subscriptionId}/detail`);
      setData(r.data.data);
    } catch (e: any) {
      setError(e?.response?.data?.message || "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [subscriptionId]);

  useEffect(() => {
    if (!subscriptionId) { setData(null); return; }
    reload();
  }, [subscriptionId, reload]);

  const copyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      toast.success("Copied");
      setTimeout(() => setCopiedId(null), 1500);
    } catch {}
  };

  const handleExpire = async () => {
    if (!data) return;
    const u = data.subscription.user;
    const userName = typeof u === "object" ? u.email || u.name : "this user";
    if (!confirm(`Force-expire subscription for ${userName}?\n\nThis cancels at the provider immediately and revokes feature access.`)) return;
    setExpiring(true);
    try {
      await api.post(`/subscriptions/admin/${data.subscription._id}/force-expire`, { reason: "admin_expired" });
      toast.success("Subscription expired");
      onChanged();
      onClose();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to expire");
    } finally {
      setExpiring(false);
    }
  };

  const handleRetry = async () => {
    if (!data) return;
    setRetrying(true);
    try {
      const r = await api.post(`/subscriptions/admin/${data.subscription._id}/retry-payment`);
      if (r.data.data.success) {
        toast.success(r.data.data.message || "Payment succeeded");
        await reload();
        onChanged();
      } else {
        toast.error(r.data.data.message || "Payment failed");
      }
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Retry failed");
    } finally {
      setRetrying(false);
    }
  };

  const handleExtendGrace = async () => {
    if (!data) return;
    if (!confirm("Extend grace period by 3 days?")) return;
    setExtending(true);
    try {
      await api.post(`/subscriptions/admin/${data.subscription._id}/extend-grace`, { days: 3 });
      toast.success("Grace extended by 3 days");
      await reload();
      onChanged();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Extend grace failed");
    } finally {
      setExtending(false);
    }
  };

  const handleDownloadInvoice = async (invoice: Invoice) => {
    try {
      const r = await api.get(`/subscriptions/admin/invoices/${invoice._id}/pdf`, { responseType: "blob" });
      const url = URL.createObjectURL(r.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `invoice-${invoice.invoiceNumber}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Failed to download invoice");
    }
  };

  const isPastDue = data?.subscription.status === "past_due";

  return (
    <Dialog open={!!subscriptionId} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="text-lg font-black text-slate-900">Subscription details</DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Full state, provider references, and invoice history.
          </DialogDescription>
        </DialogHeader>

        {loading && (
          <div className="space-y-3 py-4">
            {[1, 2, 3].map((i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-100" />)}
          </div>
        )}

        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-[#FEE4E2] bg-[#FEF3F2] p-2.5 text-xs text-[#9E0A05]">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span className="font-bold">{error}</span>
          </div>
        )}

        {data && (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-gradient-to-br from-white to-slate-50/80 p-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#EB5017] to-[#B33A0F] text-lg font-black text-white shadow-md">
                  {(() => {
                    const u = data.subscription.user;
                    const name = typeof u === "object" ? u.name : "";
                    const email = typeof u === "object" ? u.email : "";
                    return (name || email || "?").charAt(0).toUpperCase();
                  })()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-base font-black text-slate-900">
                    {typeof data.subscription.user === "object" ? data.subscription.user.name || "—" : "—"}
                  </p>
                  <p className="flex items-center gap-1 text-xs text-slate-500">
                    <Mail className="h-3 w-3" />
                    {typeof data.subscription.user === "object" ? data.subscription.user.email || "—" : "—"}
                  </p>
                </div>
                <span className={cn(
                  "rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider",
                  STATUS_META[data.subscription.status].bg,
                  STATUS_META[data.subscription.status].text
                )}>
                  {STATUS_META[data.subscription.status].label}
                </span>
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <DetailItem icon={Wallet} label="Plan" value={
                typeof data.subscription.plan === "object"
                  ? data.subscription.plan.name
                  : data.subscription.planSnapshot?.name || "—"
              } />
              <DetailItem icon={DollarSign} label="Price" value={
                (() => {
                  const plan = typeof data.subscription.plan === "object" ? data.subscription.plan : null;
                  const amount = plan?.price?.amount ?? data.subscription.planSnapshot?.price?.amount ?? 0;
                  const currency = plan?.price?.currency ?? data.subscription.planSnapshot?.price?.currency ?? "USD";
                  return money(amount, currency);
                })()
              } />
              <DetailItem icon={Calendar} label="Started" value={format(new Date(data.subscription.startDate), "PPpp")} />
              <DetailItem icon={Calendar} label="Current period end" value={
                data.subscription.currentPeriodEnd
                  ? format(new Date(data.subscription.currentPeriodEnd), "PPpp")
                  : "—"
              } />
              {data.subscription.trialEndsAt && (
                <DetailItem icon={Clock} label="Trial ends" value={format(new Date(data.subscription.trialEndsAt), "PPpp")} />
              )}
              <DetailItem icon={RotateCcw} label="Auto-renew" value={data.subscription.autoRenew ? "Enabled" : "Disabled"} />
              {data.subscription.expireReason && (
                <DetailItem icon={AlertCircle} label="Expire reason" value={data.subscription.expireReason.replace(/_/g, " ")} />
              )}
              {data.subscription.gracePeriodOverrideUntil && (
                <DetailItem icon={Clock} label="Grace extended until" value={format(new Date(data.subscription.gracePeriodOverrideUntil), "PPpp")} />
              )}
            </div>

            {isPastDue && (
              <div className="rounded-xl border border-[#FFF6E5] bg-[#FFF6E5]/40 p-4">
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B54708]" />
                  <div className="flex-1">
                    <p className="text-sm font-black text-[#B54708]">Payment failed — action required</p>
                    <p className="mt-0.5 text-xs text-[#B54708]/80">
                      {data.subscription.dunningAttempts} attempt{data.subscription.dunningAttempts === 1 ? "" : "s"} so far.
                      Retry the open invoice or extend grace.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button size="sm" onClick={handleRetry} disabled={retrying} className="rounded-lg bg-[#036B26] font-bold text-white shadow-md hover:bg-[#025020]">
                        {retrying ? <><Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> Retrying…</> : <><PlayCircle className="mr-1.5 h-3.5 w-3.5" /> Retry payment</>}
                      </Button>
                      <Button size="sm" variant="outline" onClick={handleExtendGrace} disabled={extending} className="rounded-lg border-[#FFE1C7] font-bold text-[#B54708] hover:bg-[#FFF6E5]">
                        {extending ? <><Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> Extending…</> : <><Clock className="mr-1.5 h-3.5 w-3.5" /> Extend 3 days</>}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {(data.subscription.stripeSubscriptionId || data.subscription.paypalSubscriptionId) && (
              <div className="space-y-2">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Provider references</p>
                {data.subscription.stripeSubscriptionId && (
                  <CopyRow
                    label="Stripe subscription"
                    value={data.subscription.stripeSubscriptionId}
                    copied={copiedId === "stripe"}
                    onCopy={() => copyText(data.subscription.stripeSubscriptionId!, "stripe")}
                  />
                )}
                {data.subscription.paypalSubscriptionId && (
                  <CopyRow
                    label="PayPal subscription"
                    value={data.subscription.paypalSubscriptionId}
                    copied={copiedId === "paypal"}
                    onCopy={() => copyText(data.subscription.paypalSubscriptionId!, "paypal")}
                  />
                )}
              </div>
            )}

            <div>
              <p className="mb-2 text-[10px] font-black uppercase tracking-widest text-slate-400">
                Invoices ({data.invoices.length})
              </p>
              {data.invoices.length === 0 ? (
                <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50/50 py-6 text-center text-xs text-slate-500">
                  No invoices yet
                </p>
              ) : (
                <div className="overflow-hidden rounded-lg border border-slate-200">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 text-[9px] font-black uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-3 py-2 text-left">Invoice</th>
                        <th className="px-3 py-2 text-left">Period</th>
                        <th className="px-3 py-2 text-right">Amount</th>
                        <th className="px-3 py-2 text-left">Status</th>
                        <th className="px-3 py-2 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.invoices.map((inv) => {
                        const meta = INVOICE_STATUS_META[inv.status] || INVOICE_STATUS_META.draft;
                        const canRefund = inv.status === "paid";
                        return (
                          <tr key={inv._id} className="hover:bg-slate-50/50">
                            <td className="px-3 py-2">
                              <p className="font-mono font-bold text-slate-900">{inv.invoiceNumber}</p>
                              <p className="text-[9px] text-slate-500">{inv.reason.replace(/_/g, " ")}</p>
                            </td>
                            <td className="px-3 py-2 text-[10px] text-slate-600">
                              {format(new Date(inv.periodStart), "MMM d")} – {format(new Date(inv.periodEnd), "MMM d, yyyy")}
                            </td>
                            <td className="px-3 py-2 text-right font-black tabular-nums text-slate-900">
                              {money(inv.amount, inv.currency)}
                              {inv.refundedAmount && inv.refundedAmount > 0 && (
                                <p className="text-[9px] font-bold text-violet-700">
                                  −{money(inv.refundedAmount, inv.currency)} refunded
                                </p>
                              )}
                            </td>
                            <td className="px-3 py-2">
                              <span className={cn(
                                "rounded-full px-1.5 py-0.5 text-[9px] font-black uppercase",
                                meta.bg, meta.text
                              )}>
                                {inv.status}
                              </span>
                            </td>
                            <td className="px-3 py-2">
                              <div className="flex items-center justify-end gap-0.5">
                                <Button size="sm" variant="ghost" onClick={() => handleDownloadInvoice(inv)} className="h-7 rounded-md" title="Download PDF">
                                  <Download className="h-3 w-3" />
                                </Button>
                                {canRefund && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() =>
                                      onRefundInvoice(inv, String(data.subscription._id))
                                    }
                                    className="h-7 rounded-md text-[#EB5017] hover:bg-[#FEF3EE]"
                                    title="Refund"
                                  >
                                    <RotateCcw className="h-3 w-3" />
                                  </Button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {!["expired", "canceled"].includes(data.subscription.status) && (
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <Button
                  variant="outline"
                  className="rounded-lg border-[#FEE4E2] font-bold text-[#9E0A05] hover:bg-[#FEF3F2]"
                  onClick={handleExpire}
                  disabled={expiring}
                >
                  {expiring ? <><Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> Expiring…</> : <><Zap className="mr-1.5 h-4 w-4" /> Force expire</>}
                </Button>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function DetailItem({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-2.5">
      <p className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-slate-400">
        <Icon className="h-3 w-3" /> {label}
      </p>
      <p className="mt-0.5 truncate text-xs font-bold text-slate-900">{value}</p>
    </div>
  );
}

function CopyRow({ label, value, copied, onCopy }: {
  label: string; value: string; copied: boolean; onCopy: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2">
      <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">{label}</span>
      <div className="flex items-center gap-1.5">
        <span className="font-mono text-[10px] text-slate-700">{value}</span>
        <button onClick={onCopy} className="rounded-md p-1 hover:bg-slate-100">
          {copied ? <Check className="h-3 w-3 text-[#036B26]" /> : <Copy className="h-3 w-3 text-slate-500" />}
        </button>
      </div>
    </div>
  );
}