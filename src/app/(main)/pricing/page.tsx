// src/app/(public)/pricing/page.tsx
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CheckIcon, Loader2, XIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import api from "@/lib/api";

// ═══════════════════════════════════════════════════════════════
// Types
// ═══════════════════════════════════════════════════════════════

type BillingCycle = "monthly" | "yearly" | "lifetime";
type TabKey = "monthly" | "yearly" | "lifetime";

interface Plan {
  _id: string;
  name: string;
  slug: string;
  description: string;
  badge?: string;
  icon?: string;
  price: {
    amount: number;
    currency: string;
    billingCycle: BillingCycle;
  };
  isActive: boolean;
  isFeatured: boolean;
  sortOrder: number;
  featureValues: Record<string, boolean | number | string>;
  applicableTo: string[];
}

interface FeatureMeta {
  key: string;
  label: string;
  type: "boolean" | "number" | "text";
  unit?: string;
  category: string;
  sortOrder: number;
}

// ═══════════════════════════════════════════════════════════════
// Helpers
// ═══════════════════════════════════════════════════════════════

function formatPrice(plan: Plan): { prefix: string; amount: string } {
  const symbolMap: Record<string, string> = {
    USD: "$",
    EUR: "€",
    GBP: "£",
    CAD: "CA$",
    AUD: "A$",
    INR: "₹",
    MAD: "MAD",
  };
  const prefix = symbolMap[plan.price.currency] || plan.price.currency;
  const n = Number(plan.price.amount || 0);
  const amount = n % 1 === 0 ? n.toFixed(0) : n.toFixed(2);
  return { prefix, amount };
}

function periodLabel(cycle: BillingCycle): string {
  switch (cycle) {
    case "monthly":
      return "per month";
    case "yearly":
      return "per year";
    case "lifetime":
      return "one-time payment";
  }
}

function ctaHref(plan: Plan): string {
  const target = `/teacher/subscription/plans?planId=${plan._id}`;
  const hasToken =
    typeof window !== "undefined" && !!localStorage.getItem("accessToken");
  if (hasToken) return target;
  return `/auth/sign-in?redirect=${encodeURIComponent(target)}`;
}

function ctaLabel(plan: Plan): string {
  if (plan.price.amount === 0) return "START FREE";
  if (plan.isFeatured) return "GET STARTED";
  return "CHOOSE PLAN";
}

// ═══════════════════════════════════════════════════════════════
// Page
// ═══════════════════════════════════════════════════════════════

export default function PricingPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [registry, setRegistry] = useState<FeatureMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<TabKey>("yearly");

  // ⭐ Only auto-switch tabs ONCE on first load. After that, the user is king.
  const initializedRef = useRef(false);

  // ── Load data ──
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [plansRes, registryRes] = await Promise.all([
          api.get("/plans", { params: { role: "teacher" } }),
          api
            .get("/plans/features-registry")
            .catch(() => ({ data: { data: [] } })),
        ]);
        if (cancelled) return;
        setPlans(plansRes.data.data || []);
        setRegistry(registryRes.data?.data || []);
      } catch (e: any) {
        if (!cancelled) {
          setError(
            e?.response?.data?.message ||
              "Failed to load plans. Please try again."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // ── Group by cycle ──
  const grouped = useMemo(() => {
    const monthly: Plan[] = [];
    const yearly: Plan[] = [];
    const lifetime: Plan[] = [];
    for (const p of plans) {
      if (!p.isActive) continue;
      if (p.price.billingCycle === "monthly") monthly.push(p);
      else if (p.price.billingCycle === "yearly") yearly.push(p);
      else if (p.price.billingCycle === "lifetime") lifetime.push(p);
    }
    const sort = (arr: Plan[]) =>
      arr.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    sort(monthly);
    sort(yearly);
    sort(lifetime);
    return { monthly, yearly, lifetime };
  }, [plans]);

  const showLifetimeTab = grouped.lifetime.length > 0;

  // ── ONE-TIME default tab selection (this is what was breaking the click) ──
  useEffect(() => {
    if (initializedRef.current) return;
    if (loading) return;
    if (plans.length === 0) return;
    initializedRef.current = true;

    // Prefer yearly, then monthly, then lifetime
    if (grouped.yearly.length > 0) setTab("yearly");
    else if (grouped.monthly.length > 0) setTab("monthly");
    else if (grouped.lifetime.length > 0) setTab("lifetime");
  }, [loading, plans, grouped]);

  const currentPlans = useMemo(() => {
    if (tab === "monthly") return grouped.monthly;
    if (tab === "lifetime") return grouped.lifetime;
    return grouped.yearly;
  }, [tab, grouped]);

  // ── Feature metadata map ──
  const metaByKey = useMemo(() => {
    const m = new Map<string, FeatureMeta>();
    for (const r of registry) m.set(r.key, r);
    return m;
  }, [registry]);

  // ── Feature keys shown on cards (union across current tab) ──
  const featureKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const p of currentPlans) {
      for (const [k, v] of Object.entries(p.featureValues || {})) {
        if (!metaByKey.has(k)) continue;
        if (v === true) keys.add(k);
        else if (typeof v === "number" && v >= 0) keys.add(k);
        else if (typeof v === "string" && v) keys.add(k);
      }
    }
    const sorted = Array.from(keys).sort((a, b) => {
      const ma = metaByKey.get(a)!;
      const mb = metaByKey.get(b)!;
      return (
        (ma.sortOrder ?? 999) - (mb.sortOrder ?? 999) ||
        ma.category.localeCompare(mb.category) ||
        ma.label.localeCompare(mb.label)
      );
    });
    return sorted.slice(0, 10);
  }, [currentPlans, metaByKey]);

  const renderFeature = useCallback(
    (plan: Plan, key: string): { active: boolean; label: string } => {
      const meta = metaByKey.get(key);
      const baseLabel = meta?.label || key;
      const v = plan.featureValues?.[key];

      if (v === true) return { active: true, label: baseLabel };
      if (v === false || v === undefined)
        return { active: false, label: baseLabel };

      if (typeof v === "number") {
        if (v === 0) return { active: true, label: `${baseLabel} — Unlimited` };
        if (v > 0)
          return {
            active: true,
            label: `${baseLabel} — ${v}${meta?.unit ? ` ${meta.unit}` : ""}`,
          };
        return { active: false, label: baseLabel };
      }

      if (typeof v === "string" && v)
        return { active: true, label: `${baseLabel} — ${v}` };

      return { active: false, label: baseLabel };
    },
    [metaByKey]
  );

  // ── Grid class based on plan count ──
  const gridClass = useMemo(() => {
    const n = currentPlans.length;
    if (n === 1) return "grid-cols-1 max-w-md mx-auto";
    if (n === 2) return "sm:grid-cols-2 max-w-3xl mx-auto";
    if (n === 3) return "sm:grid-cols-2 lg:grid-cols-3 max-w-5xl mx-auto";
    return "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";
  }, [currentPlans.length]);

  return (
    <main className="relative py-10 bg-[url('/img/home-page-bg.png')] bg-no-repeat bg-center bg-cover overflow-hidden">
      {/* ⭐ Subtle polish: soft gradient blobs behind everything */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-40 -left-20 h-96 w-96 rounded-full bg-themePrimary/10 blur-3xl" />
        <div className="absolute -bottom-40 -right-20 h-96 w-96 rounded-full bg-themePrimary/10 blur-3xl" />
      </div>

      <h1 className="text-5xl font-bold text-center mt-14 mb-4">
        Choose Your Plan
      </h1>
      <p className="text-center text-slate-600 max-w-2xl mx-auto mb-14 px-4">
        Everything you need to build, sell, and grow your teaching business —
        courses, website builder, AI Studio, marketing, and more.
      </p>

      <div className="container mx-auto mt-10 px-4">
        {loading ? (
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3 max-w-5xl mx-auto">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-[520px] animate-pulse rounded-xl border bg-white/60"
              />
            ))}
          </div>
        ) : error ? (
          <div className="text-center max-w-md mx-auto py-16">
            <p className="text-lg font-bold text-slate-900 mb-2">
              Couldn&apos;t load pricing
            </p>
            <p className="text-sm text-slate-500 mb-6">{error}</p>
            <Button
              onClick={() => window.location.reload()}
              className="rounded-full px-8"
            >
              Try again
            </Button>
          </div>
        ) : plans.length === 0 ? (
          <div className="text-center max-w-md mx-auto py-16">
            <p className="text-lg font-bold text-slate-900 mb-2">
              No plans available yet
            </p>
            <p className="text-sm text-slate-500">
              Plans will appear here as soon as they&apos;re published.
            </p>
          </div>
        ) : (
          <Tabs
            value={tab}
            onValueChange={(v) => setTab(v as TabKey)}
            className=""
          >
            <TabsList
              className={`grid ${
                showLifetimeTab ? "grid-cols-3" : "grid-cols-2"
              } w-[420px] mx-auto mb-10 h-20 rounded-full p-1 bg-white/70 backdrop-blur border shadow-sm`}
            >
              <TabsTrigger
                value="monthly"
                className="py-4 rounded-full text-sm font-bold data-[state=active]:bg-themePrimary data-[state=active]:text-white data-[state=active]:shadow-md transition-all"
              >
                Monthly
              </TabsTrigger>
              <TabsTrigger
                value="yearly"
                className="py-4 rounded-full text-sm font-bold data-[state=active]:bg-themePrimary data-[state=active]:text-white data-[state=active]:shadow-md transition-all"
              >
                Yearly
              </TabsTrigger>
              {showLifetimeTab && (
                <TabsTrigger
                  value="lifetime"
                  className="py-4 rounded-full text-sm font-bold data-[state=active]:bg-themePrimary data-[state=active]:text-white data-[state=active]:shadow-md transition-all"
                >
                  Lifetime
                </TabsTrigger>
              )}
            </TabsList>

            <TabsContent value="monthly" className={`grid gap-10 ${gridClass}`}>
              {grouped.monthly.length === 0 ? (
                <EmptyCycle label="monthly" />
              ) : (
                grouped.monthly.map((plan) => (
                  <PlanCard
                    key={plan._id}
                    plan={plan}
                    featureKeys={featureKeys}
                    renderFeature={renderFeature}
                  />
                ))
              )}
            </TabsContent>

            <TabsContent value="yearly" className={`grid gap-10 ${gridClass}`}>
              {grouped.yearly.length === 0 ? (
                <EmptyCycle label="yearly" />
              ) : (
                grouped.yearly.map((plan) => (
                  <PlanCard
                    key={plan._id}
                    plan={plan}
                    featureKeys={featureKeys}
                    renderFeature={renderFeature}
                  />
                ))
              )}
            </TabsContent>

            {showLifetimeTab && (
              <TabsContent
                value="lifetime"
                className={`grid gap-10 ${gridClass}`}
              >
                {grouped.lifetime.map((plan) => (
                  <PlanCard
                    key={plan._id}
                    plan={plan}
                    featureKeys={featureKeys}
                    renderFeature={renderFeature}
                  />
                ))}
              </TabsContent>
            )}
          </Tabs>
        )}
      </div>
    </main>
  );
}

// ═══════════════════════════════════════════════════════════════
// Subcomponents
// ═══════════════════════════════════════════════════════════════

function EmptyCycle({ label }: { label: string }) {
  return (
    <div className="col-span-full text-center py-16">
      <p className="text-lg font-bold text-slate-900 mb-2">
        No {label} plans yet
      </p>
      <p className="text-sm text-slate-500">
        Try another tab to see plans in a different billing cycle.
      </p>
    </div>
  );
}

function PlanCard({
  plan,
  featureKeys,
  renderFeature,
}: {
  plan: Plan;
  featureKeys: string[];
  renderFeature: (plan: Plan, key: string) => { active: boolean; label: string };
}) {
  const { prefix, amount } = formatPrice(plan);
  const isHighlighted = plan.isFeatured;

  return (
    <Card
      className={`relative transition-all duration-300 hover:-translate-y-1 ${
        isHighlighted
          ? "border-4 border-themePrimary shadow-2xl hover:shadow-[0_25px_60px_-15px] hover:shadow-themePrimary/40"
          : "hover:shadow-xl"
      }`}
    >
      {isHighlighted && (
        <div className="absolute -top-7 -right-7 animate-pulse-slow">
          <Image
            src={"/img/pages/pricing/pricing-highlighted-badge.png"}
            alt="Pricing Highlighted Badge"
            className="w-full h-full drop-shadow-md"
            width={70}
            height={70}
          />
        </div>
      )}

      <CardHeader>
        <CardTitle className="text-center mt-6 text-xl font-bold">
          {plan.name}
        </CardTitle>
        <Separator className="bg-black !my-4 block" />
        <h2 className="text-md text-center text-themePrimary font-light">
          {prefix}
          <span className="text-6xl">{amount}</span>
        </h2>
        <p className="text-md text-center text-[#52575C]">
          {periodLabel(plan.price.billingCycle)}
          <br />
          <span className="text-themePrimary font-semibold">
            {plan.badge || "\u00A0"}
          </span>
        </p>
      </CardHeader>

      <CardContent>
        {plan.description && (
          <p className="text-xs text-slate-500 text-center mb-4 line-clamp-2">
            {plan.description}
          </p>
        )}

        {featureKeys.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-4">
            Full feature list visible after subscribing.
          </p>
        ) : (
          featureKeys.map((key) => {
            const { active, label } = renderFeature(plan, key);
            return (
              <div
                key={key}
                className="flex items-center gap-x-4 mb-4 group/row"
              >
                {active ? (
                  <div className="bg-themePrimary rounded p-1 border border-themePrimary shrink-0 transition-transform group-hover/row:scale-110">
                    <CheckIcon className="h-4 w-4 text-white" />
                  </div>
                ) : (
                  <div className="rounded p-1 border shrink-0 opacity-50">
                    <XIcon className="h-4 w-4 text-slate-400" />
                  </div>
                )}
                <span
                  className={`text-sm ${
                    active ? "text-slate-900" : "text-slate-400"
                  }`}
                >
                  {label}
                </span>
              </div>
            );
          })
        )}
      </CardContent>

      <CardFooter className="">
        <Button
          asChild
          className={`rounded-full py-6 px-14 border text-white hover:text-black transition-all mx-auto ${
            isHighlighted
              ? "bg-themePrimary hover:bg-black border-themePrimary hover:border-black shadow-md shadow-themePrimary/30"
              : "bg-black hover:bg-white border-black"
          }`}
        >
          <Link href={ctaHref(plan)}>{ctaLabel(plan)}</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}