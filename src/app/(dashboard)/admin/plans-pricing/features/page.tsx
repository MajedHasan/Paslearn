// app/admin/features/page.tsx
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
  Sparkles, Plus, Search, Loader2, RefreshCw, AlertCircle, CheckCircle2,
  Edit3, Trash2, ShieldCheck, ShieldOff, BookOpen, Globe, Megaphone,
  HardDrive, Bot, Zap, Folder, Eye, EyeOff, Lock, Unlock, Info,
} from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/api";
import { cn } from "@/lib/utils";
import type { FeatureDef } from "./_components/feature-grid";

// ═══════════════════════════════════════════════════════════════
// Config
// ═══════════════════════════════════════════════════════════════

const CATEGORIES: { value: string; label: string; icon: any }[] = [
  { value: "content", label: "Content", icon: BookOpen },
  { value: "website", label: "Website", icon: Globe },
  { value: "marketing", label: "Marketing", icon: Megaphone },
  { value: "storage", label: "Storage", icon: HardDrive },
  { value: "ai", label: "AI", icon: Bot },
  { value: "advanced", label: "Advanced", icon: Zap },
  { value: "support", label: "Support", icon: ShieldCheck },
  { value: "custom", label: "Custom", icon: Folder },
];

const CATEGORY_META: Record<string, { label: string; icon: any; color: string }> = {
  content: { label: "Content", icon: BookOpen, color: "bg-[#0177FB]/10 text-[#0177FB]" },
  website: { label: "Website", icon: Globe, color: "bg-violet-100 text-violet-700" },
  marketing: { label: "Marketing", icon: Megaphone, color: "bg-[#FF7E02]/15 text-[#E66400]" },
  storage: { label: "Storage", icon: HardDrive, color: "bg-emerald-100 text-emerald-700" },
  ai: { label: "AI", icon: Bot, color: "bg-[#EB5017]/10 text-[#EB5017]" },
  advanced: { label: "Advanced", icon: Zap, color: "bg-amber-100 text-amber-700" },
  support: { label: "Support", icon: ShieldCheck, color: "bg-teal-100 text-teal-700" },
  custom: { label: "Custom", icon: Folder, color: "bg-slate-100 text-slate-600" },
};

type DialogState =
  | { mode: "create" }
  | { mode: "edit"; feature: FeatureDef }
  | { mode: "delete"; feature: FeatureDef }
  | null;

// ═══════════════════════════════════════════════════════════════
// Page
// ═══════════════════════════════════════════════════════════════

export default function AdminFeaturesPage() {
  const [features, setFeatures] = useState<FeatureDef[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [refreshKey, setRefreshKey] = useState(0);

  const [dialog, setDialog] = useState<DialogState>(null);

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true); else setLoading(true);
    setError(null);
    try {
      const r = await api.get("/admin/features", {
        headers: { "Cache-Control": "no-store" },
      });
      setFeatures(r.data.data || []);
    } catch (e: any) {
      if (!silent) setError(e?.response?.data?.message || "Failed to load features");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [refreshKey]);

  useEffect(() => { load(); }, [load]);

  const refreshAll = () => setRefreshKey((k) => k + 1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return features.filter((f) => {
      if (categoryFilter !== "all" && f.category !== categoryFilter) return false;
      if (q && !f.key.toLowerCase().includes(q) && !f.label.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [features, search, categoryFilter]);

  const grouped = useMemo(() => {
    const g: Record<string, FeatureDef[]> = {};
    for (const f of filtered) {
      if (!g[f.category]) g[f.category] = [];
      g[f.category].push(f);
    }
    return g;
  }, [filtered]);

  const categories = Object.keys(grouped).sort();

  const stats = useMemo(() => {
    return {
      total: features.length,
      active: features.filter((f) => f.isActive).length,
      protectedCount: features.filter((f) => f.isProtected).length,
      custom: features.filter((f) => !f.isProtected).length,
    };
  }, [features]);

  const handleToggle = async (feature: FeatureDef) => {
    try {
      await api.patch(`/admin/features/${feature._id}/toggle`);
      toast.success(`Feature ${feature.isActive ? "deactivated" : "activated"}`);
      refreshAll();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to toggle");
    }
  };

  if (loading) return <FeaturesSkeleton />;

  if (error) {
    return (
      <div className="flex flex-col items-center py-24 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FEF3F2] to-[#FEE4E2] shadow-lg">
          <AlertCircle className="h-8 w-8 text-[#9E0A05]" />
        </div>
        <h2 className="mt-5 text-xl font-black tracking-tight text-slate-900">Couldn&apos;t load features</h2>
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
              <Sparkles className="h-8 w-8" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-white/70">Billing</p>
              <h1 className="mt-0.5 text-2xl font-black tracking-tight text-white sm:text-3xl">Feature registry</h1>
              <p className="mt-1 text-xs text-white/80">
                Define any feature once. Plans & addons reference these keys.
              </p>
            </div>
          </div>
          <Button
            onClick={() => setDialog({ mode: "create" })}
            className="h-11 rounded-lg bg-white font-bold text-[#EB5017] shadow-md hover:bg-white/90"
          >
            <Plus className="mr-1.5 h-4 w-4" /> New feature
          </Button>
        </div>
      </div>

      {/* STATS */}
      <div>
        <p className="mb-2 text-[10px] font-black uppercase tracking-widest text-[#EB5017]">Overview</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatMini icon={Sparkles} label="Total features" count={stats.total} bg="bg-slate-100" fg="text-slate-600" />
          <StatMini icon={CheckCircle2} label="Active" count={stats.active} bg="bg-[#E7F6EC]" fg="text-[#036B26]" />
          <StatMini icon={Lock} label="Protected (built-in)" count={stats.protectedCount} bg="bg-[#FFF6E5]" fg="text-[#B54708]" />
          <StatMini icon={Unlock} label="Custom (deletable)" count={stats.custom} bg="bg-[#F4F3FF]" fg="text-[#5925DC]" />
        </div>
      </div>

      {/* FILTERS */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by key or label…" className="h-10 rounded-lg pl-9" />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="h-10 w-full rounded-lg sm:w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {CATEGORIES.map((c) => (
              <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* LIST */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white py-16 text-center shadow-sm">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FEE9DE] to-[#FFD5A8] shadow-lg">
            <Sparkles className="h-8 w-8 text-[#EB5017]" />
          </div>
          <h3 className="mt-4 text-lg font-black text-slate-900">
            {search || categoryFilter !== "all" ? "No features match your filters" : "No features yet"}
          </h3>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            {search || categoryFilter !== "all"
              ? "Try a different search term or category."
              : "Create your first feature to start building plans."}
          </p>
          {!search && categoryFilter === "all" && (
            <Button onClick={() => setDialog({ mode: "create" })} className="mt-4 h-10 rounded-lg bg-[#EB5017] font-bold text-white shadow-md shadow-[#EB5017]/25 hover:bg-[#D94512]">
              <Plus className="mr-1.5 h-4 w-4" /> New feature
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {categories.map((cat) => {
            const meta = CATEGORY_META[cat] || { label: cat, icon: Folder, color: "bg-slate-100 text-slate-600" };
            const Icon = meta.icon;
            const list = grouped[cat];
            return (
              <div key={cat}>
                <div className="mb-2 flex items-center gap-2">
                  <span className={cn("flex h-6 w-6 items-center justify-center rounded-md", meta.color)}>
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <p className="text-xs font-black uppercase tracking-wider text-slate-700">{meta.label}</p>
                  <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[9px] font-black text-slate-500">
                    {list.length}
                  </span>
                </div>
                <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                  <div className="divide-y divide-slate-100">
                    {list.map((f) => (
                      <FeatureRow
                        key={f._id}
                        feature={f}
                        onEdit={() => setDialog({ mode: "edit", feature: f })}
                        onToggle={() => handleToggle(f)}
                        onDelete={() => setDialog({ mode: "delete", feature: f })}
                      />
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* DIALOGS */}
      <FeatureModal
        state={dialog}
        onClose={() => setDialog(null)}
        onSaved={() => { setDialog(null); refreshAll(); }}
      />
      <DeleteFeatureModal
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

function FeatureRow({
  feature, onEdit, onToggle, onDelete,
}: {
  feature: FeatureDef;
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3 p-4 transition hover:bg-slate-50/60">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-black text-slate-900">{feature.label}</p>
          <span className={cn(
            "rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wider",
            feature.isActive ? "bg-[#E7F6EC] text-[#036B26]" : "bg-slate-200 text-slate-600"
          )}>
            {feature.isActive ? "Active" : "Inactive"}
          </span>
          {feature.isProtected && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-[#FFF6E5] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#B54708]">
              <Lock className="h-2.5 w-2.5" /> Protected
            </span>
          )}
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[#667185]">
          <span className="font-mono text-slate-700">{feature.key}</span>
          <span className="text-slate-300">·</span>
          <span className="capitalize">{feature.type}</span>
          {feature.unit && (
            <>
              <span className="text-slate-300">·</span>
              <span>{feature.unit}</span>
            </>
          )}
          <span className="text-slate-300">·</span>
          <span>Default: <span className="font-bold text-slate-900">{String(feature.defaultValue)}</span></span>
        </div>
        {feature.description && (
          <p className="mt-1 line-clamp-1 text-[11px] text-slate-500">{feature.description}</p>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <Button size="sm" variant="ghost" onClick={onToggle} className="h-8 rounded-lg">
          {feature.isActive ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
        </Button>
        <Button size="sm" variant="outline" onClick={onEdit} className="h-8 rounded-lg">
          <Edit3 className="mr-1 h-3.5 w-3.5" /> Edit
        </Button>
        {!feature.isProtected && (
          <Button size="sm" variant="outline" onClick={onDelete} className="h-8 rounded-lg border-[#FEE4E2] text-[#9E0A05] hover:bg-[#FEF3F2]">
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
    </div>
  );
}

function FeaturesSkeleton() {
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
        <p className="text-xs font-bold text-[#EB5017]">Loading features…</p>
      </div>
      <div className="admin-shimmer h-28 rounded-2xl" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => <div key={i} className="admin-shimmer h-20 rounded-2xl" />)}
      </div>
      <div className="admin-shimmer h-14 rounded-2xl" />
      <div className="space-y-3">
        {[1, 2, 3].map((i) => <div key={i} className="admin-shimmer h-32 rounded-2xl" />)}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Feature modal (create / edit)
// ═══════════════════════════════════════════════════════════════

function FeatureModal({
  state, onClose, onSaved,
}: {
  state: DialogState;
  onClose: () => void;
  onSaved: () => void;
}) {
  const isOpen = state?.mode === "create" || state?.mode === "edit";
  const editing = state?.mode === "edit" ? state.feature : null;

  const [key, setKey] = useState("");
  const [label, setLabel] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<"boolean" | "number" | "text">("boolean");
  const [defaultValue, setDefaultValue] = useState<string>("false");
  const [unit, setUnit] = useState("");
  const [category, setCategory] = useState("custom");
  const [sortOrder, setSortOrder] = useState(0);
  const [min, setMin] = useState<string>("");
  const [max, setMax] = useState<string>("");
  const [options, setOptions] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (state?.mode === "create") {
      setKey("");
      setLabel("");
      setDescription("");
      setType("boolean");
      setDefaultValue("false");
      setUnit("");
      setCategory("custom");
      setSortOrder(0);
      setMin("");
      setMax("");
      setOptions("");
      setError(null);
    } else if (state?.mode === "edit") {
      const f = state.feature;
      setKey(f.key);
      setLabel(f.label);
      setDescription(f.description || "");
      setType(f.type);
      setDefaultValue(String(f.defaultValue));
      setUnit(f.unit || "");
      setCategory(f.category);
      setSortOrder(f.sortOrder);
      setMin(f.min !== undefined ? String(f.min) : "");
      setMax(f.max !== undefined ? String(f.max) : "");
      setOptions((f.options || []).join(", "));
      setError(null);
    }
  }, [state]);

  const handleTypeChange = (nextType: string) => {
    setType(nextType as any);
    if (nextType === "boolean") setDefaultValue("false");
    else if (nextType === "number") setDefaultValue("0");
    else setDefaultValue("");
  };

  const submit = async () => {
    setError(null);
    if (!key.trim()) return setError("Key is required");
    if (!label.trim()) return setError("Label is required");
    if (!/^[a-z][a-z0-9_]*$/.test(key)) {
      return setError("Key must be lowercase letters, numbers, and underscores, starting with a letter");
    }

    let parsedDefault: any = defaultValue;
    if (type === "boolean") parsedDefault = defaultValue === "true";
    else if (type === "number") parsedDefault = Number(defaultValue);
    if (type === "number" && isNaN(parsedDefault)) return setError("Default value must be a valid number");

    const payload: any = {
      key: key.trim().toLowerCase(),
      label: label.trim(),
      description: description.trim() || undefined,
      type,
      defaultValue: parsedDefault,
      unit: unit.trim() || undefined,
      category,
      sortOrder: Number(sortOrder) || 0,
      min: min !== "" ? Number(min) : undefined,
      max: max !== "" ? Number(max) : undefined,
      options: type === "text"
        ? options.split(",").map((o) => o.trim()).filter(Boolean)
        : [],
    };

    setSaving(true);
    try {
      if (state?.mode === "edit") {
        await api.patch(`/admin/features/${state.feature._id}`, payload);
        toast.success("Feature updated");
      } else {
        await api.post("/admin/features", payload);
        toast.success("Feature created");
      }
      onSaved();
    } catch (e: any) {
      const msg = e?.response?.data?.message || "Failed to save feature";
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-lg font-black text-slate-900">
            {editing ? "Edit feature" : "New feature"}
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Features are platform-wide building blocks. Plans & addons reference them by key.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>Key *</Label>
              <Input
                value={key}
                onChange={(e) => setKey(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))}
                placeholder="my_new_feature"
                disabled={saving || (editing?.isProtected ?? false)}
                className="mt-1.5 rounded-lg font-mono text-xs"
              />
              <p className="mt-1 text-[10px] text-slate-400">Lowercase + underscores, cannot be changed after creation</p>
            </div>
            <div>
              <Label>Label *</Label>
              <Input
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="My new feature"
                disabled={saving}
                className="mt-1.5 rounded-lg"
              />
            </div>
          </div>

          <div>
            <Label>Description</Label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short description shown to admins"
              disabled={saving}
              className="mt-1.5 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <Label>Type *</Label>
              <Select value={type} onValueChange={handleTypeChange} disabled={saving || (editing?.isProtected ?? false)}>
                <SelectTrigger className="mt-1.5 rounded-lg"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="boolean">Boolean (on/off)</SelectItem>
                  <SelectItem value="number">Number (limit)</SelectItem>
                  <SelectItem value="text">Text</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Default value *</Label>
              {type === "boolean" ? (
                <Select value={defaultValue} onValueChange={setDefaultValue} disabled={saving}>
                  <SelectTrigger className="mt-1.5 rounded-lg"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="false">False</SelectItem>
                    <SelectItem value="true">True</SelectItem>
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  type={type === "number" ? "number" : "text"}
                  value={defaultValue}
                  onChange={(e) => setDefaultValue(e.target.value)}
                  disabled={saving}
                  className="mt-1.5 rounded-lg"
                />
              )}
            </div>
            <div>
              <Label>Unit</Label>
              <Input
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="courses, MB, credits"
                disabled={saving}
                className="mt-1.5 rounded-lg"
              />
            </div>
          </div>

          {type === "number" && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Min value</Label>
                <Input type="number" value={min} onChange={(e) => setMin(e.target.value)} disabled={saving} className="mt-1.5 rounded-lg" />
              </div>
              <div>
                <Label>Max value</Label>
                <Input type="number" value={max} onChange={(e) => setMax(e.target.value)} disabled={saving} className="mt-1.5 rounded-lg" />
              </div>
            </div>
          )}

          {type === "text" && (
            <div>
              <Label>Options (comma separated)</Label>
              <Input
                value={options}
                onChange={(e) => setOptions(e.target.value)}
                placeholder="option1, option2, option3"
                disabled={saving}
                className="mt-1.5 rounded-lg"
              />
              <p className="mt-1 text-[10px] text-slate-400">Leave empty for free-form text</p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>Category *</Label>
              <Select value={category} onValueChange={setCategory} disabled={saving}>
                <SelectTrigger className="mt-1.5 rounded-lg"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Sort order</Label>
              <Input type="number" value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} disabled={saving} className="mt-1.5 rounded-lg" />
            </div>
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
              {saving ? <><Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> Saving…</> : <><CheckCircle2 className="mr-1.5 h-4 w-4" /> Save</>}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ═══════════════════════════════════════════════════════════════
// Delete feature modal
// ═══════════════════════════════════════════════════════════════

function DeleteFeatureModal({
  state, onClose, onDeleted,
}: {
  state: DialogState;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const feature = state?.mode === "delete" ? state.feature : null;
  const [deleting, setDeleting] = useState(false);

  const submit = async () => {
    if (!feature) return;
    setDeleting(true);
    try {
      await api.delete(`/admin/features/${feature._id}`);
      toast.success("Feature deleted");
      onDeleted();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to delete");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Dialog open={!!feature} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-black text-slate-900">
            <Trash2 className="h-5 w-5 text-[#9E0A05]" />
            Delete &ldquo;{feature?.label}&rdquo;?
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            This removes the feature from the registry. Existing plans and addons keep their stored values, but the feature won&apos;t be editable in the UI.
          </DialogDescription>
        </DialogHeader>
        <div className="rounded-lg border border-[#FEE4E2] bg-[#FEF3F2] p-2.5 text-xs text-[#9E0A05]">
          <p className="font-bold">This cannot be undone.</p>
          <p className="mt-0.5">Prefer deactivating protected features instead of deleting them.</p>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" className="rounded-lg" onClick={onClose} disabled={deleting}>Cancel</Button>
          <Button
            className="rounded-lg bg-[#9E0A05] font-bold text-white shadow-md hover:bg-[#7A0704]"
            onClick={submit}
            disabled={deleting}
          >
            {deleting ? <><Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> Deleting…</> : <><Trash2 className="mr-1.5 h-4 w-4" /> Delete</>}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}