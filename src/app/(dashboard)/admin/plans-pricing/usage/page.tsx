// app/admin/usage/page.tsx
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Activity, Search, Loader2, RefreshCw, AlertCircle, Users,
  ChevronLeft, ChevronRight, Bot, ChevronDown, ChevronUp, Edit3,
  TrendingUp, Gauge,
} from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/api";
import { cn } from "@/lib/utils";

// ═══════════════════════════════════════════════════════════════
// Types
// ═══════════════════════════════════════════════════════════════

interface MeterEntry {
  featureKey: string;
  used: number;
  limitSnapshot: number;
  period: string;
}

interface UsageRow {
  user: { _id: string; name?: string; email?: string; role?: string };
  meters: MeterEntry[];
}

interface UsageList {
  data: UsageRow[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  period: string;
}

// ⭐ FIX: `type` not `interface` — TypeScript does not allow interfaces to be
// unioned with `null`. This was the source of all three errors.
type AdjustDialogState = {
  userId: string;
  userName: string;
  meters: MeterEntry[];
} | null;

// ═══════════════════════════════════════════════════════════════
// Page
// ═══════════════════════════════════════════════════════════════

export default function AdminUsagePage() {
  const [data, setData] = useState<UsageList | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const limit = 20;
  const [refreshKey, setRefreshKey] = useState(0);
  const [adjust, setAdjust] = useState<AdjustDialogState>(null);

  useEffect(() => {
    const t = setTimeout(() => { setDebouncedSearch(search); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true); else setLoading(true);
    setError(null);
    try {
      const r = await api.get("/admin/usage", {
        params: {
          page,
          limit,
          search: debouncedSearch || undefined,
        },
        headers: { "Cache-Control": "no-store" },
      });
      setData({
        data: r.data.data || [],
        total: r.data.total || 0,
        page: r.data.page || 1,
        limit: r.data.limit || 20,
        totalPages: r.data.totalPages || 1,
        period: r.data.period || "",
      });
    } catch (e: any) {
      if (!silent) setError(e?.response?.data?.message || "Failed to load usage");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, debouncedSearch, refreshKey]);

  useEffect(() => { load(); }, [load]);

  const refreshAll = () => setRefreshKey((k) => k + 1);

  const rows = data?.data || [];
  const totalPages = data?.totalPages || 1;
  const total = data?.total || 0;
  const startIdx = total === 0 ? 0 : (page - 1) * limit + 1;
  const endIdx = Math.min(page * limit, total);

  useEffect(() => {
    if (page > totalPages && total > 0) setPage(totalPages);
  }, [page, totalPages, total]);

  const stats = useMemo(() => {
    let metersTotal = 0;
    let nearing = 0;
    let overLimit = 0;
    for (const row of rows) {
      for (const m of row.meters) {
        metersTotal++;
        if (m.limitSnapshot > 0) {
          const pct = m.used / m.limitSnapshot;
          if (pct >= 1) overLimit++;
          else if (pct >= 0.8) nearing++;
        }
      }
    }
    return { metersTotal, nearing, overLimit };
  }, [rows]);

  if (loading && !data) return <UsageSkeleton />;

  if (error && !data) {
    return (
      <div className="flex flex-col items-center py-24 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FEF3F2] to-[#FEE4E2] shadow-lg">
          <AlertCircle className="h-8 w-8 text-[#9E0A05]" />
        </div>
        <h2 className="mt-5 text-xl font-black tracking-tight text-slate-900">Couldn&apos;t load usage</h2>
        <p className="mt-1 max-w-md text-sm text-slate-500">{error}</p>
        <Button className="mt-6 h-11 rounded-xl bg-[#EB5017] font-bold text-white shadow-md shadow-[#EB5017]/25 hover:bg-[#D94512]" onClick={refreshAll}>
          <RefreshCw className="mr-1.5 h-4 w-4" /> Try again
        </Button>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col gap-5 py-2">
      {refreshing && (
        <div className="fixed right-6 top-20 z-50 flex items-center gap-2 rounded-full border border-[#FFE1C7] bg-white px-3 py-1.5 shadow-lg">
          <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#EB5017]" />
          <span className="text-xs font-bold text-[#EB5017]">Refreshing…</span>
        </div>
      )}

      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#EB5017] via-[#D94512] to-[#B33A0F] p-6 shadow-lg sm:p-8">
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-yellow-400/20 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 text-white shadow-lg backdrop-blur">
              <Activity className="h-8 w-8" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-white/70">Billing · {data?.period}</p>
              <h1 className="mt-0.5 text-2xl font-black tracking-tight text-white sm:text-3xl">Usage meters</h1>
              <p className="mt-1 text-xs text-white/80">
                Track consumable feature usage across all users. Adjust limits on the spot.
              </p>
            </div>
          </div>
          <Button
            onClick={refreshAll}
            disabled={refreshing}
            className="h-11 rounded-lg bg-white/15 font-bold text-white backdrop-blur hover:bg-white/25"
          >
            <RefreshCw className={cn("mr-1.5 h-4 w-4", refreshing && "animate-spin")} /> Refresh
          </Button>
        </div>
      </div>

      <div>
        <p className="mb-2 text-[10px] font-black uppercase tracking-widest text-[#EB5017]">Overview</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatMini icon={Users} label="Users with usage" count={total} bg="bg-slate-100" fg="text-slate-600" />
          <StatMini icon={Gauge} label="Meters tracked" count={stats.metersTotal} bg="bg-[#E0EAFF]" fg="text-[#0177FB]" />
          <StatMini icon={TrendingUp} label="Nearing limit" count={stats.nearing} bg="bg-[#FFF6E5]" fg="text-[#B54708]" />
          <StatMini icon={AlertCircle} label="Over limit" count={stats.overLimit} bg="bg-[#FEF3F2]" fg="text-[#9E0A05]" />
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by email or name…" className="h-10 rounded-lg pl-9" />
        </div>
      </div>

      {error && data && (
        <div className="flex items-center gap-2 rounded-xl border border-[#FEE4E2] bg-[#FEF3F2] px-4 py-2.5 text-xs text-[#9E0A05]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span className="flex-1">{error}</span>
          <Button size="sm" variant="outline" onClick={refreshAll} className="h-7 rounded-md border-[#FEE4E2]">Retry</Button>
        </div>
      )}

      {rows.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white py-16 text-center shadow-sm">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FEE9DE] to-[#FFD5A8] shadow-lg">
            <Bot className="h-8 w-8 text-[#EB5017]" />
          </div>
          <h3 className="mt-4 text-lg font-black text-slate-900">
            {debouncedSearch ? "No users match your search" : "No usage tracked yet"}
          </h3>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            {debouncedSearch ? "Try a different keyword." : "Usage appears here once users start consuming consumable features like AI credits."}
          </p>
        </div>
      ) : (
        <div className={cn("space-y-3 transition-opacity", loading && "opacity-60")}>
          {rows.map((row) => (
            <UsageRowCard
              key={row.user._id}
              row={row}
              onAdjust={() => setAdjust({
                userId: row.user._id,
                userName: row.user.name || row.user.email || "User",
                meters: row.meters,
              })}
            />
          ))}
        </div>
      )}

      {total > 0 && (
        <div className="sticky bottom-2 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/95 px-4 py-3 shadow-xl backdrop-blur">
          <p className="text-sm text-slate-500">
            Showing <span className="font-bold text-slate-900">{startIdx}–{endIdx}</span> of{" "}
            <span className="font-bold text-slate-900">{total}</span> user{total === 1 ? "" : "s"}
          </p>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1 || totalPages === 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="px-3 text-sm font-bold tabular-nums text-slate-700">{page} / {totalPages}</span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages || totalPages === 1}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      <AdjustDialog
        state={adjust}
        onClose={() => setAdjust(null)}
        onSaved={() => { setAdjust(null); refreshAll(); }}
      />
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Subcomponents
// ═══════════════════════════════════════════════════════════════

function StatMini({
  icon: Icon, label, count, bg, fg,
}: {
  icon: any; label: string; count: number; bg: string; fg: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
      <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", bg)}>
        <Icon className={cn("h-5 w-5", fg)} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-lg font-black tabular-nums text-slate-900">{count}</p>
        <p className="text-xs font-bold text-[#667185]">{label}</p>
      </div>
    </div>
  );
}

function UsageRowCard({
  row, onAdjust,
}: {
  row: UsageRow;
  onAdjust: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const user = row.user;

  const overLimitCount = row.meters.filter((m) => m.limitSnapshot > 0 && m.used >= m.limitSnapshot).length;
  const nearingCount = row.meters.filter((m) => {
    if (m.limitSnapshot <= 0) return false;
    const pct = m.used / m.limitSnapshot;
    return pct >= 0.8 && pct < 1;
  }).length;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-all hover:border-slate-300 hover:shadow-md">
      <div className="flex flex-wrap items-center gap-3 p-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0177FB] to-[#0156C7] text-sm font-black text-white shadow-md">
          {(user.name || user.email || "?").charAt(0).toUpperCase()}
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-black text-slate-900">{user.name || "—"}</p>
          <p className="text-xs text-slate-500">{user.email || "—"}</p>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px]">
            <span className="rounded-full bg-slate-100 px-1.5 py-0.5 font-bold text-slate-600">
              {row.meters.length} meter{row.meters.length === 1 ? "" : "s"}
            </span>
            {overLimitCount > 0 && (
              <span className="rounded-full bg-[#FEF3F2] px-1.5 py-0.5 font-black text-[#9E0A05]">
                {overLimitCount} over limit
              </span>
            )}
            {nearingCount > 0 && (
              <span className="rounded-full bg-[#FFF6E5] px-1.5 py-0.5 font-black text-[#B54708]">
                {nearingCount} nearing limit
              </span>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <Button size="sm" variant="outline" onClick={onAdjust} className="h-9 rounded-lg">
            <Edit3 className="mr-1 h-3.5 w-3.5" /> Adjust
          </Button>
          <button
            onClick={() => setExpanded((v) => !v)}
            className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-slate-100 bg-slate-50/50 p-4">
          <div className="grid gap-2 sm:grid-cols-2">
            {row.meters.map((m) => {
              const unlimited = m.limitSnapshot === 0;
              const pct = unlimited ? 0 : Math.min(100, (m.used / m.limitSnapshot) * 100);
              const over = !unlimited && m.used >= m.limitSnapshot;
              const nearing = !unlimited && pct >= 80 && !over;

              return (
                <div key={m.featureKey} className="rounded-lg border border-slate-200 bg-white p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-mono text-[11px] font-black text-slate-700">{m.featureKey}</p>
                    {unlimited ? (
                      <span className="rounded-full bg-[#E7F6EC] px-1.5 py-0.5 text-[9px] font-black uppercase text-[#036B26]">
                        Unlimited
                      </span>
                    ) : (
                      <span className={cn(
                        "rounded-full px-1.5 py-0.5 text-[9px] font-black uppercase",
                        over ? "bg-[#FEF3F2] text-[#9E0A05]" :
                        nearing ? "bg-[#FFF6E5] text-[#B54708]" :
                        "bg-slate-100 text-slate-600"
                      )}>
                        {over ? "Over" : nearing ? "Nearing" : "OK"}
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-sm font-black tabular-nums text-slate-900">
                    {m.used}
                    {!unlimited && <span className="text-xs text-slate-400"> / {m.limitSnapshot}</span>}
                  </p>

                  {!unlimited && (
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={cn(
                          "h-full rounded-full",
                          over ? "bg-[#9E0A05]" :
                          nearing ? "bg-[#FF7E02]" :
                          "bg-[#0177FB]"
                        )}
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function UsageSkeleton() {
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
        <p className="text-xs font-bold text-[#EB5017]">Loading usage…</p>
      </div>
      <div className="admin-shimmer h-28 rounded-2xl" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[1,2,3,4].map(i => <div key={i} className="admin-shimmer h-20 rounded-2xl" />)}
      </div>
      <div className="admin-shimmer h-14 rounded-2xl" />
      <div className="space-y-3">
        {[1,2,3].map(i => <div key={i} className="admin-shimmer h-24 rounded-2xl" />)}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Adjust dialog
// ═══════════════════════════════════════════════════════════════

function AdjustDialog({
  state, onClose, onSaved,
}: {
  state: AdjustDialogState;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [values, setValues] = useState<Record<string, number>>({});
  // ⭐ FIX: removed unused `saving` / `setSaving` — savingKey already tracks
  // per-row progress; `saving` was declared but never read.
  const [error, setError] = useState<string | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);

  useEffect(() => {
    if (state) {
      const init: Record<string, number> = {};
      state.meters.forEach((m) => { init[m.featureKey] = m.used; });
      setValues(init);
      setError(null);
    }
  }, [state]);

  const handleSave = async (featureKey: string) => {
    if (!state) return;
    setSavingKey(featureKey);
    setError(null);
    try {
      await api.post(`/admin/usage/${state.userId}/adjust`, {
        featureKey,
        used: values[featureKey] ?? 0,
      });
      toast.success(`Adjusted ${featureKey}`);
      onSaved();
    } catch (e: any) {
      setError(e?.response?.data?.message || "Failed to adjust");
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <Dialog open={!!state} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-lg font-black text-slate-900">Adjust usage</DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Override the consumed count for {state?.userName}. Use this for support tickets, contests, or refunds.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          {state?.meters.map((m) => (
            <div key={m.featureKey} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white p-2.5">
              <div className="min-w-0 flex-1">
                <p className="font-mono text-xs font-black text-slate-900">{m.featureKey}</p>
                <p className="text-[10px] text-slate-500">
                  {m.limitSnapshot > 0 ? `Limit: ${m.limitSnapshot}` : "Unlimited"}
                </p>
              </div>
              <Input
                type="number"
                min={0}
                value={values[m.featureKey] ?? 0}
                onChange={(e) => setValues((prev) => ({ ...prev, [m.featureKey]: Number(e.target.value) }))}
                className="h-8 w-24 rounded-md text-right text-xs tabular-nums"
                disabled={savingKey === m.featureKey}
              />
              <Button
                size="sm"
                onClick={() => handleSave(m.featureKey)}
                disabled={savingKey === m.featureKey}
                className="h-8 rounded-md bg-[#EB5017] px-3 text-xs font-bold text-white hover:bg-[#D94512]"
              >
                {savingKey === m.featureKey ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Save"}
              </Button>
            </div>
          ))}
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-[#FEE4E2] bg-[#FEF3F2] p-2.5 text-xs text-[#9E0A05]">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span className="font-bold">{error}</span>
          </div>
        )}

        <div className="flex justify-end pt-2">
          <Button variant="outline" className="rounded-lg" onClick={onClose}>Close</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}