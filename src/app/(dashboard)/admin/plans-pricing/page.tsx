// app/admin/plans/page.tsx
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Wallet, Plus, Search, Loader2, RefreshCw, AlertCircle, CheckCircle2,
  Edit3, Trash2, Star, Sparkles, Crown, Percent, Info,
} from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/api";
import { cn } from "@/lib/utils";
import { FeatureValueGrid, type FeatureDef } from "./features/_components/feature-grid";

// ═══════════════════════════════════════════════════════════════
// Types
// ═══════════════════════════════════════════════════════════════

interface CommissionPolicy {
  enabled: boolean;
  type: "one_time" | "recurring";
  valueType: "percent" | "flat";
  value: number;
  duration: "lifetime" | "fixed_months";
  durationMonths?: number;
}

interface Plan {
  _id: string;
  name: string;
  slug: string;
  description: string;
  icon?: string;
  badge?: string;
  ctaText?: string;
  ctaUrl?: string;
  price: {
    amount: number;
    currency: string;
    billingCycle: "monthly" | "yearly" | "lifetime";
  };
  isActive: boolean;
  isFeatured: boolean;
  sortOrder: number;
  featureValues: Record<string, boolean | number | string>;
  commissionPolicy?: CommissionPolicy;
  applicableTo: Array<"teacher" | "student" | "affiliate" | "all">;
  createdAt: string;
  updatedAt: string;
}

type DialogState =
  | { mode: "create" }
  | { mode: "edit"; plan: Plan }
  | { mode: "delete"; plan: Plan }
  | null;

const CURRENCIES = ["USD", "EUR", "GBP", "CAD", "AUD", "INR"];
const BILLING_CYCLES: { value: "monthly" | "yearly" | "lifetime"; label: string }[] = [
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
  { value: "lifetime", label: "Lifetime" },
];
const AUDIENCES: { value: "teacher" | "student" | "affiliate" | "all"; label: string }[] = [
  { value: "teacher", label: "Teachers" },
  { value: "student", label: "Students" },
  { value: "affiliate", label: "Affiliates" },
  { value: "all", label: "All roles" },
];

// ═══════════════════════════════════════════════════════════════
// Money formatter
// ═══════════════════════════════════════════════════════════════

function money(n: number, currency = "USD") {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(n || 0);
  } catch {
    return `${currency} ${(n || 0).toFixed(2)}`;
  }
}

// ═══════════════════════════════════════════════════════════════
// Page
// ═══════════════════════════════════════════════════════════════

export default function AdminPlansPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [features, setFeatures] = useState<FeatureDef[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [dialog, setDialog] = useState<DialogState>(null);

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true); else setLoading(true);
    setError(null);
    try {
      const [plansRes, featuresRes] = await Promise.all([
        api.get("/plans/admin", { headers: { "Cache-Control": "no-store" } }),
        api.get("/admin/features", { headers: { "Cache-Control": "no-store" } }),
      ]);
      setPlans(plansRes.data.data || []);
      setFeatures((featuresRes.data.data || []).filter((f: FeatureDef) => f.isActive));
    } catch (e: any) {
      if (!silent) setError(e?.response?.data?.message || "Failed to load plans");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [refreshKey]);

  useEffect(() => { load(); }, [load]);

  const refreshAll = () => setRefreshKey((k) => k + 1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return plans.filter((p) => {
      if (q && !p.name.toLowerCase().includes(q) && !p.slug.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [plans, search]);

  const stats = useMemo(() => ({
    total: plans.length,
    active: plans.filter((p) => p.isActive).length,
    featured: plans.filter((p) => p.isFeatured).length,
    features: features.length,
  }), [plans, features]);

  const handleToggle = async (plan: Plan) => {
    try {
      await api.patch(`/plans/admin/${plan._id}/toggle`);
      toast.success(`Plan ${plan.isActive ? "deactivated" : "activated"}`);
      refreshAll();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to toggle");
    }
  };

  if (loading) return <PlansSkeleton />;

  if (error) {
    return (
      <div className="flex flex-col items-center py-24 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FEF3F2] to-[#FEE4E2] shadow-lg">
          <AlertCircle className="h-8 w-8 text-[#9E0A05]" />
        </div>
        <h2 className="mt-5 text-xl font-black tracking-tight text-slate-900">Couldn&apos;t load plans</h2>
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
              <Crown className="h-8 w-8" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-white/70">Billing</p>
              <h1 className="mt-0.5 text-2xl font-black tracking-tight text-white sm:text-3xl">Plans &amp; pricing</h1>
              <p className="mt-1 text-xs text-white/80">
                Configure every plan and its feature access. {features.length} active features available.
              </p>
            </div>
          </div>
          <Button
            onClick={() => setDialog({ mode: "create" })}
            className="h-11 rounded-lg bg-white font-bold text-[#EB5017] shadow-md hover:bg-white/90"
          >
            <Plus className="mr-1.5 h-4 w-4" /> New plan
          </Button>
        </div>
      </div>

      <div>
        <p className="mb-2 text-[10px] font-black uppercase tracking-widest text-[#EB5017]">Overview</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatMini icon={Wallet} label="Total plans" count={stats.total} bg="bg-slate-100" fg="text-slate-600" />
          <StatMini icon={CheckCircle2} label="Active" count={stats.active} bg="bg-[#E7F6EC]" fg="text-[#036B26]" />
          <StatMini icon={Star} label="Featured" count={stats.featured} bg="bg-[#FFF6E5]" fg="text-[#B54708]" />
          <StatMini icon={Sparkles} label="Available features" count={stats.features} bg="bg-[#F4F3FF]" fg="text-[#5925DC]" />
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search plans…" className="h-10 rounded-lg pl-9" />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white py-16 text-center shadow-sm">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FEE9DE] to-[#FFD5A8] shadow-lg">
            <Crown className="h-8 w-8 text-[#EB5017]" />
          </div>
          <h3 className="mt-4 text-lg font-black text-slate-900">
            {search ? "No plans match your search" : "No plans yet"}
          </h3>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            {search ? "Try a different search term." : "Create your first plan to start selling subscriptions."}
          </p>
          {!search && (
            <Button onClick={() => setDialog({ mode: "create" })} className="mt-4 h-10 rounded-lg bg-[#EB5017] font-bold text-white shadow-md shadow-[#EB5017]/25 hover:bg-[#D94512]">
              <Plus className="mr-1.5 h-4 w-4" /> New plan
            </Button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((p) => (
            <PlanCard
              key={p._id}
              plan={p}
              onEdit={() => setDialog({ mode: "edit", plan: p })}
              onToggle={() => handleToggle(p)}
              onDelete={() => setDialog({ mode: "delete", plan: p })}
            />
          ))}
        </div>
      )}

      <PlanModal
        state={dialog}
        features={features}
        onClose={() => setDialog(null)}
        onSaved={() => { setDialog(null); refreshAll(); }}
      />
      <DeletePlanModal
        state={dialog}
        onClose={() => setDialog(null)}
        onDeleted={() => { setDialog(null); refreshAll(); }}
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

function PlanCard({
  plan, onEdit, onToggle, onDelete,
}: {
  plan: Plan;
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const featurePills = Object.entries(plan.featureValues || {})
    .filter(([, v]) => v === true || (typeof v === "number" && v > 0) || (typeof v === "string" && v))
    .slice(0, 4);

  const commission = plan.commissionPolicy;

  return (
    <div className={cn(
      "flex flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg",
      plan.isActive ? "border-slate-200/80" : "border-slate-300 bg-slate-50/50"
    )}>
      <div className="relative border-b border-slate-100 bg-gradient-to-br from-white to-slate-50/80 px-5 py-4">
        {plan.isFeatured && (
          <span className="absolute right-4 top-4 inline-flex items-center gap-0.5 rounded-full bg-[#FF7E02] px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-white shadow-sm">
            <Star className="h-2.5 w-2.5 fill-white" /> Featured
          </span>
        )}
        <div className="flex items-center gap-2">
          <p className="text-lg font-black text-slate-900">{plan.name}</p>
          <span className={cn(
            "rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wider",
            plan.isActive ? "bg-[#E7F6EC] text-[#036B26]" : "bg-slate-200 text-slate-600"
          )}>
            {plan.isActive ? "Active" : "Inactive"}
          </span>
        </div>
        <p className="font-mono text-[10px] text-slate-400">{plan.slug}</p>
        {plan.badge && (
          <span className="mt-1 inline-block rounded-md bg-[#0177FB]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#0177FB]">
            {plan.badge}
          </span>
        )}
      </div>

      <div className="flex-1 p-5">
        <div className="flex items-baseline gap-1">
          <span className="text-2xl font-black tabular-nums text-slate-900">
            {plan.price.amount === 0 ? "Free" : `${plan.price.currency} ${plan.price.amount.toFixed(2)}`}
          </span>
          {plan.price.amount > 0 && (
            <span className="text-xs font-bold text-slate-500">
              /{plan.price.billingCycle === "monthly" ? "mo" : plan.price.billingCycle === "yearly" ? "yr" : "once"}
            </span>
          )}
        </div>

        {plan.description && (
          <p className="mt-2 line-clamp-2 text-xs text-slate-600">{plan.description}</p>
        )}

        <div className="mt-3 flex flex-wrap gap-1">
          {plan.applicableTo.map((a) => (
            <span key={a} className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold capitalize text-slate-600">
              {a === "all" ? "All roles" : a}
            </span>
          ))}
          {commission?.enabled && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-[#F4F3FF] px-1.5 py-0.5 text-[9px] font-black text-[#5925DC]">
              <Percent className="h-2.5 w-2.5" />
              {commission.valueType === "percent" ? `${commission.value}%` : `${commission.value}`}
              {commission.type === "recurring" ? " rec." : " once"}
            </span>
          )}
        </div>

        {featurePills.length > 0 && (
          <div className="mt-3 border-t border-slate-100 pt-3">
            <p className="text-[9px] font-black uppercase tracking-wider text-slate-400">Included</p>
            <div className="mt-1 flex flex-wrap gap-1">
              {featurePills.map(([k, v]) => (
                <span key={k} className="rounded-md bg-[#E7F6EC] px-1.5 py-0.5 text-[9px] font-bold text-[#036B26]">
                  {k}={typeof v === "boolean" ? "✓" : String(v)}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center gap-1 border-t border-slate-100 bg-slate-50/50 px-3 py-2">
        <Button size="sm" variant="ghost" onClick={onToggle} className="h-8 rounded-lg">
          {plan.isActive ? "Deactivate" : "Activate"}
        </Button>
        <div className="flex-1" />
        <Button size="sm" variant="outline" onClick={onEdit} className="h-8 rounded-lg">
          <Edit3 className="mr-1 h-3.5 w-3.5" /> Edit
        </Button>
        <Button size="sm" variant="outline" onClick={onDelete} className="h-8 rounded-lg border-[#FEE4E2] text-[#9E0A05] hover:bg-[#FEF3F2]">
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}

function PlansSkeleton() {
  return (
    <div className="flex flex-col gap-5 py-2">
      <style jsx>{`
        @keyframes adminShimmer { 0%{background-position:-1000px 0} 100%{background-position:1000px 0} }
        .admin-shimmer { background: linear-gradient(90deg,#FEE9DE 0%,#FFF5EE 50%,#FEE9DE 100%); background-size: 1000px 100%; animation: adminShimmer 2s infinite linear; }
      `}</style>
      <div className="admin-shimmer h-28 rounded-2xl" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => <div key={i} className="admin-shimmer h-20 rounded-2xl" />)}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[1, 2, 3].map((i) => <div key={i} className="admin-shimmer h-80 rounded-2xl" />)}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Plan modal
// ═══════════════════════════════════════════════════════════════

function PlanModal({
  state, features, onClose, onSaved,
}: {
  state: DialogState;
  features: FeatureDef[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const isOpen = state?.mode === "create" || state?.mode === "edit";
  const editing = state?.mode === "edit" ? state.plan : null;

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState("");
  const [badge, setBadge] = useState("");
  const [amount, setAmount] = useState(0);
  const [currency, setCurrency] = useState("USD");
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly" | "lifetime">("monthly");
  const [isActive, setIsActive] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [sortOrder, setSortOrder] = useState(0);
  const [applicableTo, setApplicableTo] = useState<("teacher" | "student" | "affiliate" | "all")[]>(["teacher"]);
  const [featureValues, setFeatureValues] = useState<Record<string, boolean | number | string>>({});

  // ⭐ Commission policy state
  const [commissionEnabled, setCommissionEnabled] = useState(false);
  const [commissionType, setCommissionType] = useState<"one_time" | "recurring">("one_time");
  const [commissionValueType, setCommissionValueType] = useState<"percent" | "flat">("percent");
  const [commissionValue, setCommissionValue] = useState(0);
  const [commissionDuration, setCommissionDuration] = useState<"lifetime" | "fixed_months">("lifetime");
  const [commissionDurationMonths, setCommissionDurationMonths] = useState(3);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (state?.mode === "create") {
      setName(""); setSlug(""); setDescription(""); setIcon(""); setBadge("");
      setAmount(0); setCurrency("USD"); setBillingCycle("monthly");
      setIsActive(true); setIsFeatured(false); setSortOrder(0);
      setApplicableTo(["teacher"]);
      const initial: Record<string, boolean | number | string> = {};
      for (const f of features) initial[f.key] = f.defaultValue;
      setFeatureValues(initial);
      // Commission defaults
      setCommissionEnabled(false);
      setCommissionType("one_time");
      setCommissionValueType("percent");
      setCommissionValue(0);
      setCommissionDuration("lifetime");
      setCommissionDurationMonths(3);
      setError(null);
    } else if (state?.mode === "edit") {
      const p = state.plan;
      setName(p.name); setSlug(p.slug); setDescription(p.description || "");
      setIcon(p.icon || ""); setBadge(p.badge || "");
      setAmount(p.price.amount); setCurrency(p.price.currency); setBillingCycle(p.price.billingCycle);
      setIsActive(p.isActive); setIsFeatured(p.isFeatured); setSortOrder(p.sortOrder);
      setApplicableTo(p.applicableTo);
      const merged: Record<string, boolean | number | string> = {};
      for (const f of features) {
        merged[f.key] = p.featureValues?.[f.key] !== undefined ? p.featureValues[f.key] : f.defaultValue;
      }
      for (const [k, v] of Object.entries(p.featureValues || {})) {
        if (merged[k] === undefined) merged[k] = v;
      }
      setFeatureValues(merged);
      // Commission
      const cp = p.commissionPolicy;
      setCommissionEnabled(!!cp?.enabled);
      setCommissionType(cp?.type || "one_time");
      setCommissionValueType(cp?.valueType || "percent");
      setCommissionValue(cp?.value || 0);
      setCommissionDuration(cp?.duration || "lifetime");
      setCommissionDurationMonths(cp?.durationMonths || 3);
      setError(null);
    }
  }, [state, features]);

  const toggleAudience = (a: typeof applicableTo[number]) => {
    setApplicableTo((prev) => {
      const has = prev.includes(a);
      const next = has ? prev.filter((x) => x !== a) : [...prev, a];
      return next.length === 0 ? prev : next;
    });
  };

  const submit = async () => {
    setError(null);
    if (!name.trim()) return setError("Name is required");
    if (!slug.trim()) return setError("Slug is required");
    if (!/^[a-z0-9-]+$/.test(slug)) return setError("Slug must be lowercase letters, numbers, and hyphens");
    if (amount < 0) return setError("Price cannot be negative");
    if (applicableTo.length === 0) return setError("Select at least one audience");
    if (commissionEnabled) {
      if (commissionValue < 0) return setError("Commission value cannot be negative");
      if (commissionValueType === "percent" && commissionValue > 100) {
        return setError("Commission percent cannot exceed 100%");
      }
      if (commissionType === "recurring" && commissionDuration === "fixed_months") {
        if (commissionDurationMonths < 1 || commissionDurationMonths > 60) {
          return setError("Fixed duration must be between 1 and 60 months");
        }
      }
    }

    const payload = {
      name: name.trim(),
      slug: slug.trim(),
      description: description.trim(),
      icon: icon.trim() || undefined,
      badge: badge.trim() || undefined,
      price: { amount: Number(amount), currency, billingCycle },
      isActive,
      isFeatured,
      sortOrder: Number(sortOrder) || 0,
      applicableTo,
      featureValues,
      commissionPolicy: {
        enabled: commissionEnabled,
        type: commissionType,
        valueType: commissionValueType,
        value: Number(commissionValue) || 0,
        duration: commissionDuration,
        durationMonths: commissionType === "recurring" && commissionDuration === "fixed_months"
          ? Number(commissionDurationMonths)
          : undefined,
      },
    };

    setSaving(true);
    try {
      if (state?.mode === "edit") {
        await api.patch(`/plans/admin/${state.plan._id}`, payload);
        toast.success("Plan updated");
      } else {
        await api.post("/plans/admin", payload);
        toast.success("Plan created");
      }
      onSaved();
    } catch (e: any) {
      setError(e?.response?.data?.message || "Failed to save plan");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="text-lg font-black text-slate-900">
            {editing ? "Edit plan" : "New plan"}
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Configure pricing, audience, features, and affiliate commission.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          {/* Basic */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="mb-3 text-xs font-black uppercase tracking-wider text-slate-700">Basic info</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>Name *</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} disabled={saving} className="mt-1.5 rounded-lg" />
              </div>
              <div>
                <Label>Slug *</Label>
                <Input value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} disabled={saving} className="mt-1.5 rounded-lg font-mono text-xs" />
              </div>
            </div>
            <div className="mt-3">
              <Label>Description</Label>
              <Input value={description} onChange={(e) => setDescription(e.target.value)} disabled={saving} className="mt-1.5 rounded-lg" />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <Label>Badge</Label>
                <Input value={badge} onChange={(e) => setBadge(e.target.value)} placeholder="Popular" disabled={saving} className="mt-1.5 rounded-lg" />
              </div>
              <div>
                <Label>Icon URL</Label>
                <Input value={icon} onChange={(e) => setIcon(e.target.value)} placeholder="https://…" disabled={saving} className="mt-1.5 rounded-lg" />
              </div>
            </div>
          </div>

          {/* Pricing */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="mb-3 text-xs font-black uppercase tracking-wider text-slate-700">Pricing</p>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label>Amount</Label>
                <Input type="number" min={0} step="0.01" value={amount} onChange={(e) => setAmount(Number(e.target.value))} disabled={saving} className="mt-1.5 rounded-lg tabular-nums" />
              </div>
              <div>
                <Label>Currency</Label>
                <Select value={currency} onValueChange={setCurrency} disabled={saving}>
                  <SelectTrigger className="mt-1.5 rounded-lg"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CURRENCIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Billing</Label>
                <Select value={billingCycle} onValueChange={(v) => setBillingCycle(v as any)} disabled={saving}>
                  <SelectTrigger className="mt-1.5 rounded-lg"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {BILLING_CYCLES.map((b) => <SelectItem key={b.value} value={b.value}>{b.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Audience */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="mb-3 text-xs font-black uppercase tracking-wider text-slate-700">Audience</p>
            <div className="flex flex-wrap gap-2">
              {AUDIENCES.map((a) => (
                <button
                  key={a.value}
                  type="button"
                  onClick={() => toggleAudience(a.value)}
                  disabled={saving}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-xs font-bold transition",
                    applicableTo.includes(a.value)
                      ? "bg-gradient-to-r from-[#EB5017] to-[#B33A0F] text-white shadow-sm"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  )}
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div>

          {/* Display */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="mb-3 text-xs font-black uppercase tracking-wider text-slate-700">Display</p>
            <div className="space-y-2">
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 p-2.5">
                <div>
                  <p className="text-xs font-bold text-slate-900">Active</p>
                  <p className="text-[10px] text-slate-500">Inactive plans are hidden from public pricing</p>
                </div>
                <Switch checked={isActive} onCheckedChange={setIsActive} disabled={saving} />
              </label>
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 p-2.5">
                <div>
                  <p className="text-xs font-bold text-slate-900">Featured</p>
                  <p className="text-[10px] text-slate-500">Highlighted on the public pricing page</p>
                </div>
                <Switch checked={isFeatured} onCheckedChange={setIsFeatured} disabled={saving} />
              </label>
              <div>
                <Label>Sort order</Label>
                <Input type="number" value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} disabled={saving} className="mt-1.5 rounded-lg" />
              </div>
            </div>
          </div>

          {/* ⭐ Commission policy */}
          <div className="rounded-xl border border-violet-200 bg-violet-50/40 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-violet-800">
                  <Percent className="h-3.5 w-3.5" /> Affiliate commission
                </p>
                <p className="mt-0.5 text-[10px] text-violet-700">
                  What affiliates earn when someone subscribes to this plan via their referral code.
                </p>
              </div>
              <Switch checked={commissionEnabled} onCheckedChange={setCommissionEnabled} disabled={saving} />
            </div>

            {commissionEnabled && (
              <div className="mt-4 space-y-3">
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <Label className="text-[11px]">Payout type</Label>
                    <Select value={commissionType} onValueChange={(v) => setCommissionType(v as any)} disabled={saving}>
                      <SelectTrigger className="mt-1 h-9 rounded-lg"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="one_time">One-time</SelectItem>
                        <SelectItem value="recurring">Recurring</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-[11px]">Value type</Label>
                    <Select value={commissionValueType} onValueChange={(v) => setCommissionValueType(v as any)} disabled={saving}>
                      <SelectTrigger className="mt-1 h-9 rounded-lg"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="percent">Percent (%)</SelectItem>
                        <SelectItem value="flat">Flat</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-[11px]">
                      {commissionValueType === "percent" ? "Percent (%)" : `Amount (${currency})`}
                    </Label>
                    <Input
                      type="number"
                      min={0}
                      step="0.01"
                      value={commissionValue}
                      onChange={(e) => setCommissionValue(Number(e.target.value))}
                      disabled={saving}
                      className="mt-1 h-9 rounded-lg tabular-nums"
                    />
                  </div>
                </div>

                {commissionType === "recurring" && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-[11px]">Duration</Label>
                      <Select value={commissionDuration} onValueChange={(v) => setCommissionDuration(v as any)} disabled={saving}>
                        <SelectTrigger className="mt-1 h-9 rounded-lg"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="lifetime">Every renewal</SelectItem>
                          <SelectItem value="fixed_months">Fixed months</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {commissionDuration === "fixed_months" && (
                      <div>
                        <Label className="text-[11px]">Months</Label>
                        <Input
                          type="number"
                          min={1}
                          max={60}
                          value={commissionDurationMonths}
                          onChange={(e) => setCommissionDurationMonths(Number(e.target.value))}
                          disabled={saving}
                          className="mt-1 h-9 rounded-lg tabular-nums"
                        />
                      </div>
                    )}
                  </div>
                )}

                <div className="rounded-md border border-violet-200 bg-white p-2.5 text-[11px] text-violet-800">
                  <Info className="mr-1 inline h-3 w-3" />
                  {commissionType === "one_time" ? (
                    <>
                      Affiliate earns{" "}
                      <strong>
                        {commissionValueType === "percent"
                          ? `${commissionValue}% of the first payment`
                          : `${money(commissionValue, currency)} per new subscriber`}
                      </strong>
                      . No commission on renewals.
                    </>
                  ) : commissionDuration === "fixed_months" ? (
                    <>
                      Affiliate earns{" "}
                      <strong>
                        {commissionValueType === "percent"
                          ? `${commissionValue}% of the first ${commissionDurationMonths} payment${commissionDurationMonths === 1 ? "" : "s"}`
                          : `${money(commissionValue, currency)} for each of the first ${commissionDurationMonths} payment${commissionDurationMonths === 1 ? "" : "s"}`}
                      </strong>
                      . Then it stops.
                    </>
                  ) : (
                    <>
                      Affiliate earns{" "}
                      <strong>
                        {commissionValueType === "percent"
                          ? `${commissionValue}% of every renewal`
                          : `${money(commissionValue, currency)} per renewal`}
                      </strong>{" "}
                      for as long as the subscriber stays active.
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Feature grid */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <div>
                <p className="text-sm font-black text-slate-900">Features</p>
                <p className="text-[11px] text-slate-500">What this plan unlocks for subscribers</p>
              </div>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-black text-slate-600">
                {features.length} available
              </span>
            </div>
            <FeatureValueGrid
              features={features}
              values={featureValues}
              onChange={(k, v) => setFeatureValues((prev) => ({ ...prev, [k]: v }))}
              disabled={saving}
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-[#FEE4E2] bg-[#FEF3F2] p-2.5 text-xs text-[#9E0A05]">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span className="font-bold">{error}</span>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" className="rounded-lg" onClick={onClose} disabled={saving}>Cancel</Button>
            <Button
              className="rounded-lg bg-gradient-to-r from-[#EB5017] to-[#B33A0F] font-bold text-white shadow-md shadow-[#EB5017]/25 hover:from-[#D94512]"
              onClick={submit}
              disabled={saving}
            >
              {saving ? <><Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> Saving…</> : <><CheckCircle2 className="mr-1.5 h-4 w-4" /> Save plan</>}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ═══════════════════════════════════════════════════════════════
// Delete plan modal
// ═══════════════════════════════════════════════════════════════

function DeletePlanModal({
  state, onClose, onDeleted,
}: {
  state: DialogState;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const plan = state?.mode === "delete" ? state.plan : null;
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!plan) return;
    setDeleting(true);
    setError(null);
    try {
      await api.delete(`/plans/admin/${plan._id}`);
      toast.success("Plan deleted");
      onDeleted();
    } catch (e: any) {
      const msg = e?.response?.data?.message || "Failed to delete";
      setError(msg);
      toast.error(msg);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Dialog open={!!plan} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-black text-slate-900">
            <Trash2 className="h-5 w-5 text-[#9E0A05]" />
            Delete &ldquo;{plan?.name}&rdquo;?
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            This permanently removes the plan. Subscriptions using it must be cancelled first.
          </DialogDescription>
        </DialogHeader>
        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-[#FEE4E2] bg-[#FEF3F2] p-2.5 text-xs text-[#9E0A05]">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span className="font-bold">{error}</span>
          </div>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" className="rounded-lg" onClick={onClose} disabled={deleting}>Cancel</Button>
          <Button className="rounded-lg bg-[#9E0A05] font-bold text-white shadow-md hover:bg-[#7A0704]" onClick={submit} disabled={deleting}>
            {deleting ? <><Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> Deleting…</> : <><Trash2 className="mr-1.5 h-4 w-4" /> Delete plan</>}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}