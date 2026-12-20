// src/app/onboarding/complete-payment/page.tsx
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements, PaymentElement, useStripe, useElements,
} from "@stripe/react-stripe-js";
import {
  Lock, Loader2, Shield, AlertCircle, CheckCircle2, Check,
  Sparkles, ArrowRight, RefreshCw, RotateCcw, XCircle, CreditCard,
  Clock, Info,
} from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/api";
import { cn } from "@/lib/utils";
import { getStoredReferralCode, clearReferralCode } from "@/lib/affiliate-tracking";

const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || ""
);

// ═══════════════════════════════════════════════════════════════
// Types
// ═══════════════════════════════════════════════════════════════

interface PlanInfo {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  price: { amount: number; currency: string; billingCycle: "monthly" | "yearly" | "lifetime" };
  isFeatured?: boolean;
  featureValues?: Record<string, boolean | number | string>;
}

interface ActiveSub {
  _id: string;
  status: string;
  currentPeriodEnd?: string;
  plan?: PlanInfo;
  planSnapshot?: { name: string; price: { amount: number; currency: string; billingCycle: string } };
}

type Mode = "loading" | "error" | "pay" | "pick-plan" | "reactivate";
type Cycle = "monthly" | "yearly" | "lifetime";

// ═══════════════════════════════════════════════════════════════
// Shell — matches the modal's chrome
// ═══════════════════════════════════════════════════════════════

function OnboardingShell({
  stepLabel,
  title,
  subtitle,
  progressPct,
  children,
}: {
  stepLabel: string;
  title: string;
  subtitle: string;
  progressPct: number;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      {/* ══ Header ══ */}
      <div className="relative shrink-0 overflow-hidden bg-gradient-to-r from-[#0177fb] via-[#0156c7] to-[#0145b8]">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -right-16 -top-16 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute -left-16 -bottom-16 h-40 w-40 rounded-full bg-cyan-400/20 blur-2xl" />
        </div>

        <div className="relative px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[9px] font-black uppercase tracking-[0.15em] text-white/70">
                {stepLabel}
              </p>
              <h1 className="truncate text-sm font-black tracking-tight text-white sm:text-base">
                {title}
              </h1>
              <p className="hidden text-[11px] text-white/70 sm:block">{subtitle}</p>
            </div>

            <div className="hidden items-center gap-1 md:flex">
              {[1, 2, 3, 4].map((num, idx) => (
                <div key={num} className="flex items-center gap-1">
                  <div
                    className={cn(
                      "flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-black transition-all",
                      num < 4 && "bg-emerald-500 text-white",
                      num === 4 && "bg-white text-[#0156c7] shadow-md ring-2 ring-white/40",
                    )}
                  >
                    {num < 4 ? <Check className="h-3 w-3" strokeWidth={3} /> : "4"}
                  </div>
                  {idx < 3 && <div className="h-0.5 w-4 rounded-full bg-emerald-400" />}
                </div>
              ))}
            </div>

            <span className="shrink-0 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-black tabular-nums text-white md:hidden">
              {progressPct}%
            </span>
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-0 h-0.5 bg-white/10">
          <div
            className="h-full bg-gradient-to-r from-cyan-300 to-white transition-all duration-500 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <div className="flex-1 bg-gradient-to-br from-slate-50 via-blue-50/30 to-white">
        <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10 lg:py-12">
          {children}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Payment form
// ═══════════════════════════════════════════════════════════════

function PayForm({
  localSubscriptionId, onError, onSuccess,
}: {
  localSubscriptionId: string;
  onError: (msg: string) => void;
  onSuccess: () => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [ready, setReady] = useState(false);
  const [processing, setProcessing] = useState(false);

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
      clearReferralCode();
      try {
        await api.post(`/subscriptions/${localSubscriptionId}/verify`);
      } catch (vErr: any) {
        console.warn("Verify fallback:", vErr?.message);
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
        className="h-12 w-full rounded-xl bg-gradient-to-r from-[#0177fb] to-[#0156c7] text-base font-black text-white shadow-lg shadow-[#0177fb]/25 hover:-translate-y-0.5 hover:shadow-xl disabled:opacity-50 disabled:transform-none"
      >
        {processing ? (
          <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Processing…</>
        ) : (
          <><Lock className="mr-2 h-4 w-4" /> Complete payment</>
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

export default function CompletePaymentPage() {
  const router = useRouter();

  const [mode, setMode] = useState<Mode>("loading");
  const [error, setError] = useState<string | null>(null);

  const [plan, setPlan] = useState<PlanInfo | null>(null);
  const [plans, setPlans] = useState<PlanInfo[]>([]);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [localSubscriptionId, setLocalSubscriptionId] = useState<string | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [cancelledSub, setCancelledSub] = useState<ActiveSub | null>(null);
  const [reactivating, setReactivating] = useState(false);
  const [startingId, setStartingId] = useState<string | null>(null);
  const [cycleTab, setCycleTab] = useState<Cycle>("monthly");

  const bootstrap = useCallback(async () => {
    setMode("loading");
    setError(null);
    setPaymentError(null);
    setClientSecret(null);
    setLocalSubscriptionId(null);
    setCancelledSub(null);

    try {
      const activeRes = await api.get("/subscriptions/active").catch(() => ({
        data: { data: null },
      }));
      const active: ActiveSub | null = activeRes.data.data;

      if (active && ["active", "trialing", "past_due"].includes(active.status)) {
        router.replace("/teacher");
        return;
      }

      if (active && active.status === "canceled") {
        setCancelledSub(active);
        setMode("reactivate");
        return;
      }

      const [plansRes, profileRes] = await Promise.all([
        api.get("/plans?role=teacher"),
        api.get("/teacher-profile").catch(() => ({ data: { data: null } })),
      ]);

      const allPaidPlans: PlanInfo[] = (plansRes.data.data || []).filter(
        (p: any) => p.price.amount > 0 && p.isActive !== false
      );
      setPlans(allPaidPlans);

      if (allPaidPlans.length === 0) {
        setError("No paid plans are available right now. Please check back later.");
        setMode("error");
        return;
      }

      const profile = profileRes.data?.data;
      const selectedPlanId =
        profile?.selectedPlan && typeof profile.selectedPlan === "object"
          ? profile.selectedPlan._id
          : typeof profile?.selectedPlan === "string"
          ? profile.selectedPlan
          : null;

      let targetPlan = selectedPlanId
        ? allPaidPlans.find((p) => p._id === selectedPlanId)
        : null;

      if (!targetPlan && allPaidPlans.length === 1) {
        targetPlan = allPaidPlans[0];
      }

      if (!targetPlan) {
        setMode("pick-plan");
        return;
      }

      setPlan(targetPlan);
      await startCheckout(targetPlan);
    } catch (e: any) {
      setError(e?.response?.data?.message || "Failed to prepare payment");
      setMode("error");
    }
  }, [router]);

  const startCheckout = async (targetPlan: PlanInfo) => {
    setStartingId(targetPlan._id);
    setPaymentError(null);
    try {
      const affiliateCode = getStoredReferralCode();
      const checkoutRes = await api.post("/subscriptions/checkout", {
        planId: targetPlan._id,
        provider: "stripe",
        affiliateCode: affiliateCode || undefined,
      });
      setPlan(targetPlan);
      setClientSecret(checkoutRes.data.data.clientSecret);
      setLocalSubscriptionId(checkoutRes.data.data.localSubscriptionId);
      setMode("pay");
    } catch (e: any) {
      setError(e?.response?.data?.message || "Failed to start checkout");
      setMode("error");
    } finally {
      setStartingId(null);
    }
  };

  const handleReactivate = async () => {
    if (!cancelledSub) return;
    setReactivating(true);
    try {
      await api.patch(`/subscriptions/${cancelledSub._id}/uncancel`);
      toast.success("Subscription reactivated 🎉");
      router.replace("/teacher");
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to reactivate");
      setReactivating(false);
    }
  };

  const handlePaymentSuccess = () => {
    toast.success("Payment complete 🎉", {
      description: "Your teacher account is being activated…",
    });
    router.replace("/teacher");
  };

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  const groupedPlans = useMemo(
    () => ({
      monthly: plans.filter((p) => p.price.billingCycle === "monthly"),
      yearly: plans.filter((p) => p.price.billingCycle === "yearly"),
      lifetime: plans.filter((p) => p.price.billingCycle === "lifetime"),
    }),
    [plans]
  );

  const availableCycles = useMemo(() => {
    const cycles: Cycle[] = [];
    if (groupedPlans.monthly.length > 0) cycles.push("monthly");
    if (groupedPlans.yearly.length > 0) cycles.push("yearly");
    if (groupedPlans.lifetime.length > 0) cycles.push("lifetime");
    return cycles;
  }, [groupedPlans]);

  useEffect(() => {
    if (mode !== "pick-plan" || availableCycles.length === 0) return;
    if (!availableCycles.includes(cycleTab)) {
      setCycleTab(availableCycles[0]);
    }
  }, [mode, availableCycles, cycleTab]);

  const visiblePlans = groupedPlans[cycleTab] || [];

  if (mode === "loading") {
    return (
      <OnboardingShell
        stepLabel="Become a teacher · Step 4 of 4"
        title="Activate your account"
        subtitle="Preparing your payment…"
        progressPct={99}
      >
        <div className="flex flex-col items-center justify-center py-20">
          <div className="relative">
            <div className="absolute inset-0 animate-ping rounded-full bg-[#0177fb]/30" />
            <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-[#0177fb]/10">
              <Loader2 className="h-8 w-8 animate-spin text-[#0177fb]" />
            </div>
          </div>
          <p className="mt-4 text-sm font-medium text-slate-500">
            Preparing your payment…
          </p>
        </div>
      </OnboardingShell>
    );
  }

  if (mode === "error") {
    return (
      <OnboardingShell
        stepLabel="Become a teacher · Step 4 of 4"
        title="Activate your account"
        subtitle="Something went wrong"
        progressPct={75}
      >
        <div className="mx-auto max-w-md text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-100 text-red-600 shadow-sm">
            <AlertCircle className="h-8 w-8" />
          </div>
          <h2 className="mt-5 text-2xl font-black tracking-tight text-slate-900">
            Couldn&apos;t start payment
          </h2>
          <p className="mt-2 text-sm text-slate-500">{error}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Button onClick={bootstrap} className="rounded-xl font-bold">
              <RefreshCw className="mr-2 h-4 w-4" /> Try again
            </Button>
            <Link href="/">
              <Button variant="outline" className="rounded-xl font-bold">
                Back to homepage
              </Button>
            </Link>
          </div>
        </div>
      </OnboardingShell>
    );
  }

  if (mode === "reactivate" && cancelledSub) {
    const endDate = cancelledSub.currentPeriodEnd
      ? new Date(cancelledSub.currentPeriodEnd).toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
        })
      : "the end of your billing period";
    const planName =
      cancelledSub.plan?.name ||
      cancelledSub.planSnapshot?.name ||
      "Your subscription";

    return (
      <OnboardingShell
        stepLabel="Become a teacher · Step 4 of 4"
        title="Activate your account"
        subtitle="Your subscription is scheduled to end"
        progressPct={75}
      >
        <div className="mx-auto max-w-lg">
          <div className="mb-6 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 shadow-lg shadow-amber-500/20">
              <XCircle className="h-8 w-8" />
            </div>
            <h2 className="mt-4 text-2xl font-black tracking-tight text-slate-900">
              Your plan is ending
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Your <strong className="text-slate-700">{planName}</strong> subscription
              is scheduled to cancel on{" "}
              <strong className="text-slate-700">{endDate}</strong>.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              <Clock className="mr-1.5 inline h-4 w-4" />
              You&apos;ll lose access on <strong>{endDate}</strong> unless you
              reactivate or pick a new plan.
            </div>

            <div className="mt-5 space-y-2">
              <Button
                onClick={handleReactivate}
                disabled={reactivating}
                className="h-12 w-full rounded-xl bg-gradient-to-r from-[#0177fb] to-[#0156c7] font-bold text-white shadow-md shadow-[#0177fb]/25 hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-50 disabled:transform-none"
              >
                {reactivating ? (
                  <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Reactivating…</>
                ) : (
                  <><RotateCcw className="mr-2 h-4 w-4" /> Keep my subscription</>
                )}
              </Button>
              <Button
                onClick={() => setMode("pick-plan")}
                variant="outline"
                className="h-12 w-full rounded-xl font-bold"
              >
                Pick a different plan <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-slate-500">
            Want to compare plans?{" "}
            <Link
              href="/teacher/subscription/plans"
              className="font-bold text-[#0177fb] hover:underline"
            >
              View all plans →
            </Link>
          </p>
        </div>
      </OnboardingShell>
    );
  }

  if (mode === "pick-plan") {
    return (
      <OnboardingShell
        stepLabel="Become a teacher · Step 4 of 4"
        title="Choose your plan"
        subtitle="Pick the plan that fits your teaching"
        progressPct={75}
      >
        <div className="mx-auto max-w-4xl">
          <div className="mb-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0177fb] to-[#0156c7] text-white shadow-lg shadow-[#0177fb]/30">
              <Sparkles className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
              Pick your plan
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Choose a plan to activate your teacher account. You can change
              or cancel anytime.
            </p>
          </div>

          {availableCycles.length > 1 && (
            <div className="mb-6 flex justify-center">
              <div
                className={cn(
                  "grid gap-1 rounded-full bg-white p-1 shadow-sm ring-1 ring-slate-200",
                  availableCycles.length === 2
                    ? "grid-cols-2 w-[280px]"
                    : "grid-cols-3 w-[400px]"
                )}
              >
                {availableCycles.map((cycle) => (
                  <button
                    key={cycle}
                    onClick={() => setCycleTab(cycle)}
                    className={cn(
                      "rounded-full px-4 py-2 text-xs font-black capitalize transition-all",
                      cycleTab === cycle
                        ? "bg-[#0177fb] text-white shadow-md shadow-[#0177fb]/25"
                        : "text-slate-600 hover:bg-slate-100"
                    )}
                  >
                    {cycle}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div
            className={cn(
              "grid gap-4",
              visiblePlans.length === 1
                ? "grid-cols-1 max-w-md mx-auto"
                : visiblePlans.length === 2
                ? "md:grid-cols-2 max-w-2xl mx-auto"
                : "md:grid-cols-2 lg:grid-cols-3"
            )}
          >
            {visiblePlans.map((p) => {
              const busy = startingId === p._id;
              const isFeatured = p.isFeatured;
              const amount = p.price.amount % 1 === 0
                ? p.price.amount.toFixed(0)
                : p.price.amount.toFixed(2);

              return (
                <div
                  key={p._id}
                  className={cn(
                    "relative flex flex-col rounded-2xl border-2 bg-white p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg",
                    isFeatured
                      ? "border-[#0177fb] ring-4 ring-[#0177fb]/10"
                      : "border-slate-200 hover:border-[#0177fb]/40"
                  )}
                >
                  {isFeatured && (
                    <div className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#0177fb] to-[#0156c7] px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-white shadow-sm">
                      <Sparkles className="h-2.5 w-2.5" /> Popular
                    </div>
                  )}

                  <div>
                    <h3 className="text-lg font-black tracking-tight text-slate-900">
                      {p.name}
                    </h3>
                    {p.description && (
                      <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                        {p.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-3xl font-black tabular-nums text-slate-900">
                      {new Intl.NumberFormat("en-US", {
                        style: "currency",
                        currency: p.price.currency,
                        maximumFractionDigits: 0,
                      }).format(Number(amount))}
                    </span>
                    <span className="text-xs font-bold text-slate-500">
                      /{p.price.billingCycle === "monthly"
                        ? "mo"
                        : p.price.billingCycle === "yearly"
                        ? "yr"
                        : "once"}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1">
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                      <CheckCircle2 className="h-2.5 w-2.5" /> Cancel anytime
                    </span>
                  </div>

                  <div className="mt-5 flex-1" />
                  <Button
                    onClick={() => startCheckout(p)}
                    disabled={busy}
                    className="h-11 w-full rounded-xl bg-gradient-to-r from-[#0177fb] to-[#0156c7] font-bold text-white shadow-md shadow-[#0177fb]/25 hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-50 disabled:transform-none"
                  >
                    {busy ? (
                      <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading…</>
                    ) : (
                      <>Choose {p.name} <ArrowRight className="ml-2 h-4 w-4" /></>
                    )}
                  </Button>
                </div>
              );
            })}
          </div>

          <p className="mt-8 text-center text-xs text-slate-500">
            <Info className="mr-1 inline h-3 w-3" />
            Need to compare features?{" "}
            <Link
              href="/teacher/subscription/plans"
              className="font-bold text-[#0177fb] hover:underline"
            >
              View full comparison →
            </Link>
          </p>
        </div>
      </OnboardingShell>
    );
  }

  return (
    <OnboardingShell
      stepLabel="Become a teacher · Step 4 of 4"
      title="Activate your account"
      subtitle="One last step to unlock your teacher workspace"
      progressPct={90}
    >
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0177fb] to-[#0156c7] text-white shadow-lg shadow-[#0177fb]/30">
            <Sparkles className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
            You&apos;re almost there
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Complete your payment to unlock your entire teacher workspace.
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:items-start">
          <div className="space-y-3">
            {plan && (
              <div className="rounded-2xl border-2 border-[#0177fb]/30 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                    Your plan
                  </p>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#0177fb]/10 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-[#0177fb]">
                    <CheckCircle2 className="h-2.5 w-2.5" /> Selected
                  </span>
                </div>
                <p className="mt-1 text-2xl font-black tracking-tight text-slate-900">
                  {plan.name}
                </p>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-3xl font-black tabular-nums text-slate-900">
                    {new Intl.NumberFormat("en-US", {
                      style: "currency",
                      currency: plan.price.currency,
                    }).format(plan.price.amount)}
                  </span>
                  <span className="text-xs font-bold text-slate-500">
                    /{plan.price.billingCycle === "monthly"
                      ? "month"
                      : plan.price.billingCycle === "yearly"
                      ? "year"
                      : "once"}
                  </span>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setMode("pick-plan")}
                  className="mt-4 h-8 w-full rounded-lg text-xs font-bold"
                >
                  Change plan
                </Button>
              </div>
            )}

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                What happens next
              </p>
              <ul className="mt-3 space-y-2.5">
                <li className="flex items-start gap-2 text-xs text-slate-600">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  <span>Your teacher dashboard unlocks instantly</span>
                </li>
                <li className="flex items-start gap-2 text-xs text-slate-600">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  <span>Course creation, AI Studio, website builder ready</span>
                </li>
                <li className="flex items-start gap-2 text-xs text-slate-600">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  <span>Cancel or change plan anytime</span>
                </li>
                <li className="flex items-start gap-2 text-xs text-slate-600">
                  <Shield className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  <span>30-day money-back guarantee</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-[#0177fb]" />
              <p className="text-sm font-black uppercase tracking-wider text-slate-700">
                Payment details
              </p>
            </div>

            {paymentError && (
              <div className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span className="font-bold">{paymentError}</span>
              </div>
            )}

            {clientSecret && localSubscriptionId ? (
              <Elements
                stripe={stripePromise}
                options={{
                  clientSecret,
                  appearance: {
                    theme: "stripe",
                    variables: {
                      colorPrimary: "#0177fb",
                      borderRadius: "12px",
                      fontFamily: "system-ui, -apple-system, sans-serif",
                    },
                  },
                }}
              >
                <PayForm
                  localSubscriptionId={localSubscriptionId}
                  onError={(m) => setPaymentError(m)}
                  onSuccess={handlePaymentSuccess}
                />
              </Elements>
            ) : (
              <div className="flex flex-col items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-[#0177fb]" />
                <p className="mt-3 text-xs text-slate-500">
                  Loading payment form…
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </OnboardingShell>
  );
}