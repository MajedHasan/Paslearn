// app/admin/addons/page.tsx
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
  Puzzle, Plus, Search, Loader2, RefreshCw, AlertCircle, CheckCircle2,
  Edit3, Trash2, Star, Sparkles, Package, Info,
} from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/api";
import { cn } from "@/lib/utils";
import { FeatureValueGrid, type FeatureDef } from "../features/_components/feature-grid";

// ═══════════════════════════════════════════════════════════════
// Types
// ═══════════════════════════════════════════════════════════════

interface Addon {
  _id: string;
  name: string;
  slug: string;
  description: string;
  icon?: string;
  badge?: string;
  price: {
    amount: number;
    currency: string;
    billingCycle: "monthly" | "yearly" | "lifetime" | "one_time";
  };
  isActive: boolean;
  isFeatured: boolean;
  sortOrder: number;
  featureValues: Record<string, boolean | number | string>;
  minPlanTier?: string;
  applicableTo: Array<"teacher" | "student" | "affiliate" | "all">;
  maxPurchases: number;
  createdAt: string;
  updatedAt: string;
}

type DialogState =
  | { mode: "create" }
  | { mode: "edit"; addon: Addon }
  | { mode: "delete"; addon: Addon }
  | null;

const CURRENCIES = ["USD", "EUR", "GBP", "CAD", "AUD", "INR"];
const BILLING_CYCLES: { value: "monthly" | "yearly" | "lifetime" | "one_time"; label: string }[] = [
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
  { value: "one_time", label: "One-time" },
  { value: "lifetime", label: "Lifetime" },
];
const AUDIENCES: { value: "teacher" | "student" | "affiliate" | "all"; label: string }[] = [
  { value: "teacher", label: "Teachers" },
  { value: "student", label: "Students" },
  { value: "affiliate", label: "Affiliates" },
  { value: "all", label: "All roles" },
];
const PLAN_TIERS = [
  { value: "free_trial", label: "Free trial" },
  { value: "starter", label: "Starter" },
  { value: "pro", label: "Pro" },
  { value: "business", label: "Business" },
];

// ═══════════════════════════════════════════════════════════════
// Page
// ═══════════════════════════════════════════════════════════════

export default function AdminAddonsPage() {
  const [addons, setAddons] = useState<Addon[]>([]);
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
      const [addonsRes, featuresRes] = await Promise.all([
        api.get("/admin/addons", { headers: { "Cache-Control": "no-store" } }),
        api.get("/admin/features", { headers: { "Cache-Control": "no-store" } }),
      ]);
      setAddons(addonsRes.data.data || []);
      setFeatures((featuresRes.data.data || []).filter((f: FeatureDef) => f.isActive));
    } catch (e: any) {
      if (!silent) setError(e?.response?.data?.message || "Failed to load addons");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [refreshKey]);

  useEffect(() => { load(); }, [load]);

  const refreshAll = () => setRefreshKey((k) => k + 1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return addons.filter((a) => {
      if (q && !a.name.toLowerCase().includes(q) && !a.slug.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [addons, search]);

  const stats = useMemo(() => ({
    total: addons.length,
    active: addons.filter((a) => a.isActive).length,
    featured: addons.filter((a) => a.isFeatured).length,
    features: features.length,
  }), [addons, features]);

  const handleToggle = async (addon: Addon) => {
    try {
      await api.patch(`/admin/addons/${addon._id}/toggle`);
      toast.success(`Addon ${addon.isActive ? "deactivated" : "activated"}`);
      refreshAll();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to toggle");
    }
  };

  if (loading) return <AddonsSkeleton />;

  if (error) {
    return (
      <div className="flex flex-col items-center py-24 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FEF3F2] to-[#FEE4E2] shadow-lg">
          <AlertCircle className="h-8 w-8 text-[#9E0A05]" />
        </div>
        <h2 className="mt-5 text-xl font-black tracking-tight text-slate-900">Couldn&apos;t load addons</h2>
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

      {/* HERO */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#EB5017] via-[#D94512] to-[#B33A0F] p-6 shadow-lg sm:p-8">
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-yellow-400/20 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 text-white shadow-lg backdrop-blur">
              <Puzzle className="h-8 w-8" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-white/70">Billing</p>
              <h1 className="mt-0.5 text-2xl font-black tracking-tight text-white sm:text-3xl">Addons</h1>
              <p className="mt-1 text-xs text-white/80">
                Extra capabilities teachers can purchase on top of their plan.
              </p>
            </div>
          </div>
          <Button
            onClick={() => setDialog({ mode: "create" })}
            className="h-11 rounded-lg bg-white font-bold text-[#EB5017] shadow-md hover:bg-white/90"
          >
            <Plus className="mr-1.5 h-4 w-4" /> New addon
          </Button>
        </div>
      </div>

      {/* STATS */}
      <div>
        <p className="mb-2 text-[10px] font-black uppercase tracking-widest text-[#EB5017]">Overview</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatMini icon={Puzzle} label="Total addons" count={stats.total} bg="bg-slate-100" fg="text-slate-600" />
          <StatMini icon={CheckCircle2} label="Active" count={stats.active} bg="bg-[#E7F6EC]" fg="text-[#036B26]" />
          <StatMini icon={Star} label="Featured" count={stats.featured} bg="bg-[#FFF6E5]" fg="text-[#B54708]" />
          <StatMini icon={Sparkles} label="Available features" count={stats.features} bg="bg-[#F4F3FF]" fg="text-[#5925DC]" />
        </div>
      </div>

      {/* SEARCH */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search addons…" className="h-10 rounded-lg pl-9" />
        </div>
      </div>

      {/* LIST */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white py-16 text-center shadow-sm">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FEE9DE] to-[#FFD5A8] shadow-lg">
            <Puzzle className="h-8 w-8 text-[#EB5017]" />
          </div>
          <h3 className="mt-4 text-lg font-black text-slate-900">
            {search ? "No addons match your search" : "No addons yet"}
          </h3>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            {search ? "Try a different search term." : "Create your first addon to start selling extras."}
          </p>
          {!search && (
            <Button onClick={() => setDialog({ mode: "create" })} className="mt-4 h-10 rounded-lg bg-[#EB5017] font-bold text-white shadow-md shadow-[#EB5017]/25 hover:bg-[#D94512]">
              <Plus className="mr-1.5 h-4 w-4" /> New addon
            </Button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((a) => (
            <AddonCard
              key={a._id}
              addon={a}
              onEdit={() => setDialog({ mode: "edit", addon: a })}
              onToggle={() => handleToggle(a)}
              onDelete={() => setDialog({ mode: "delete", addon: a })}
            />
          ))}
        </div>
      )}

      {/* DIALOGS */}
      <AddonModal
        state={dialog}
        features={features}
        onClose={() => setDialog(null)}
        onSaved={() => { setDialog(null); refreshAll(); }}
      />
      <DeleteAddonModal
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

function AddonCard({
  addon, onEdit, onToggle, onDelete,
}: {
  addon: Addon;
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const featurePills = Object.entries(addon.featureValues || {})
    .filter(([, v]) => v === true || (typeof v === "number" && v > 0) || (typeof v === "string" && v))
    .slice(0, 4);

  const cycleLabel =
    addon.price.billingCycle === "monthly" ? "mo" :
    addon.price.billingCycle === "yearly" ? "yr" :
    addon.price.billingCycle === "one_time" ? "once" : "life";

  return (
    <div className={cn(
      "flex flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg",
      addon.isActive ? "border-slate-200/80" : "border-slate-300 bg-slate-50/50"
    )}>
      <div className="relative border-b border-slate-100 bg-gradient-to-br from-white to-slate-50/80 px-5 py-4">
        {addon.isFeatured && (
          <span className="absolute right-4 top-4 inline-flex items-center gap-0.5 rounded-full bg-[#FF7E02] px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-white shadow-sm">
            <Star className="h-2.5 w-2.5 fill-white" /> Featured
          </span>
        )}
        <div className="flex items-center gap-2">
          <Package className="h-4 w-4 text-[#EB5017]" />
          <p className="text-lg font-black text-slate-900">{addon.name}</p>
          <span className={cn(
            "rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wider",
            addon.isActive ? "bg-[#E7F6EC] text-[#036B26]" : "bg-slate-200 text-slate-600"
          )}>
            {addon.isActive ? "Active" : "Inactive"}
          </span>
        </div>
        <p className="font-mono text-[10px] text-slate-400">{addon.slug}</p>
      </div>

      <div className="flex-1 p-5">
        <div className="flex items-baseline gap-1">
          <span className="text-2xl font-black tabular-nums text-slate-900">
            {addon.price.amount === 0 ? "Free" : `${addon.price.currency} ${addon.price.amount.toFixed(2)}`}
          </span>
          {addon.price.amount > 0 && (
            <span className="text-xs font-bold text-slate-500">/{cycleLabel}</span>
          )}
        </div>

        {addon.description && (
          <p className="mt-2 line-clamp-2 text-xs text-slate-600">{addon.description}</p>
        )}

        <div className="mt-3 flex flex-wrap gap-1">
          {addon.applicableTo.map((a) => (
            <span key={a} className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold capitalize text-slate-600">
              {a === "all" ? "All roles" : a}
            </span>
          ))}
          {addon.maxPurchases > 0 && (
            <span className="rounded-full bg-[#FFF6E5] px-1.5 py-0.5 text-[9px] font-bold text-[#B54708]">
              Max {addon.maxPurchases}/user
            </span>
          )}
          {addon.minPlanTier && (
            <span className="rounded-full bg-[#0177FB]/10 px-1.5 py-0.5 text-[9px] font-bold text-[#0177FB]">
              Min: {addon.minPlanTier.replace("_", " ")}
            </span>
          )}
        </div>

        {featurePills.length > 0 && (
          <div className="mt-3 border-t border-slate-100 pt-3">
            <p className="text-[9px] font-black uppercase tracking-wider text-slate-400">Grants</p>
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
          {addon.isActive ? "Deactivate" : "Activate"}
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

function AddonsSkeleton() {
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
        <p className="text-xs font-bold text-[#EB5017]">Loading addons…</p>
      </div>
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
// Addon modal
// ═══════════════════════════════════════════════════════════════

function AddonModal({
  state, features, onClose, onSaved,
}: {
  state: DialogState;
  features: FeatureDef[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const isOpen = state?.mode === "create" || state?.mode === "edit";
  const editing = state?.mode === "edit" ? state.addon : null;

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState("");
  const [badge, setBadge] = useState("");
  const [amount, setAmount] = useState(0);
  const [currency, setCurrency] = useState("USD");
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly" | "lifetime" | "one_time">("monthly");
  const [isActive, setIsActive] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [sortOrder, setSortOrder] = useState(0);
  const [minPlanTier, setMinPlanTier] = useState<string>("");
  const [maxPurchases, setMaxPurchases] = useState(0);
  const [applicableTo, setApplicableTo] = useState<("teacher" | "student" | "affiliate" | "all")[]>(["teacher"]);
  const [featureValues, setFeatureValues] = useState<Record<string, boolean | number | string>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (state?.mode === "create") {
      setName(""); setSlug(""); setDescription(""); setIcon(""); setBadge("");
      setAmount(0); setCurrency("USD"); setBillingCycle("monthly");
      setIsActive(true); setIsFeatured(false); setSortOrder(0);
      setMinPlanTier(""); setMaxPurchases(0);
      setApplicableTo(["teacher"]);
      const initial: Record<string, boolean | number | string> = {};
      for (const f of features) initial[f.key] = f.defaultValue;
      setFeatureValues(initial);
      setError(null);
    } else if (state?.mode === "edit") {
      const a = state.addon;
      setName(a.name); setSlug(a.slug); setDescription(a.description || "");
      setIcon(a.icon || ""); setBadge(a.badge || "");
      setAmount(a.price.amount); setCurrency(a.price.currency); setBillingCycle(a.price.billingCycle);
      setIsActive(a.isActive); setIsFeatured(a.isFeatured); setSortOrder(a.sortOrder);
      setMinPlanTier(a.minPlanTier || ""); setMaxPurchases(a.maxPurchases || 0);
      setApplicableTo(a.applicableTo);
      const merged: Record<string, boolean | number | string> = {};
      for (const f of features) {
        merged[f.key] = a.featureValues?.[f.key] !== undefined ? a.featureValues[f.key] : f.defaultValue;
      }
      for (const [k, v] of Object.entries(a.featureValues || {})) {
        if (merged[k] === undefined) merged[k] = v;
      }
      setFeatureValues(merged);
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
      minPlanTier: minPlanTier || undefined,
      maxPurchases: Number(maxPurchases) || 0,
      applicableTo,
      featureValues,
    };

    setSaving(true);
    try {
      if (state?.mode === "edit") {
        await api.patch(`/admin/addons/${state.addon._id}`, payload);
        toast.success("Addon updated");
      } else {
        await api.post("/admin/addons", payload);
        toast.success("Addon created");
      }
      onSaved();
    } catch (e: any) {
      const msg = e?.response?.data?.message || "Failed to save addon";
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="text-lg font-black text-slate-900">
            {editing ? "Edit addon" : "New addon"}
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Addons are stackable purchases that grant extra features on top of a plan.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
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
                <Input value={badge} onChange={(e) => setBadge(e.target.value)} placeholder="Best value" disabled={saving} className="mt-1.5 rounded-lg" />
              </div>
              <div>
                <Label>Icon URL</Label>
                <Input value={icon} onChange={(e) => setIcon(e.target.value)} disabled={saving} className="mt-1.5 rounded-lg" />
              </div>
            </div>
          </div>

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

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="mb-3 text-xs font-black uppercase tracking-wider text-slate-700">Purchase rules</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Max purchases per user</Label>
                <Input type="number" min={0} value={maxPurchases} onChange={(e) => setMaxPurchases(Number(e.target.value))} disabled={saving} className="mt-1.5 rounded-lg" />
                <p className="mt-1 text-[10px] text-slate-400">0 = unlimited</p>
              </div>
              <div>
                <Label>Minimum plan tier</Label>
                <Select value={minPlanTier || "none"} onValueChange={(v) => setMinPlanTier(v === "none" ? "" : v)} disabled={saving}>
                  <SelectTrigger className="mt-1.5 rounded-lg"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No minimum</SelectItem>
                    {PLAN_TIERS.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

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

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="mb-3 text-xs font-black uppercase tracking-wider text-slate-700">Display</p>
            <div className="space-y-2">
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 p-2.5">
                <div>
                  <p className="text-xs font-bold text-slate-900">Active</p>
                  <p className="text-[10px] text-slate-500">Inactive addons are hidden from teachers</p>
                </div>
                <Switch checked={isActive} onCheckedChange={setIsActive} disabled={saving} />
              </label>
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 p-2.5">
                <div>
                  <p className="text-xs font-bold text-slate-900">Featured</p>
                  <p className="text-[10px] text-slate-500">Highlighted in the addon marketplace</p>
                </div>
                <Switch checked={isFeatured} onCheckedChange={setIsFeatured} disabled={saving} />
              </label>
              <div>
                <Label>Sort order</Label>
                <Input type="number" value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} disabled={saving} className="mt-1.5 rounded-lg" />
              </div>
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <div>
                <p className="text-sm font-black text-slate-900">Features granted</p>
                <p className="text-[11px] text-slate-500">What this addon adds on top of the plan</p>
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
              {saving ? <><Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> Saving…</> : <><CheckCircle2 className="mr-1.5 h-4 w-4" /> Save addon</>}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function DeleteAddonModal({
  state, onClose, onDeleted,
}: {
  state: DialogState;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const addon = state?.mode === "delete" ? state.addon : null;
  const [deleting, setDeleting] = useState(false);

  const submit = async () => {
    if (!addon) return;
    setDeleting(true);
    try {
      await api.delete(`/admin/addons/${addon._id}`);
      toast.success("Addon deleted");
      onDeleted();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to delete");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Dialog open={!!addon} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-black text-slate-900">
            <Trash2 className="h-5 w-5 text-[#9E0A05]" />
            Delete &ldquo;{addon?.name}&rdquo;?
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            This permanently removes the addon. Existing purchases keep their snapshot.
          </DialogDescription>
        </DialogHeader>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" className="rounded-lg" onClick={onClose} disabled={deleting}>Cancel</Button>
          <Button className="rounded-lg bg-[#9E0A05] font-bold text-white shadow-md hover:bg-[#7A0704]" onClick={submit} disabled={deleting}>
            {deleting ? <><Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> Deleting…</> : <><Trash2 className="mr-1.5 h-4 w-4" /> Delete addon</>}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}