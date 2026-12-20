// app/admin/revenue/page.tsx
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  TrendingUp, TrendingDown, Loader2, RefreshCw, AlertCircle,
  DollarSign, Wallet, Users, UserCheck, UserX, Clock, Sparkles,
  ArrowUpRight, Crown, Package, CreditCard, Activity, Calendar,
  ChevronLeft, ChevronRight, Zap,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import api from "@/lib/api";
import { cn } from "@/lib/utils";

// ═══════════════════════════════════════════════════════════════
// Types
// ═══════════════════════════════════════════════════════════════

interface Breakdown { subscription: number; addon: number; commission: number; total: number; }
interface Churn { churnedInPeriod: number; atStartOfPeriod: number; churnRate: number; }

interface Summary {
  mrr: number;
  arr: number;
  arpu: number;
  activeSubs: number;
  trialingSubs: number;
  pastDueSubs: number;
  canceledSubs: number;
  expiredSubs: number;
  pendingSubs: number;
  revenueThisMonth: Breakdown;
  revenueLastMonth: Breakdown;
  newSubsThisMonth: number;
  cancelledThisMonth: number;
  churn: Churn;
  revenueAllTime: Breakdown;
  currency: string;
}

interface TsPoint {
  date: string;
  subscription: number;
  addon: number;
  commission: number;
  total: number;
}

interface PlanRev { planId: string; planName: string; subs: number; mrr: number; }
interface AddonRev { addonId: string; addonName: string; purchases: number; totalRevenue: number; }

interface Txn {
  type: "subscription" | "addon" | "commission";
  id: string;
  user: { _id: string; name?: string; email?: string } | null;
  amount: number;
  currency: string;
  date: string;
  description: string;
  status: string;
}

interface TopSub {
  userId: string;
  name?: string;
  email?: string;
  totalPaid: number;
  invoiceCount: number;
  lastPaidAt: string;
}

// ═══════════════════════════════════════════════════════════════
// Helpers
// ═══════════════════════════════════════════════════════════════

function money(n: number, currency = "USD") {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency", currency, maximumFractionDigits: 0,
    }).format(n || 0);
  } catch {
    return `${currency} ${(n || 0).toFixed(0)}`;
  }
}

function moneyP(n: number, currency = "USD") {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency", currency, minimumFractionDigits: 2, maximumFractionDigits: 2,
    }).format(n || 0);
  } catch {
    return `${currency} ${(n || 0).toFixed(2)}`;
  }
}

function pctChange(current: number, previous: number) {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

// ═══════════════════════════════════════════════════════════════
// Page
// ═══════════════════════════════════════════════════════════════

export default function AdminRevenuePage() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [timeseries, setTimeseries] = useState<TsPoint[]>([]);
  const [byPlan, setByPlan] = useState<PlanRev[]>([]);
  const [byAddon, setByAddon] = useState<AddonRev[]>([]);
  const [txns, setTxns] = useState<Txn[]>([]);
  const [topSubs, setTopSubs] = useState<TopSub[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [range, setRange] = useState<7 | 30 | 90>(30);

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true); else setLoading(true);
    setError(null);
    try {
      const [s, t, p, a, r, ts] = await Promise.all([
        api.get("/admin/revenue/summary", { headers: { "Cache-Control": "no-store" } }),
        api.get(`/admin/revenue/timeseries?days=${range}`, { headers: { "Cache-Control": "no-store" } }),
        api.get("/admin/revenue/by-plan", { headers: { "Cache-Control": "no-store" } }),
        api.get("/admin/revenue/by-addon", { headers: { "Cache-Control": "no-store" } }),
        api.get("/admin/revenue/recent-transactions?limit=15", { headers: { "Cache-Control": "no-store" } }),
        api.get("/admin/revenue/top-subscribers?limit=8", { headers: { "Cache-Control": "no-store" } }),
      ]);
      setSummary(s.data.data);
      setTimeseries(t.data.data || []);
      setByPlan(p.data.data || []);
      setByAddon(a.data.data || []);
      setTxns(r.data.data || []);
      setTopSubs(ts.data.data || []);
    } catch (e: any) {
      if (!silent) setError(e?.response?.data?.message || "Failed to load revenue data");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [range]);

  useEffect(() => { load(); }, [load]);

  const momChange = useMemo(() => {
    if (!summary) return 0;
    return pctChange(summary.revenueThisMonth.total, summary.revenueLastMonth.total);
  }, [summary]);

  if (loading && !summary) return <RevenueSkeleton />;

  if (error && !summary) {
    return (
      <div className="flex flex-col items-center py-24 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FEF3F2] to-[#FEE4E2] shadow-lg">
          <AlertCircle className="h-8 w-8 text-[#9E0A05]" />
        </div>
        <h2 className="mt-5 text-xl font-black tracking-tight text-slate-900">Couldn&apos;t load revenue</h2>
        <p className="mt-1 max-w-md text-sm text-slate-500">{error}</p>
        <Button
          className="mt-6 h-11 rounded-xl bg-[#EB5017] font-bold text-white shadow-md shadow-[#EB5017]/25 hover:bg-[#D94512]"
          onClick={() => load()}
        >
          <RefreshCw className="mr-1.5 h-4 w-4" /> Try again
        </Button>
      </div>
    );
  }

  if (!summary) return null;

  return (
    <div className="relative flex flex-col gap-5 py-2">
      {refreshing && (
        <div className="fixed right-6 top-20 z-50 flex items-center gap-2 rounded-full border border-[#FFE1C7] bg-white px-3 py-1.5 shadow-lg">
          <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#EB5017]" />
          <span className="text-xs font-bold text-[#EB5017]">Refreshing…</span>
        </div>
      )}

      {/* ══════════ HERO ══════════ */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#EB5017] via-[#D94512] to-[#B33A0F] p-6 shadow-lg sm:p-8">
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-yellow-400/20 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 text-white shadow-lg backdrop-blur">
              <TrendingUp className="h-8 w-8" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-white/70">
                Platform earnings
              </p>
              <div className="mt-1 flex flex-wrap items-baseline gap-3">
                <h1 className="text-3xl font-black tracking-tight text-white sm:text-4xl">
                  {money(summary.mrr)}
                </h1>
                <span className="text-xs font-bold uppercase tracking-widest text-white/70">
                  MRR
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                {momChange !== 0 && (
                  <span className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black",
                    momChange > 0
                      ? "bg-emerald-500/30 text-white"
                      : "bg-[#9E0A05]/30 text-white"
                  )}>
                    {momChange > 0 ? (
                      <TrendingUp className="h-2.5 w-2.5" />
                    ) : (
                      <TrendingDown className="h-2.5 w-2.5" />
                    )}
                    {Math.abs(momChange)}% vs last month
                  </span>
                )}
                <span className="text-[11px] font-semibold text-white/80">
                  ARR {money(summary.arr)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg bg-white/15 p-1 backdrop-blur">
              {([7, 30, 90] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setRange(r)}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-xs font-black transition-all",
                    range === r
                      ? "bg-white text-[#EB5017] shadow-sm"
                      : "text-white/80 hover:text-white"
                  )}
                >
                  {r}d
                </button>
              ))}
            </div>
            <Button
              onClick={() => load(true)}
              disabled={refreshing}
              className="h-10 rounded-lg bg-white/15 font-bold text-white backdrop-blur hover:bg-white/25"
            >
              <RefreshCw className={cn("mr-1.5 h-4 w-4", refreshing && "animate-spin")} /> Refresh
            </Button>
          </div>
        </div>
      </div>

      {/* ══════════ KPI ROW 1 ══════════ */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          icon={DollarSign}
          label="MRR"
          value={money(summary.mrr)}
          hint={`${summary.activeSubs} active subs`}
          tone="blue"
        />
        <KpiCard
          icon={Calendar}
          label="ARR"
          value={money(summary.arr)}
          hint="Annualized"
          tone="violet"
        />
        <KpiCard
          icon={Wallet}
          label="This month"
          value={money(summary.revenueThisMonth.total)}
          hint={momChange >= 0 ? `+${momChange}% vs last month` : `${momChange}% vs last month`}
          tone={momChange >= 0 ? "emerald" : "rose"}
        />
        <KpiCard
          icon={Sparkles}
          label="All time"
          value={money(summary.revenueAllTime.total)}
          hint="Since launch"
          tone="amber"
        />
      </div>

      {/* ══════════ KPI ROW 2 ══════════ */}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <StatusCard
          icon={UserCheck}
          label="Active"
          count={summary.activeSubs}
          tone="emerald"
        />
        <StatusCard
          icon={Clock}
          label="Trialing"
          count={summary.trialingSubs}
          tone="blue"
        />
        <StatusCard
          icon={AlertCircle}
          label="Past due"
          count={summary.pastDueSubs}
          tone="amber"
        />
        <StatusCard
          icon={UserX}
          label="Churn this month"
          count={summary.churn.churnedInPeriod}
          hint={`${summary.churn.churnRate}% rate`}
          tone="rose"
        />
      </div>

      {/* ══════════ REVENUE SOURCES ══════════ */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-black uppercase tracking-wider text-slate-700">
              Revenue sources
            </h2>
            <p className="text-[11px] text-slate-500">All time · where the money comes from</p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <SourceCard
            icon={Crown}
            label="Subscriptions"
            amount={summary.revenueAllTime.subscription}
            color="from-[#0177FB] to-[#0156C7]"
          />
          <SourceCard
            icon={Package}
            label="Addons"
            amount={summary.revenueAllTime.addon}
            color="from-violet-500 to-purple-600"
          />
          <SourceCard
            icon={Zap}
            label="Platform fees"
            amount={summary.revenueAllTime.commission}
            color="from-emerald-500 to-teal-600"
          />
        </div>
      </div>

      {/* ══════════ TIMESERIES ══════════ */}
      <TimeseriesChart data={timeseries} range={range} />

      {/* ══════════ BY PLAN + BY ADDON ══════════ */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="border-b border-slate-100 bg-gradient-to-br from-white to-slate-50/80 px-6 py-4">
            <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-wider text-slate-700">
              <Crown className="h-4 w-4 text-[#0177FB]" /> Revenue by plan
            </h2>
            <p className="mt-1 text-[11px] text-slate-500">Current MRR breakdown</p>
          </div>
          <div className="p-4">
            {byPlan.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">No active subscriptions yet</p>
            ) : (
              <div className="space-y-2">
                {byPlan.map((p) => {
                  const maxMrr = Math.max(...byPlan.map((x) => x.mrr), 1);
                  const pct = (p.mrr / maxMrr) * 100;
                  return (
                    <div key={p.planId} className="rounded-lg border border-slate-100 bg-slate-50/40 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-black text-slate-900">{p.planName}</p>
                          <p className="text-[10px] text-slate-500">
                            {p.subs} subscriber{p.subs === 1 ? "" : "s"}
                          </p>
                        </div>
                        <p className="shrink-0 text-sm font-black tabular-nums text-slate-900">
                          {money(p.mrr)}
                          <span className="ml-1 text-[9px] font-bold text-slate-400">/mo</span>
                        </p>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#0177FB] to-[#0156C7]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="border-b border-slate-100 bg-gradient-to-br from-white to-slate-50/80 px-6 py-4">
            <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-wider text-slate-700">
              <Package className="h-4 w-4 text-[#5925DC]" /> Revenue by addon
            </h2>
            <p className="mt-1 text-[11px] text-slate-500">All time sales</p>
          </div>
          <div className="p-4">
            {byAddon.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">No addon sales yet</p>
            ) : (
              <div className="space-y-2">
                {byAddon.map((a) => {
                  const maxRev = Math.max(...byAddon.map((x) => x.totalRevenue), 1);
                  const pct = (a.totalRevenue / maxRev) * 100;
                  return (
                    <div key={a.addonId} className="rounded-lg border border-slate-100 bg-slate-50/40 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-black text-slate-900">{a.addonName}</p>
                          <p className="text-[10px] text-slate-500">
                            {a.purchases} purchase{a.purchases === 1 ? "" : "s"}
                          </p>
                        </div>
                        <p className="shrink-0 text-sm font-black tabular-nums text-slate-900">
                          {money(a.totalRevenue)}
                        </p>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-violet-500 to-purple-600"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ══════════ RECENT TXNS + TOP SUBSCRIBERS ══════════ */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="border-b border-slate-100 bg-gradient-to-br from-white to-slate-50/80 px-6 py-4">
            <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-wider text-slate-700">
              <Activity className="h-4 w-4 text-[#EB5017]" /> Recent transactions
            </h2>
          </div>
          {txns.length === 0 ? (
            <p className="py-12 text-center text-xs text-slate-500">No transactions yet</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-[9px] font-black uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-2 text-left">Type</th>
                    <th className="px-4 py-2 text-left">User</th>
                    <th className="px-4 py-2 text-left">Description</th>
                    <th className="px-4 py-2 text-right">Amount</th>
                    <th className="px-4 py-2 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {txns.map((t) => (
                    <tr key={`${t.type}-${t.id}`} className="hover:bg-slate-50/50">
                      <td className="px-4 py-2">
                        <span className={cn(
                          "inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-black uppercase",
                          t.type === "subscription" ? "bg-[#0177FB]/10 text-[#0177FB]" :
                          t.type === "addon" ? "bg-violet-100 text-violet-700" :
                          "bg-emerald-100 text-emerald-700"
                        )}>
                          {t.type === "subscription" ? <Crown className="h-2.5 w-2.5" /> :
                           t.type === "addon" ? <Package className="h-2.5 w-2.5" /> :
                           <Zap className="h-2.5 w-2.5" />}
                          {t.type}
                        </span>
                      </td>
                      <td className="px-4 py-2">
                        <p className="font-bold text-slate-900">{t.user?.name || "—"}</p>
                        <p className="text-[10px] text-slate-500">{t.user?.email || "—"}</p>
                      </td>
                      <td className="px-4 py-2 text-[11px] text-slate-600">{t.description}</td>
                      <td className="px-4 py-2 text-right font-black tabular-nums text-slate-900">
                        {moneyP(t.amount, t.currency)}
                      </td>
                      <td className="px-4 py-2 text-right text-[10px] text-slate-500">
                        {format(new Date(t.date), "MMM d, HH:mm")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="border-b border-slate-100 bg-gradient-to-br from-white to-slate-50/80 px-6 py-4">
            <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-wider text-slate-700">
              <Users className="h-4 w-4 text-[#036B26]" /> Top subscribers
            </h2>
          </div>
          <div className="p-4">
            {topSubs.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">No subscribers yet</p>
            ) : (
              <div className="space-y-1.5">
                {topSubs.map((t, i) => (
                  <div key={t.userId} className="flex items-center gap-2 rounded-lg border border-slate-100 bg-slate-50/40 px-2.5 py-2">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#EB5017] to-[#B33A0F] text-[10px] font-black text-white">
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-slate-900">{t.name || "—"}</p>
                      <p className="truncate text-[10px] text-slate-500">{t.email || "—"}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-black tabular-nums text-slate-900">
                        {money(t.totalPaid)}
                      </p>
                      <p className="text-[9px] text-slate-400">
                        {t.invoiceCount} invoice{t.invoiceCount === 1 ? "" : "s"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Subcomponents
// ═══════════════════════════════════════════════════════════════

function KpiCard({
  icon: Icon, label, value, hint, tone,
}: {
  icon: any; label: string; value: string; hint?: string;
  tone: "blue" | "violet" | "emerald" | "amber" | "rose";
}) {
  const tones = {
    blue: { bg: "bg-[#0177FB]/10", fg: "text-[#0177FB]" },
    violet: { bg: "bg-violet-100", fg: "text-violet-700" },
    emerald: { bg: "bg-emerald-100", fg: "text-emerald-700" },
    amber: { bg: "bg-amber-100", fg: "text-amber-700" },
    rose: { bg: "bg-rose-100", fg: "text-rose-700" },
  }[tone];
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", tones.bg)}>
          <Icon className={cn("h-5 w-5", tones.fg)} />
        </div>
      </div>
      <p className="mt-3 text-2xl font-black tabular-nums tracking-tight text-slate-900">
        {value}
      </p>
      <p className="mt-0.5 text-[10px] font-black uppercase tracking-widest text-slate-500">
        {label}
      </p>
      {hint && (
        <p className="mt-0.5 text-[10px] font-bold text-slate-400">{hint}</p>
      )}
    </div>
  );
}

function StatusCard({
  icon: Icon, label, count, hint, tone,
}: {
  icon: any; label: string; count: number; hint?: string;
  tone: "emerald" | "blue" | "amber" | "rose";
}) {
  const tones = {
    emerald: { bg: "bg-emerald-100", fg: "text-emerald-700" },
    blue: { bg: "bg-[#0177FB]/10", fg: "text-[#0177FB]" },
    amber: { bg: "bg-amber-100", fg: "text-amber-700" },
    rose: { bg: "bg-rose-100", fg: "text-rose-700" },
  }[tone];
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
      <div className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl", tones.bg)}>
        <Icon className={cn("h-5 w-5", tones.fg)} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xl font-black tabular-nums text-slate-900">{count}</p>
        <p className="text-[10px] font-bold text-slate-500">{label}</p>
        {hint && <p className="text-[9px] text-slate-400">{hint}</p>}
      </div>
    </div>
  );
}

function SourceCard({
  icon: Icon, label, amount, color,
}: {
  icon: any; label: string; amount: number; color: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-gradient-to-br from-white to-slate-50/80 p-4">
      <div className={cn("flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br text-white shadow-sm", color)}>
        <Icon className="h-4 w-4" />
      </div>
      <p className="mt-3 text-lg font-black tabular-nums text-slate-900">
        {money(amount)}
      </p>
      <p className="text-[10px] font-bold text-slate-500">{label}</p>
    </div>
  );
}

function TimeseriesChart({ data, range }: { data: TsPoint[]; range: number }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const maxTotal = useMemo(() => Math.max(...data.map((d) => d.total), 1), [data]);

  const totals = useMemo(() => {
    return data.reduce(
      (acc, d) => ({
        subscription: acc.subscription + d.subscription,
        addon: acc.addon + d.addon,
        commission: acc.commission + d.commission,
        total: acc.total + d.total,
      }),
      { subscription: 0, addon: 0, commission: 0, total: 0 }
    );
  }, [data]);

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
      <div className="border-b border-slate-100 bg-gradient-to-br from-white to-slate-50/80 px-6 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-wider text-slate-700">
              <TrendingUp className="h-4 w-4 text-[#EB5017]" /> Revenue over time
            </h2>
            <p className="mt-1 text-[11px] text-slate-500">
              Last {range} days · {money(totals.total)} total
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[10px] font-bold text-slate-600">
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-sm bg-[#0177FB]" /> Subscription {money(totals.subscription)}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-sm bg-violet-500" /> Addon {money(totals.addon)}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-sm bg-emerald-500" /> Fees {money(totals.commission)}
            </span>
          </div>
        </div>
      </div>

      <div className="p-6">
        {data.length === 0 ? (
          <p className="py-12 text-center text-xs text-slate-500">No revenue in this period</p>
        ) : (
          <>
            <div className="flex h-48 items-end gap-[2px]">
              {data.map((d, i) => {
                const subH = (d.subscription / maxTotal) * 100;
                const addonH = (d.addon / maxTotal) * 100;
                const commH = (d.commission / maxTotal) * 100;
                const isHovered = hoveredIdx === i;
                return (
                  <div
                    key={d.date}
                    className="group relative flex-1 flex flex-col justify-end"
                    onMouseEnter={() => setHoveredIdx(i)}
                    onMouseLeave={() => setHoveredIdx(null)}
                  >
                    <div
                      className="w-full flex flex-col"
                      style={{ height: `${subH + addonH + commH}%`, minHeight: d.total > 0 ? "2px" : "0" }}
                    >
                      {commH > 0 && <div className="w-full bg-emerald-500" style={{ height: `${(commH / (subH + addonH + commH)) * 100}%` }} />}
                      {addonH > 0 && <div className="w-full bg-violet-500" style={{ height: `${(addonH / (subH + addonH + commH)) * 100}%` }} />}
                      {subH > 0 && <div className="w-full bg-[#0177FB]" style={{ height: `${(subH / (subH + addonH + commH)) * 100}%` }} />}
                    </div>
                    {isHovered && d.total > 0 && (
                      <div className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 text-[10px] text-white shadow-lg">
                        <p className="font-black">{format(new Date(d.date), "MMM d")}</p>
                        <p className="font-bold tabular-nums">{moneyP(d.total)}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="mt-3 flex items-center justify-between text-[9px] font-bold text-slate-400">
              <span>{data[0]?.date && format(new Date(data[0].date), "MMM d")}</span>
              <span>{data[data.length - 1]?.date && format(new Date(data[data.length - 1].date), "MMM d")}</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function RevenueSkeleton() {
  return (
    <div className="flex flex-col gap-5 py-2">
      <style jsx>{`
        @keyframes adminShimmer { 0%{background-position:-1000px 0} 100%{background-position:1000px 0} }
        .admin-shimmer { background: linear-gradient(90deg,#FEE9DE 0%,#FFF5EE 50%,#FEE9DE 100%); background-size: 1000px 100%; animation: adminShimmer 2s infinite linear; }
      `}</style>
      <div className="flex items-center gap-2 rounded-xl border border-[#FFE1C7] bg-[#FEF3EE] px-4 py-2.5">
        <span className="relative flex h-2.5 w-2.5">
          <span className="absolute inset-0 animate-ping rounded-full bg-[#EB5017] opacity-75" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#EB5017]" />
        </span>
        <p className="text-xs font-bold text-[#EB5017]">Loading revenue…</p>
      </div>
      <div className="admin-shimmer h-32 rounded-2xl" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[1,2,3,4].map(i => <div key={i} className="admin-shimmer h-28 rounded-2xl" />)}
      </div>
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        {[1,2,3,4].map(i => <div key={i} className="admin-shimmer h-20 rounded-2xl" />)}
      </div>
      <div className="admin-shimmer h-72 rounded-2xl" />
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="admin-shimmer h-80 rounded-2xl" />
        <div className="admin-shimmer h-80 rounded-2xl" />
      </div>
    </div>
  );
}