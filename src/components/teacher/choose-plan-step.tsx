// src/app/(public)/become-teacher/steps/choose-plan-step.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Check, X, Crown, Sparkles, Zap, Star, TrendingUp, Loader2,
  AlertCircle, ArrowRight, ArrowLeft, Info,
} from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/api";
import { cn } from "@/lib/utils";

// ═══════════════════════════════════════════════════════════════
// Types
// ═══════════════════════════════════════════════════════════════

interface Plan {
  _id: string;
  name: string;
  slug: string;
  description: string;
  icon?: string;
  badge?: string;
  ctaText?: string;
  price: {
    amount: number;
    currency: string;
    billingCycle: "monthly" | "yearly" | "lifetime";
  };
  isFeatured: boolean;
  sortOrder: number;
  featureValues: Record<string, boolean | number | string>;
  features?: Array<{
    key: string;
    label: string;
    type: "boolean" | "number" | "text";
    value: boolean | number | string;
    tooltip?: string;
    icon?: string;
  }>;
}

interface FeatureMeta {
  key: string;
  label: string;
  type: "boolean" | "number" | "text";
  unit?: string;
  category: string;
  sortOrder: number;
}

interface ChoosePlanStepProps {
  data: { selectedPlan?: string };
  onUpdate: (data: Partial<{ selectedPlan: string }>) => void;
  onNext: () => void;
  onBack: () => void;
}

type TabKey = "monthly" | "yearly" | "lifetime";

// ═══════════════════════════════════════════════════════════════
// Helpers
// ═══════════════════════════════════════════════════════════════

function priceSymbol(currency: string) {
  const m: Record<string, string> = {
    USD: "$", EUR: "€", GBP: "£", CAD: "CA$", AUD: "A$", INR: "₹", MAD: "MAD",
  };
  return m[currency] || currency;
}

function cycleShort(cycle: string) {
  return cycle === "monthly" ? "mo" : cycle === "yearly" ? "yr" : "once";
}

const ICONS: Record<string, any> = { Zap, Star, Crown, TrendingUp, Sparkles };

// ═══════════════════════════════════════════════════════════════
// Component
// ═══════════════════════════════════════════════════════════════

export function ChoosePlanStep({
  data, onUpdate, onNext, onBack,
}: ChoosePlanStepProps) {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [registry, setRegistry] = useState<FeatureMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPlan, setSelectedPlan] = useState(data.selectedPlan || "");
  const [tab, setTab] = useState<TabKey>("monthly");

  const load = async () => {
    try {
      setLoading(true);
      setError(null);
      const [plansRes, registryRes] = await Promise.all([
        api.get("/plans?role=teacher"),
        api.get("/plans/features-registry").catch(() => ({ data: { data: [] } })),
      ]);
      const fetched: Plan[] = plansRes.data.data || [];
      fetched.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
      setPlans(fetched);
      setRegistry(registryRes.data?.data || []);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to load plans");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  // Default tab = first non-empty cycle
  useEffect(() => {
    if (loading || plans.length === 0) return;
    const monthly = plans.some((p) => p.price.billingCycle === "monthly");
    const yearly = plans.some((p) => p.price.billingCycle === "yearly");
    const lifetime = plans.some((p) => p.price.billingCycle === "lifetime");
    if (monthly) setTab("monthly");
    else if (yearly) setTab("yearly");
    else if (lifetime) setTab("lifetime");
  }, [loading, plans]);

  const metaByKey = useMemo(() => {
    const m = new Map<string, FeatureMeta>();
    for (const r of registry) m.set(r.key, r);
    return m;
  }, [registry]);

  const grouped = useMemo(() => {
    return {
      monthly: plans.filter((p) => p.price.billingCycle === "monthly"),
      yearly: plans.filter((p) => p.price.billingCycle === "yearly"),
      lifetime: plans.filter((p) => p.price.billingCycle === "lifetime"),
    };
  }, [plans]);

  const showLifetime = grouped.lifetime.length > 0;
  const currentPlans = grouped[tab] || [];

  // Build display features for a plan: prefer legacy array, else build from featureValues
  const displayFeatures = (plan: Plan): Array<{
    key: string; label: string; active: boolean; display: string;
  }> => {
    // Legacy array first
    if (plan.features && plan.features.length > 0) {
      return plan.features.map((f) => ({
        key: f.key,
        label: f.label,
        active: f.type === "boolean" ? !!f.value : true,
        display: f.type === "boolean" ? "" : String(f.value),
      }));
    }
    // Build from featureValues + registry
    const out: Array<{ key: string; label: string; active: boolean; display: string }> = [];
    for (const [key, value] of Object.entries(plan.featureValues || {})) {
      const meta = metaByKey.get(key);
      if (!meta) continue;
      if (value === true) {
        out.push({ key, label: meta.label, active: true, display: "" });
      } else if (typeof value === "number" && value > 0) {
        out.push({
          key, label: meta.label, active: true,
          display: `${value}${meta.unit ? ` ${meta.unit}` : ""}`,
        });
      } else if (typeof value === "string" && value) {
        out.push({ key, label: meta.label, active: true, display: value });
      }
    }
    return out.sort((a, b) => {
      const ma = metaByKey.get(a.key);
      const mb = metaByKey.get(b.key);
      return (ma?.sortOrder ?? 999) - (mb?.sortOrder ?? 999);
    }).slice(0, 10);
  };

  const handleSelect = (plan: Plan) => {
    setSelectedPlan(plan._id);
    onUpdate({ selectedPlan: plan._id });
  };

  const handleNext = () => {
    if (!selectedPlan) {
      toast.error("Please select a plan to continue");
      return;
    }
    const plan = plans.find((p) => p._id === selectedPlan);
    toast.success(`${plan?.name || "Plan"} selected`);
    onNext();
  };

  // ── States ──
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2 className="w-10 h-10 text-[#0177fb] animate-spin mb-3" />
        <p className="text-gray-500 font-medium">Loading plans…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-16">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
        <p className="text-red-600 font-semibold mb-2">Couldn&apos;t load plans</p>
        <p className="text-gray-500 mb-4">{error}</p>
        <Button variant="outline" onClick={load}>Try again</Button>
      </div>
    );
  }

  if (plans.length === 0) {
    return (
      <div className="text-center py-16">
        <Sparkles className="w-12 h-12 text-gray-300 mx-auto mb-4" />
        <p className="text-gray-600 font-semibold mb-2">No plans available yet</p>
        <p className="text-gray-500 mb-4">Please check back later.</p>
        <Button variant="outline" onClick={onBack}>← Back</Button>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="text-center">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#0177fb]/10 px-3 py-1 text-[11px] font-black uppercase tracking-widest text-[#0177fb] mb-3">
          <Sparkles className="h-3 w-3" /> Step 2 of 3
        </div>
        <h3 className="text-3xl lg:text-4xl font-black text-gray-900 mb-2 tracking-tight">
          Pick your plan
        </h3>
        <p className="text-base text-gray-500 max-w-xl mx-auto">
          Choose a plan to unlock course creation, AI Studio, your website builder, and more. You can change or cancel anytime.
        </p>
      </div>

      {/* Tabs */}
      <Tabs value={tab} onValueChange={(v) => setTab(v as TabKey)}>
        <TabsList
          className={cn(
            "grid mx-auto h-14 rounded-full p-1 bg-white border border-slate-200 shadow-sm",
            showLifetime ? "grid-cols-3 w-[420px]" : "grid-cols-2 w-[320px]"
          )}
        >
          <TabsTrigger
            value="monthly"
            className="rounded-full font-bold data-[state=active]:bg-[#0177fb] data-[state=active]:text-white data-[state=active]:shadow-md transition-all"
          >
            Monthly
          </TabsTrigger>
          <TabsTrigger
            value="yearly"
            className="rounded-full font-bold data-[state=active]:bg-[#0177fb] data-[state=active]:text-white data-[state=active]:shadow-md transition-all"
          >
            Yearly
          </TabsTrigger>
          {showLifetime && (
            <TabsTrigger
              value="lifetime"
              className="rounded-full font-bold data-[state=active]:bg-[#0177fb] data-[state=active]:text-white data-[state=active]:shadow-md transition-all"
            >
              Lifetime
            </TabsTrigger>
          )}
        </TabsList>

        {(["monthly", "yearly", "lifetime"] as TabKey[]).map((cycle) => (
          <TabsContent key={cycle} value={cycle} className="mt-8">
            <div
              className={cn(
                "grid gap-5",
                currentPlans.length === 0
                  ? "grid-cols-1"
                  : currentPlans.length === 1
                  ? "grid-cols-1 max-w-md mx-auto"
                  : currentPlans.length === 2
                  ? "md:grid-cols-2 max-w-3xl mx-auto"
                  : currentPlans.length === 3
                  ? "md:grid-cols-3 max-w-5xl mx-auto"
                  : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
              )}
            >
              {currentPlans.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-gray-500 text-sm">
                    No {cycle} plans available — switch tabs to see other options.
                  </p>
                </div>
              ) : (
                currentPlans.map((plan) => {
                  const isSelected = selectedPlan === plan._id;
                  const Icon = (plan.icon && ICONS[plan.icon]) || Sparkles;
                  const features = displayFeatures(plan);

                  return (
                    <div
                      key={plan._id}
                      onClick={() => handleSelect(plan)}
                      className={cn(
                        "group relative flex flex-col overflow-hidden rounded-2xl border-2 bg-white transition-all duration-300 cursor-pointer",
                        isSelected
                          ? "border-[#0177fb] shadow-xl shadow-[#0177fb]/15 ring-4 ring-[#0177fb]/10"
                          : plan.isFeatured
                          ? "border-[#0177fb]/40 shadow-md hover:shadow-lg hover:-translate-y-0.5"
                          : "border-slate-200 hover:border-slate-300 hover:-translate-y-0.5 hover:shadow-md"
                      )}
                    >
                      {plan.isFeatured && !isSelected && (
                        <div className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#0177fb] to-[#0156c7] px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-white shadow-sm">
                          <Sparkles className="h-2.5 w-2.5" /> Popular
                        </div>
                      )}
                      {isSelected && (
                        <div className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-white shadow-sm">
                          <Check className="h-2.5 w-2.5" /> Selected
                        </div>
                      )}

                      <div className="border-b border-slate-100 p-6">
                        <div
                          className={cn(
                            "mb-3 flex h-12 w-12 items-center justify-center rounded-xl text-white shadow-sm",
                            isSelected
                              ? "bg-gradient-to-br from-[#0177fb] to-[#0156c7]"
                              : "bg-slate-700"
                          )}
                        >
                          <Icon className="h-6 w-6" />
                        </div>
                        <h4 className="text-xl font-black tracking-tight text-slate-900">
                          {plan.name}
                        </h4>
                        {plan.description && (
                          <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                            {plan.description}
                          </p>
                        )}
                        <div className="mt-4 flex items-baseline gap-1">
                          <span className="text-sm font-bold text-slate-500">
                            {priceSymbol(plan.price.currency)}
                          </span>
                          <span className="text-4xl font-black tabular-nums tracking-tight text-slate-900">
                            {plan.price.amount % 1 === 0
                              ? plan.price.amount.toFixed(0)
                              : plan.price.amount.toFixed(2)}
                          </span>
                          <span className="ml-1 text-xs font-bold text-slate-500">
                            /{cycleShort(plan.price.billingCycle)}
                          </span>
                        </div>
                      </div>

                      <div className="flex-1 p-6">
                        {features.length === 0 ? (
                          <p className="text-xs italic text-slate-400">
                            Full features unlock after subscribing.
                          </p>
                        ) : (
                          <ul className="space-y-2">
                            {features.map((f) => (
                              <li key={f.key} className="flex items-start gap-2 text-sm">
                                {f.active ? (
                                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                                ) : (
                                  <X className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />
                                )}
                                <span
                                  className={cn(
                                    "leading-snug",
                                    f.active ? "text-slate-700" : "text-slate-400"
                                  )}
                                >
                                  {f.label}
                                  {f.display && (
                                    <span className="ml-1 font-bold text-slate-900">
                                      — {f.display}
                                    </span>
                                  )}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div className="border-t border-slate-100 bg-slate-50/60 p-4">
                        <Button
                          className={cn(
                            "w-full h-11 rounded-lg font-bold shadow-sm transition-all",
                            isSelected
                              ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                              : plan.isFeatured
                              ? "bg-gradient-to-r from-[#0177fb] to-[#0156c7] text-white hover:from-[#0156c7] hover:to-[#0177fb]"
                              : "bg-slate-900 text-white hover:bg-slate-800"
                          )}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelect(plan);
                          }}
                        >
                          {isSelected ? (
                            <><Check className="mr-2 h-4 w-4" /> Selected</>
                          ) : (
                            <>Choose {plan.name} <ArrowRight className="ml-2 h-4 w-4" /></>
                          )}
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </TabsContent>
        ))}
      </Tabs>

      {/* Footer */}
      <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:justify-between">
        <Button
          type="button"
          onClick={onBack}
          variant="outline"
          className="h-12 rounded-xl px-6 font-bold sm:order-1"
        >
          <ArrowLeft className="mr-2 h-4 w-4" /> Back
        </Button>
        <Button
          type="button"
          onClick={handleNext}
          disabled={!selectedPlan}
          className="h-12 rounded-xl bg-gradient-to-r from-[#0177fb] to-[#0156c7] px-8 font-bold text-white shadow-md shadow-[#0177fb]/25 hover:-translate-y-0.5 hover:shadow-lg transition-all disabled:opacity-50 disabled:transform-none sm:order-2"
        >
          Continue to templates <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}