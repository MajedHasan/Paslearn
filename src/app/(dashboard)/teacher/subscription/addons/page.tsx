// app/teacher/subscription/addons/page.tsx
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements, PaymentElement, useStripe, useElements,
} from "@stripe/react-stripe-js";
import {
  Puzzle, Sparkles, Loader2, RefreshCw, AlertCircle, CheckCircle2,
  ArrowLeft, CreditCard, Zap, Shield, Lock, Package, Star, Clock,
  Gift, X, ArrowRight, Info,
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import api from "@/lib/api";
import { cn } from "@/lib/utils";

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
  applicableTo: string[];
  maxPurchases: number;
}

interface AddonPurchase {
  _id: string;
  addon: Addon | string;
  status: "active" | "expired" | "canceled" | "refunded";
  pricePaid: number;
  currency: string;
  startDate: string;
  endDate?: string;
  addonSnapshot?: {
    addonId: string;
    name: string;
    slug: string;
    featureValues: Record<string, boolean | number | string>;
    price: { amount: number; currency: string; billingCycle: string };
  };
}

interface FeatureMeta {
  key: string;
  label: string;
  type: "boolean" | "number" | "text";
  unit?: string;
  category: string;
}

type CheckoutState = {
  addonId: string;
  addonName: string;
  clientSecret: string;
  paymentIntentId: string;
  amount: number;
  currency: string;
} | null;

const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || ""
);

function money(n: number, currency = "USD") {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency", currency, maximumFractionDigits: 2,
    }).format(n || 0);
  } catch {
    return `${currency} ${n.toFixed(2)}`;
  }
}

function cycleLabel(cycle: string) {
  return cycle === "monthly" ? "mo"
    : cycle === "yearly" ? "yr"
    : cycle === "lifetime" ? "once"
    : "once";
}

// ═══════════════════════════════════════════════════════════════
// Stripe payment form
// ═══════════════════════════════════════════════════════════════

function AddonPayForm({
  paymentIntentId, onError, onSuccess,
}: {
  paymentIntentId: string;
  onError: (msg: string) => void;
  onSuccess: () => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [processing, setProcessing] = useState(false);
  const [ready, setReady] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setProcessing(true);
    try {
      const { error } = await stripe.confirmPayment({
        elements,
        confirmParams: { return_url: window.location.href },
        redirect: "if_required",
      });
      if (error) {
        onError(error.message || "Payment failed");
        setProcessing(false);
        return;
      }
      // ⭐ Verify fallback — works even if webhook is delayed
      try {
        await api.post("/addons/purchases/verify", { paymentIntentId });
      } catch (vErr: any) {
        console.warn("Verify failed (webhook may still land):", vErr?.message);
      }
      onSuccess();
    } catch (err: any) {
      onError(err?.message || "Payment failed");
      setProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PaymentElement onReady={() => setReady(true)} />
      <Button
        type="submit"
        disabled={!stripe || !ready || processing}
        className="h-12 w-full rounded-xl bg-gradient-to-r from-[#0177FB] to-[#0156C7] text-base font-black text-white shadow-lg shadow-[#0177FB]/25 hover:-translate-y-0.5 hover:shadow-xl disabled:opacity-50"
      >
        {processing ? (
          <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Processing…</>
        ) : (
          <><Lock className="mr-2 h-4 w-4" /> Complete purchase</>
        )}
      </Button>
      <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
        <Shield className="h-3 w-3 text-emerald-500" />
        Secured by Stripe. Card info never touches our servers.
      </p>
    </form>
  );
}

// ═══════════════════════════════════════════════════════════════
// Page
// ═══════════════════════════════════════════════════════════════

export default function AddonsMarketplacePage() {
  const [addons, setAddons] = useState<Addon[]>([]);
  const [purchases, setPurchases] = useState<AddonPurchase[]>([]);
  const [featureMeta, setFeatureMeta] = useState<Record<string, FeatureMeta>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [checkout, setCheckout] = useState<CheckoutState>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [processingAddonId, setProcessingAddonId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "active" | "available">("all");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [addonsRes, purchasesRes, metaRes] = await Promise.all([
        api.get("/addons", { headers: { "Cache-Control": "no-store" } }),
        api.get("/addons/my", { headers: { "Cache-Control": "no-store" } }).catch(() => ({ data: { data: [] } })),
        api.get("/plans/features-registry", { headers: { "Cache-Control": "no-store" } }).catch(() => ({ data: { data: [] } })),
      ]);
      setAddons(addonsRes.data.data || []);
      setPurchases(purchasesRes.data.data || []);
      const metaMap: Record<string, FeatureMeta> = {};
      (metaRes.data.data || []).forEach((f: FeatureMeta) => { metaMap[f.key] = f; });
      setFeatureMeta(metaMap);
    } catch (e: any) {
      setError(e?.response?.data?.message || "Failed to load addons");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Map addonId → active purchase
  const activePurchaseByAddon = useMemo(() => {
    const map: Record<string, AddonPurchase> = {};
    const now = Date.now();
    for (const p of purchases) {
      if (p.status !== "active") continue;
      if (p.endDate && new Date(p.endDate).getTime() < now) continue;
      const addonId =
        typeof p.addon === "object" ? p.addon._id : String(p.addon);
      map[addonId] = p;
    }
    return map;
  }, [purchases]);

  const activeAddons = useMemo(() => {
    return addons.filter((a) => !!activePurchaseByAddon[a._id]);
  }, [addons, activePurchaseByAddon]);

  const availableAddons = useMemo(() => {
    return addons.filter((a) => !activePurchaseByAddon[a._id]);
  }, [addons, activePurchaseByAddon]);

  const visibleAddons = useMemo(() => {
    if (filter === "active") return activeAddons;
    if (filter === "available") return availableAddons;
    return addons;
  }, [filter, addons, activeAddons, availableAddons]);

  const handleBuy = async (addon: Addon) => {
    setCheckoutError(null);
    setProcessingAddonId(addon._id);
    try {
      const r = await api.post(`/addons/${addon._id}/checkout`);
      const data = r.data.data;
      setCheckout({
        addonId: addon._id,
        addonName: addon.name,
        clientSecret: data.clientSecret,
        paymentIntentId: data.paymentIntentId,
        amount: data.amount,
        currency: data.currency,
      });
    } catch (e: any) {
      const msg = e?.response?.data?.message || "Failed to start checkout";
      toast.error(msg);
    } finally {
      setProcessingAddonId(null);
    }
  };

  const handleSuccess = async () => {
    toast.success("Addon purchased 🎉", {
      description: "Your new features are active now.",
    });
    setCheckout(null);
    await load();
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
        <Button className="mt-6 h-11 rounded-xl bg-gradient-to-r from-[#0177FB] to-[#0156C7] font-bold text-white shadow-md" onClick={load}>
          <RefreshCw className="mr-1.5 h-4 w-4" /> Try again
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 py-4">
      {/* HERO */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-br from-[#0177FB]/5 via-white to-violet-500/5 p-6 shadow-sm sm:p-8">
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#0177FB]/10 blur-3xl" />
        <div className="absolute -bottom-16 -left-16 h-56 w-56 rounded-full bg-violet-500/10 blur-3xl" />
        <div className="relative">
          <Link href="/teacher/subscription" className="inline-flex items-center gap-1 text-sm font-bold text-slate-600 hover:text-slate-900">
            <ArrowLeft className="h-4 w-4" /> Back to subscription
          </Link>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-[#0177FB]">
                Addons
              </p>
              <h1 className="mt-1 text-2xl lg:text-3xl font-black tracking-tight text-slate-900">
                Supercharge your plan
              </h1>
              <p className="mt-1 max-w-2xl text-sm text-slate-500">
                One-click purchases that unlock extra features — more storage, AI credits, priority support, and more.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="flex h-10 items-center gap-1.5 rounded-full bg-emerald-50 px-3 text-xs font-bold text-emerald-700">
                <Zap className="h-3.5 w-3.5" /> Instant activation
              </span>
              <span className="hidden sm:flex h-10 items-center gap-1.5 rounded-full bg-[#0177FB]/10 px-3 text-xs font-bold text-[#0177FB]">
                <Shield className="h-3.5 w-3.5" /> Secure checkout
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ACTIVE ADDONS SUMMARY */}
      {activeAddons.length > 0 && (
        <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <p className="text-sm font-black text-emerald-900">
              You have {activeAddons.length} active addon{activeAddons.length === 1 ? "" : "s"}
            </p>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {activeAddons.map((a) => {
              const p = activePurchaseByAddon[a._id];
              return (
                <div
                  key={a._id}
                  className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-white px-3 py-1.5"
                >
                  <Package className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="text-xs font-bold text-emerald-900">{a.name}</span>
                  {p.endDate && (
                    <span className="text-[10px] text-emerald-700">
                      · until {format(new Date(p.endDate), "MMM d")}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* FILTER */}
      <div className="flex flex-wrap items-center gap-2">
        {(["all", "available", "active"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              "rounded-full px-3 py-1.5 text-xs font-bold capitalize transition-all",
              filter === f
                ? "bg-gradient-to-r from-[#0177FB] to-[#0156C7] text-white shadow-md shadow-[#0177FB]/25"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            )}
          >
            {f === "all" ? `All (${addons.length})` :
             f === "available" ? `Available (${availableAddons.length})` :
             `Active (${activeAddons.length})`}
          </button>
        ))}
      </div>

      {/* EMPTY */}
      {visibleAddons.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white py-16 text-center shadow-sm">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0177FB] to-[#0156C7] text-white shadow-lg shadow-[#0177FB]/25">
            <Puzzle className="h-8 w-8" />
          </div>
          <h3 className="mt-4 text-lg font-black text-slate-900">
            {filter === "active" ? "No active addons" :
             filter === "available" ? "All addons activated 🎉" :
             "No addons available yet"}
          </h3>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            {filter === "active"
              ? "Purchase an addon below to unlock extra features."
              : filter === "available"
              ? "You're already running at max power."
              : "Check back soon — new addons are added regularly."}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visibleAddons.map((addon) => (
            <AddonCard
              key={addon._id}
              addon={addon}
              purchase={activePurchaseByAddon[addon._id] || null}
              featureMeta={featureMeta}
              processing={processingAddonId === addon._id}
              onBuy={() => handleBuy(addon)}
            />
          ))}
        </div>
      )}

      {/* CHECKOUT MODAL */}
      <Dialog open={!!checkout} onOpenChange={(o) => !o && setCheckout(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-black text-slate-900">
              <Lock className="h-5 w-5 text-[#0177FB]" /> Complete your purchase
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Buying <span className="font-bold text-slate-900">{checkout?.addonName}</span>
              {checkout && (
                <> — {money(checkout.amount, checkout.currency)} one-time</>
              )}.
            </DialogDescription>
          </DialogHeader>

          {checkoutError && (
            <div className="flex items-start gap-2 rounded-lg border border-[#FEE4E2] bg-[#FEF3F2] p-2.5 text-xs text-[#9E0A05]">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span className="font-bold">{checkoutError}</span>
            </div>
          )}

          {checkout && (
            <>
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                    Total
                  </p>
                  <p className="text-lg font-black tabular-nums text-slate-900">
                    {money(checkout.amount, checkout.currency)}
                  </p>
                </div>
                <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-emerald-700">
                  One-time
                </span>
              </div>

              <Elements
                stripe={stripePromise}
                options={{
                  clientSecret: checkout.clientSecret,
                  appearance: {
                    theme: "stripe",
                    variables: {
                      colorPrimary: "#0177FB",
                      borderRadius: "12px",
                      fontFamily: "system-ui, -apple-system, sans-serif",
                    },
                  },
                }}
              >
                <AddonPayForm
                  paymentIntentId={checkout.paymentIntentId}
                  onError={(msg) => setCheckoutError(msg)}
                  onSuccess={handleSuccess}
                />
              </Elements>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Subcomponents
// ═══════════════════════════════════════════════════════════════

function AddonCard({
  addon, purchase, featureMeta, processing, onBuy,
}: {
  addon: Addon;
  purchase: AddonPurchase | null;
  featureMeta: Record<string, FeatureMeta>;
  processing: boolean;
  onBuy: () => void;
}) {
  const isActive = !!purchase;
  const featurePills = Object.entries(addon.featureValues || {})
    .filter(([, v]) => v === true || (typeof v === "number" && v > 0) || (typeof v === "string" && v))
    .slice(0, 4);

  return (
    <div
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-2xl border-2 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg",
        isActive
          ? "border-emerald-400 ring-2 ring-emerald-100"
          : addon.isFeatured
          ? "border-[#0177FB] ring-2 ring-[#0177FB]/15"
          : "border-slate-200"
      )}
    >
      {addon.isFeatured && !isActive && (
        <div className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#0177FB] to-[#0156C7] px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-white shadow-sm">
          <Star className="h-2.5 w-2.5 fill-white" /> Popular
        </div>
      )}
      {isActive && (
        <div className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-white shadow-sm">
          <CheckCircle2 className="h-2.5 w-2.5" /> Active
        </div>
      )}

      <div className="border-b border-slate-100 bg-gradient-to-br from-white to-slate-50/80 px-5 py-5">
        <div className="flex items-center gap-3">
          <div className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl shadow-sm",
            isActive
              ? "bg-gradient-to-br from-emerald-500 to-teal-600"
              : "bg-gradient-to-br from-[#0177FB] to-[#0156C7]"
          )}>
            <Puzzle className="h-5 w-5 text-white" />
          </div>
          <div className="min-w-0">
            <h3 className="text-lg font-black tracking-tight text-slate-900">{addon.name}</h3>
            {addon.badge && (
              <span className="mt-0.5 inline-block rounded-md bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold text-slate-700">
                {addon.badge}
              </span>
            )}
          </div>
        </div>
        {addon.description && (
          <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-600">
            {addon.description}
          </p>
        )}
      </div>

      <div className="flex-1 p-5">
        <div className="flex items-baseline gap-1">
          <span className="text-2xl font-black tracking-tight text-slate-900">
            {addon.price.amount === 0 ? "Free" : money(addon.price.amount, addon.price.currency)}
          </span>
          {addon.price.amount > 0 && (
            <span className="text-xs font-bold text-slate-500">
              {addon.price.billingCycle === "one_time" || addon.price.billingCycle === "lifetime"
                ? "one-time"
                : `/${cycleLabel(addon.price.billingCycle)}`}
            </span>
          )}
        </div>

        {featurePills.length > 0 && (
          <div className="mt-3 border-t border-slate-100 pt-3">
            <p className="text-[9px] font-black uppercase tracking-wider text-slate-400">
              Adds
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {featurePills.map(([k, v]) => {
                const meta = featureMeta[k];
                const label = meta?.label || k;
                return (
                  <span
                    key={k}
                    className="inline-flex items-center gap-1 rounded-md bg-[#0177FB]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#0177FB]"
                  >
                    <Sparkles className="h-2.5 w-2.5" />
                    {label}
                    {typeof v === "number" && v > 0 && (
                      <span className="text-[9px] font-black">+{v}{meta?.unit ? ` ${meta.unit}` : ""}</span>
                    )}
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-slate-100 bg-slate-50/50 p-4">
        {isActive ? (
          <div className="space-y-1">
            <Button
              disabled
              className="w-full h-11 rounded-lg bg-emerald-100 font-bold text-emerald-800"
            >
              <CheckCircle2 className="mr-2 h-4 w-4" /> Active
            </Button>
            {purchase?.endDate && (
              <p className="text-center text-[10px] font-semibold text-slate-500">
                <Clock className="mr-1 inline h-2.5 w-2.5" />
                Expires {format(new Date(purchase.endDate), "MMM d, yyyy")}
              </p>
            )}
          </div>
        ) : (
          <Button
            onClick={onBuy}
            disabled={processing}
            className={cn(
              "w-full h-11 rounded-lg font-bold shadow-md transition-all hover:-translate-y-0.5",
              addon.isFeatured
                ? "bg-gradient-to-r from-[#0177FB] to-[#0156C7] text-white shadow-[#0177FB]/25"
                : "bg-slate-900 text-white hover:bg-slate-800"
            )}
          >
            {processing ? (
              <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Preparing…</>
            ) : (
              <><CreditCard className="mr-2 h-4 w-4" /> Buy now</>
            )}
          </Button>
        )}
      </div>
    </div>
  );
}

function AddonsSkeleton() {
  return (
    <div className="flex flex-col gap-5 py-4">
      <div className="h-40 animate-pulse rounded-2xl bg-slate-100" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-80 animate-pulse rounded-2xl bg-slate-100" />
        ))}
      </div>
    </div>
  );
}