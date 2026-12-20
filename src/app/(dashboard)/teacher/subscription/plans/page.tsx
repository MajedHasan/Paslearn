// app/teacher/subscription/plans/page.tsx
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements, PaymentElement, useStripe, useElements,
} from "@stripe/react-stripe-js";
import {
  Crown, Sparkles, Loader2, RefreshCw, AlertCircle, CheckCircle2,
  ArrowLeft, CreditCard, Zap, Shield, ArrowRight, Info, TrendingUp,
  TrendingDown, Lock, Clock,
} from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/api";
import { cn } from "@/lib/utils";
import { getStoredReferralCode, clearReferralCode } from "@/lib/affiliate-tracking";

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
  price: { amount: number; currency: string; billingCycle: string };
  isFeatured: boolean;
  sortOrder: number;
  featureValues: Record<string, boolean | number | string>;
}

interface FeatureMeta {
  key: string;
  label: string;
  type: "boolean" | "number" | "text";
  unit?: string;
  category: string;
}

interface ActiveSubscription {
  _id: string;
  plan: Plan | string;
  planSnapshot?: { name: string; slug: string; price: { amount: number; currency: string; billingCycle: string } };
  status: string;
  stripeSubscriptionId?: string;
  paypalSubscriptionId?: string;
}

interface ProrationPreview {
  currentPlanId: string;
  newPlanId: string;
  prorationAmount: number;
  chargeToday: number;
  currency: string;
  nextInvoiceDate: string;
  effectiveAt: string;
  isUpgrade: boolean;
  isDowngrade: boolean;
  isLateral: boolean;
}

type CheckoutState =
  | { kind: "new"; planId: string; clientSecret: string; publishableKey: string; localSubscriptionId: string }
  | { kind: "change"; planId: string; preview: ProrationPreview }
  | null;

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
  return cycle === "monthly" ? "mo" : cycle === "yearly" ? "yr" : "life";
}

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString("en-US", {
    month: "long", day: "numeric", year: "numeric",
  });
}

// ═══════════════════════════════════════════════════════════════
// Stripe Elements form
// ═══════════════════════════════════════════════════════════════

function StripePayForm({
  planId, localSubscriptionId, onError, onSuccess,
}: {
  planId: string;
  localSubscriptionId: string;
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
        confirmParams: {
          return_url: `${window.location.origin}/teacher/subscription?success=1`,
        },
        redirect: "if_required",
      });
      if (error) {
        onError(error.message || "Payment failed");
        setProcessing(false);
        return;
      }
      clearReferralCode();
      try { await api.post(`/subscriptions/${localSubscriptionId}/verify`); }
      catch (vErr: any) { console.warn("Verify fallback failed:", vErr?.message); }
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
          <><Lock className="mr-2 h-4 w-4" /> Confirm subscription</>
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

export default function PlansPage() {
  const router = useRouter();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [featureMeta, setFeatureMeta] = useState<Record<string, FeatureMeta>>({});
  const [currentSub, setCurrentSub] = useState<ActiveSubscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [checkout, setCheckout] = useState<CheckoutState>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [processingPlanId, setProcessingPlanId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const [plansRes, subRes, metaRes] = await Promise.all([
        api.get("/plans", { params: { role: "teacher" }, headers: { "Cache-Control": "no-store" } }),
        api.get("/subscriptions/active", { headers: { "Cache-Control": "no-store" } }).catch(() => ({ data: { data: null } })),
        api.get("/plans/features-registry", { headers: { "Cache-Control": "no-store" } }).catch(() => ({ data: { data: [] } })),
      ]);
      setPlans(plansRes.data.data || []);
      setCurrentSub(subRes.data.data || null);
      const metaMap: Record<string, FeatureMeta> = {};
      (metaRes.data.data || []).forEach((f: FeatureMeta) => { metaMap[f.key] = f; });
      setFeatureMeta(metaMap);
    } catch (e: any) {
      setError(e?.response?.data?.message || "Failed to load plans");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const currentPlanId = useMemo(() => {
    if (!currentSub) return null;
    if (typeof currentSub.plan === "object") return currentSub.plan._id;
    return String(currentSub.plan);
  }, [currentSub]);

  const handleSelectPlan = async (plan: Plan) => {
    setCheckoutError(null);
    setProcessingPlanId(plan._id);
    try {
      if (currentSub) {
        if (currentPlanId === plan._id) {
          toast.info("You're already on this plan");
          setProcessingPlanId(null);
          return;
        }
        if (!currentSub.stripeSubscriptionId) {
          toast.error("Plan changes require a Stripe-backed subscription. Contact support to migrate.");
          setProcessingPlanId(null);
          return;
        }
        const previewRes = await api.post(`/subscriptions/${currentSub._id}/preview-change`, {
          planId: plan._id,
        });
        setCheckout({ kind: "change", planId: plan._id, preview: previewRes.data.data });
        setProcessingPlanId(null);
        return;
      }

      // No active subscription
      if (plan.price.amount === 0) {
        await api.post("/subscriptions", {
          planId: plan._id, billingCycle: plan.price.billingCycle,
        });
        toast.success("Subscribed to free plan");
        router.push("/teacher/subscription");
        return;
      }

      // ⭐ Pass affiliate code so the backend can attribute this subscription
      const affiliateCode = getStoredReferralCode();
      const checkoutRes = await api.post("/subscriptions/checkout", {
        planId: plan._id,
        provider: "stripe",
        affiliateCode: affiliateCode || undefined,
      });
      const data = checkoutRes.data.data;
      setCheckout({
        kind: "new", planId: plan._id,
        clientSecret: data.clientSecret,
        publishableKey: data.publishableKey,
        localSubscriptionId: data.localSubscriptionId,
      });
    } catch (e: any) {
      const msg = e?.response?.data?.message || "Failed to start checkout";
      toast.error(msg);
      setCheckoutError(msg);
    } finally {
      setProcessingPlanId(null);
    }
  };

  const handleConfirmChange = async () => {
    if (!checkout || checkout.kind !== "change" || !currentSub) return;
    setProcessingPlanId(checkout.planId);
    try {
      const r = await api.patch(`/subscriptions/${currentSub._id}/change-plan`, {
        planId: checkout.planId,
      });
      const { scheduled, effectiveAt } = r.data.data || {};
      if (scheduled && effectiveAt) {
        toast.success("Downgrade scheduled", {
          description: `Your new plan starts on ${fmtDate(effectiveAt)}.`,
        });
      } else {
        toast.success("Plan upgraded");
      }
      setCheckout(null);
      router.push("/teacher/subscription");
    } catch (e: any) {
      setCheckoutError(e?.response?.data?.message || "Failed to change plan");
    } finally {
      setProcessingPlanId(null);
    }
  };

  const handleStripeSuccess = () => {
    router.push("/teacher/subscription?success=1");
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
        <Button className="mt-6 h-11 rounded-xl bg-gradient-to-r from-[#0177FB] to-[#0156C7] font-bold text-white shadow-md" onClick={load}>
          <RefreshCw className="mr-1.5 h-4 w-4" /> Try again
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 py-4">
      <div className="rounded-2xl border border-slate-200/80 bg-gradient-to-br from-white to-slate-50/80 p-6 shadow-sm">
        <Link href="/teacher/subscription" className="inline-flex items-center gap-1 text-sm font-bold text-slate-600 hover:text-slate-900">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
        <div className="mt-3 flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-[#0177FB]">
              {currentSub ? "Change plan" : "Choose your plan"}
            </p>
            <h1 className="mt-1 text-2xl lg:text-3xl font-black tracking-tight text-slate-900">
              {currentSub ? "Pick a new plan" : "Find your fit"}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {currentSub
                ? "Upgrades apply immediately with proration. Downgrades start at the end of your current billing period."
                : "Start with a free trial. Upgrade anytime. Cancel with a click."}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {plans.map((plan) => {
          const isCurrent = currentPlanId === plan._id;
          const isFeatured = plan.isFeatured;
          return (
            <div
              key={plan._id}
              className={cn(
                "relative flex flex-col overflow-hidden rounded-2xl border-2 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg",
                isCurrent
                  ? "border-[#036B26] ring-4 ring-[#E7F6EC]"
                  : isFeatured
                  ? "border-[#0177FB] ring-2 ring-[#0177FB]/20"
                  : "border-slate-200"
              )}
            >
              {isFeatured && !isCurrent && (
                <div className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#0177FB] to-[#0156C7] px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-white shadow-sm">
                  <Sparkles className="h-2.5 w-2.5" /> Popular
                </div>
              )}
              {isCurrent && (
                <div className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full bg-[#E7F6EC] px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-[#036B26]">
                  <CheckCircle2 className="h-2.5 w-2.5" /> Current plan
                </div>
              )}

              <div className="border-b border-slate-100 p-6">
                {plan.badge && (
                  <p className="mb-2 inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                    {plan.badge}
                  </p>
                )}
                <h3 className="text-xl font-black tracking-tight text-slate-900">{plan.name}</h3>
                {plan.description && (
                  <p className="mt-1 line-clamp-2 text-xs text-slate-500">{plan.description}</p>
                )}
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-3xl font-black tracking-tight text-slate-900">
                    {plan.price.amount === 0 ? "Free" : money(plan.price.amount, plan.price.currency)}
                  </span>
                  {plan.price.amount > 0 && (
                    <span className="text-sm font-bold text-slate-500">/{cycleLabel(plan.price.billingCycle)}</span>
                  )}
                </div>
              </div>

              <div className="flex-1 p-6">
                <p className="mb-3 text-[10px] font-black uppercase tracking-wider text-slate-400">Includes</p>
                <ul className="space-y-1.5">
                  {Object.entries(plan.featureValues || {})
                    .filter(([, v]) => v === true || (typeof v === "number" && v > 0))
                    .slice(0, 8)
                    .map(([key, value]) => {
                      const meta = featureMeta[key];
                      return (
                        <li key={key} className="flex items-start gap-2 text-xs">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#036B26]" />
                          <span className="text-slate-700">
                            {meta?.label || key}
                            {typeof value === "number" && (
                              <span className="font-bold text-slate-900">
                                {value === 0 ? ": Unlimited" : `: ${value}${meta?.unit ? ` ${meta.unit}` : ""}`}
                              </span>
                            )}
                          </span>
                        </li>
                      );
                    })}
                </ul>
              </div>

              <div className="border-t border-slate-100 bg-slate-50/50 p-4">
                {isCurrent ? (
                  <Button disabled className="w-full h-11 rounded-lg bg-slate-200 font-bold text-slate-500">
                    <CheckCircle2 className="mr-2 h-4 w-4" /> Current plan
                  </Button>
                ) : (
                  <Button
                    onClick={() => handleSelectPlan(plan)}
                    disabled={processingPlanId === plan._id}
                    className={cn(
                      "w-full h-11 rounded-lg font-bold shadow-md transition-all hover:-translate-y-0.5",
                      isFeatured
                        ? "bg-gradient-to-r from-[#0177FB] to-[#0156C7] text-white shadow-[#0177FB]/25"
                        : "bg-slate-900 text-white hover:bg-slate-800"
                    )}
                  >
                    {processingPlanId === plan._id ? (
                      <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading…</>
                    ) : currentSub ? (
                      <><ArrowRight className="mr-2 h-4 w-4" /> Switch to {plan.name}</>
                    ) : plan.price.amount === 0 ? (
                      <><Zap className="mr-2 h-4 w-4" /> Start free</>
                    ) : (
                      <><CreditCard className="mr-2 h-4 w-4" /> Subscribe</>
                    )}
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <Dialog open={!!checkout && checkout.kind === "new"} onOpenChange={(o) => !o && setCheckout(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-black text-slate-900">
              <Lock className="h-5 w-5 text-[#0177FB]" /> Complete subscription
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Enter your card details to activate your plan.
            </DialogDescription>
          </DialogHeader>
          {checkoutError && (
            <div className="flex items-start gap-2 rounded-lg border border-[#FEE4E2] bg-[#FEF3F2] p-2.5 text-xs text-[#9E0A05]">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span className="font-bold">{checkoutError}</span>
            </div>
          )}
          {checkout && checkout.kind === "new" && (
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
              <StripePayForm
                planId={checkout.planId}
                localSubscriptionId={checkout.localSubscriptionId}
                onError={(msg) => setCheckoutError(msg)}
                onSuccess={handleStripeSuccess}
              />
            </Elements>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!checkout && checkout.kind === "change"} onOpenChange={(o) => !o && setCheckout(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-black text-slate-900">
              {checkout?.kind === "change" && checkout.preview.isUpgrade && (
                <><TrendingUp className="h-5 w-5 text-[#036B26]" /> Confirm upgrade</>
              )}
              {checkout?.kind === "change" && checkout.preview.isDowngrade && (
                <><TrendingDown className="h-5 w-5 text-[#5925DC]" /> Schedule downgrade</>
              )}
              {checkout?.kind === "change" && checkout.preview.isLateral && (
                <><CheckCircle2 className="h-5 w-5 text-[#0177FB]" /> Confirm plan change</>
              )}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              {checkout?.kind === "change" && checkout.preview.isUpgrade && "Your new plan starts immediately. You'll be charged the prorated difference today."}
              {checkout?.kind === "change" && checkout.preview.isDowngrade && "You keep your current plan until the end of the period you already paid for."}
              {checkout?.kind === "change" && checkout.preview.isLateral && "Your plan switches immediately. No charge."}
            </DialogDescription>
          </DialogHeader>

          {checkout?.kind === "change" && (
            <div className="space-y-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Current plan</span>
                  <span className="font-bold text-slate-900">
                    {plans.find((p) => p._id === checkout.preview.currentPlanId)?.name || "—"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">
                    {checkout.preview.isDowngrade ? "Downgrade to" : "New plan"}
                  </span>
                  <span className="font-bold text-slate-900">
                    {plans.find((p) => p._id === checkout.preview.newPlanId)?.name || "—"}
                  </span>
                </div>
                <div className="border-t border-slate-200 pt-2 flex items-center justify-between">
                  <span className="font-bold text-slate-900">Charge today</span>
                  <span className={cn(
                    "text-lg font-black tabular-nums",
                    checkout.preview.chargeToday === 0 ? "text-emerald-600" : "text-slate-900"
                  )}>
                    {checkout.preview.chargeToday === 0
                      ? "$0.00"
                      : money(checkout.preview.chargeToday, checkout.preview.currency)}
                  </span>
                </div>
                {checkout.preview.isDowngrade && (
                  <div className="border-t border-slate-200 pt-2 flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">New plan starts</span>
                    <span className="font-bold text-slate-900">
                      {fmtDate(checkout.preview.effectiveAt)}
                    </span>
                  </div>
                )}
              </div>

              <div className={cn(
                "rounded-lg border p-3 text-xs",
                checkout.preview.isUpgrade ? "border-[#0177FB]/20 bg-[#0177FB]/5 text-[#0177FB]"
                : checkout.preview.isDowngrade ? "border-amber-200 bg-amber-50 text-amber-800"
                : "border-slate-200 bg-slate-50 text-slate-700"
              )}>
                <Info className="mr-1 inline h-3 w-3" />
                {checkout.preview.isUpgrade && (
                  <>Your new plan takes effect <span className="font-bold">immediately</span>. Prorated charge applied today.</>
                )}
                {checkout.preview.isDowngrade && (
                  <>You keep{" "}<span className="font-bold">{plans.find((p) => p._id === checkout.preview.currentPlanId)?.name}</span>{" "}
                    until <span className="font-bold">{fmtDate(checkout.preview.effectiveAt)}</span>. Then switches to{" "}
                    <span className="font-bold">{plans.find((p) => p._id === checkout.preview.newPlanId)?.name}</span>. No charge today.</>
                )}
                {checkout.preview.isLateral && <>Same price — switches immediately. No charge.</>}
              </div>

              {checkoutError && (
                <div className="flex items-start gap-2 rounded-lg border border-[#FEE4E2] bg-[#FEF3F2] p-2.5 text-xs text-[#9E0A05]">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span className="font-bold">{checkoutError}</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" className="rounded-lg" onClick={() => setCheckout(null)}>
                  Cancel
                </Button>
                <Button
                  onClick={handleConfirmChange}
                  disabled={!!processingPlanId}
                  className={cn(
                    "rounded-lg font-bold text-white shadow-md",
                    checkout.preview.isDowngrade
                      ? "bg-gradient-to-r from-[#5925DC] to-[#4A1FAE] shadow-[#5925DC]/25"
                      : "bg-gradient-to-r from-[#0177FB] to-[#0156C7] shadow-[#0177FB]/25"
                  )}
                >
                  {processingPlanId ? (
                    <><Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> Updating…</>
                  ) : checkout.preview.isUpgrade ? (
                    <><TrendingUp className="mr-1.5 h-4 w-4" /> Confirm upgrade</>
                  ) : checkout.preview.isDowngrade ? (
                    <><Clock className="mr-1.5 h-4 w-4" /> Schedule downgrade</>
                  ) : (
                    <><CheckCircle2 className="mr-1.5 h-4 w-4" /> Confirm change</>
                  )}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PlansSkeleton() {
  return (
    <div className="flex flex-col gap-5 py-4">
      <div className="h-32 animate-pulse rounded-2xl bg-slate-100" />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-96 animate-pulse rounded-2xl bg-slate-100" />
        ))}
      </div>
    </div>
  );
}