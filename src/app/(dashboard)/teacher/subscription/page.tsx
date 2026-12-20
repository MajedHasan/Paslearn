// app/teacher/subscription/page.tsx
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Crown, Loader2, RefreshCw, AlertCircle, CheckCircle2, XCircle,
  Clock, CreditCard, ArrowRight, Sparkles, Calendar, Zap, X, Info,
  TrendingUp, Eye, ExternalLink, Wallet, RotateCcw, BadgeCheck,
  PartyPopper, ShieldAlert, Puzzle, Bell,
} from "lucide-react";
import { format, differenceInDays } from "date-fns";
import { toast } from "sonner";
import api from "@/lib/api";
import { cn } from "@/lib/utils";
import { CompletePaymentDialog } from "../_components/complete-payment-dialog";
import { Confetti } from "./_components/confetti";

// ═══════════════════════════════════════════════════════════════
// Types
// ═══════════════════════════════════════════════════════════════

type SubStatus =
  | "pending" | "trialing" | "active" | "past_due" | "canceled" | "expired";

interface PlanInfo {
  _id?: string;
  name: string;
  slug: string;
  price: { amount: number; currency: string; billingCycle: string };
  featureValues: Record<string, boolean | number | string>;
}

interface Subscription {
  _id: string;
  plan: PlanInfo | string;
  planSnapshot?: {
    planId: string;
    name: string;
    slug: string;
    price: { amount: number; currency: string; billingCycle: string };
    featureValues: Record<string, boolean | number | string>;
  };
  status: SubStatus;
  billingCycle: "monthly" | "yearly" | "lifetime";
  startDate: string;
  endDate?: string;
  trialEndsAt?: string;
  currentPeriodStart: string;
  currentPeriodEnd?: string;
  canceledAt?: string;
  cancelAtPeriodEnd: boolean;
  expiredAt?: string;
  expireReason?: string;
  autoRenew: boolean;
  dunningAttempts: number;
  stripeSubscriptionId?: string;
  paypalSubscriptionId?: string;
  pendingPlanChange?: {
    planId: string;
    planName: string;
    planSlug: string;
    price: { amount: number; currency: string; billingCycle: string };
    effectiveAt: string;
  } | null;
  createdAt: string;
}

interface UsageMeter {
  featureKey: string;
  used: number;
  limit: number;
  remaining: number;
  unlimited: boolean;
  period: string;
  lastResetAt?: string;
}

interface FeatureValueEntry {
  value: boolean | number | string;
  source: "default" | "plan" | "addon" | "override" | "admin";
}

interface FeaturesMe {
  plan: { _id: string; name: string; slug: string } | null;
  addons: Array<{ _id: string; name: string; purchaseCount: number }>;
  values: Record<string, FeatureValueEntry>;
  raw: Record<string, boolean | number | string>;
}

interface FeatureMeta {
  key: string;
  label: string;
  description?: string;
  type: "boolean" | "number" | "text";
  unit?: string;
  category: string;
  sortOrder: number;
}

// ═══════════════════════════════════════════════════════════════
// Metadata
// ═══════════════════════════════════════════════════════════════

const STATUS_META: Record<SubStatus, {
  label: string;
  bg: string;
  text: string;
  dot: string;
  icon: any;
  description: string;
}> = {
  pending: {
    label: "Pending payment",
    bg: "bg-slate-100",
    text: "text-slate-700",
    dot: "bg-slate-400",
    icon: Clock,
    description: "Your subscription is waiting for payment to complete.",
  },
  trialing: {
    label: "Trial",
    bg: "bg-[#E0EAFF]",
    text: "text-[#0177FB]",
    dot: "bg-[#0177FB]",
    icon: Sparkles,
    description: "You're in your free trial period. Upgrade anytime to keep access.",
  },
  active: {
    label: "Active",
    bg: "bg-[#E7F6EC]",
    text: "text-[#036B26]",
    dot: "bg-[#036B26]",
    icon: CheckCircle2,
    description: "Your subscription is active and renewing.",
  },
  past_due: {
    label: "Payment issue",
    bg: "bg-[#FFF6E5]",
    text: "text-[#B54708]",
    dot: "bg-[#B54708]",
    icon: AlertCircle,
    description: "Your last payment failed. Update your payment method to keep access.",
  },
  canceled: {
    label: "Canceling",
    bg: "bg-[#FEF3F2]",
    text: "text-[#9E0A05]",
    dot: "bg-[#9E0A05]",
    icon: XCircle,
    description: "Your subscription is scheduled to end at the current period's end.",
  },
  expired: {
    label: "Expired",
    bg: "bg-slate-200",
    text: "text-slate-700",
    dot: "bg-slate-500",
    icon: XCircle,
    description: "Your subscription has ended. Resubscribe to regain access.",
  },
};

const CATEGORY_META: Record<string, { label: string; order: number }> = {
  content: { label: "Content", order: 1 },
  website: { label: "Website", order: 2 },
  marketing: { label: "Marketing", order: 3 },
  storage: { label: "Storage", order: 4 },
  ai: { label: "AI", order: 5 },
  advanced: { label: "Advanced", order: 6 },
  support: { label: "Support", order: 7 },
  custom: { label: "Custom", order: 8 },
};

function money(n: number, currency = "USD") {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency", currency, maximumFractionDigits: 2,
    }).format(n || 0);
  } catch {
    return `${currency} ${n.toFixed(2)}`;
  }
}

function getPlanInfo(sub: Subscription): PlanInfo | null {
  if (sub.planSnapshot) {
    return {
      name: sub.planSnapshot.name,
      slug: sub.planSnapshot.slug,
      price: sub.planSnapshot.price,
      featureValues: sub.planSnapshot.featureValues,
    };
  }
  if (sub.plan && typeof sub.plan === "object") return sub.plan as PlanInfo;
  return null;
}

function cycleLabel(cycle: string) {
  return cycle === "monthly" ? "month" : cycle === "yearly" ? "year" : "lifetime";
}

// ═══════════════════════════════════════════════════════════════
// Page
// ═══════════════════════════════════════════════════════════════

export default function TeacherSubscriptionPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const showSuccess = searchParams.get("success") === "1";

  const [sub, setSub] = useState<Subscription | null>(null);
  const [features, setFeatures] = useState<FeaturesMe | null>(null);
  const [featureMeta, setFeatureMeta] = useState<Record<string, FeatureMeta>>({});
  const [usage, setUsage] = useState<UsageMeter[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [polling, setPolling] = useState(false);
  const [processingAction, setProcessingAction] = useState<string | null>(null);
  const [pendingDialogOpen, setPendingDialogOpen] = useState(false);
  const [pendingPlanId, setPendingPlanId] = useState<string | null>(null);
  const [pendingPlanName, setPendingPlanName] = useState("");

  // ⭐ Celebration state
  const [showConfetti, setShowConfetti] = useState(false);
  const [showWelcomeCard, setShowWelcomeCard] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const [subRes, featuresRes, usageRes, metaRes] = await Promise.all([
        api.get("/subscriptions/active", { headers: { "Cache-Control": "no-store" } }),
        api.get("/features/me", { headers: { "Cache-Control": "no-store" } }),
        api.get("/usage/me", { headers: { "Cache-Control": "no-store" } }).catch(() => ({ data: { data: { meters: [] } } })),
        api.get("/plans/features-registry", { headers: { "Cache-Control": "no-store" } }).catch(() => ({ data: { data: [] } })),
      ]);

      setSub(subRes.data.data || null);
      setFeatures(featuresRes.data.data || null);
      setUsage((usageRes as any).data?.data?.meters || []);

      const metaMap: Record<string, FeatureMeta> = {};
      ((metaRes as any).data?.data || []).forEach((f: FeatureMeta) => {
        metaMap[f.key] = f;
      });
      setFeatureMeta(metaMap);
    } catch (e: any) {
      if (!silent) setError(e?.response?.data?.message || "Failed to load subscription");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // After Stripe redirect, poll for activation + celebrate
  useEffect(() => {
    if (!showSuccess) return;
    let cancelled = false;
    let attempts = 0;

    const poll = async () => {
      setPolling(true);
      while (!cancelled && attempts < 15) {
        attempts++;
        await new Promise((r) => setTimeout(r, 2000));
        if (cancelled) return;

        try {
          const r = await api.get("/subscriptions/active", {
            headers: { "Cache-Control": "no-store" },
          });
          const s = r.data.data;
          if (s && (s.status === "active" || s.status === "trialing" || s.status === "past_due")) {
            setSub(s);
            if (s.status === "active") {
              setPolling(false);
              // ⭐ Celebrate
              setShowConfetti(true);
              setShowWelcomeCard(true);
              toast.success("Subscription activated 🎉");
              router.replace("/teacher/subscription");
              setTimeout(() => load(true), 500);
              // Auto-dismiss welcome card after 9s
              setTimeout(() => setShowWelcomeCard(false), 9000);
              return;
            }
          }
        } catch {}
      }
      if (!cancelled) {
        setPolling(false);
        router.replace("/teacher/subscription");
      }
    };
    poll();
    return () => { cancelled = true; };
  }, [showSuccess, router, load]);

  // ⭐ Derived values
  const plan = sub ? getPlanInfo(sub) : null;
  const trialDaysLeft =
    sub?.status === "trialing" && sub.trialEndsAt
      ? differenceInDays(new Date(sub.trialEndsAt), new Date())
      : null;
  const renewalDaysLeft =
    sub?.currentPeriodEnd && (sub.status === "active" || sub.status === "past_due")
      ? differenceInDays(new Date(sub.currentPeriodEnd), new Date())
      : null;
  const cancelDaysLeft =
    sub?.status === "canceled" && sub.currentPeriodEnd
      ? differenceInDays(new Date(sub.currentPeriodEnd), new Date())
      : null;

  const handleCancel = async () => {
    if (!sub) return;
    setProcessingAction("cancel");
    try {
      await api.patch(`/subscriptions/${sub._id}/cancel`);
      toast.success("Subscription scheduled to cancel at period end");
      setShowCancelDialog(false);
      await load(true);
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to cancel");
    } finally {
      setProcessingAction(null);
    }
  };

  const handleUncancel = async () => {
    if (!sub) return;
    setProcessingAction("uncancel");
    try {
      await api.patch(`/subscriptions/${sub._id}/uncancel`);
      toast.success("Subscription reactivated — you're back on");
      await load(true);
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to reactivate");
    } finally {
      setProcessingAction(null);
    }
  };

  const handleReactivate = async () => {
    if (!sub) return;
    setProcessingAction("reactivate");
    try {
      await api.patch(`/subscriptions/${sub._id}/reactivate`);
      toast.success("Subscription reactivated");
      await load(true);
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to reactivate");
    } finally {
      setProcessingAction(null);
    }
  };

  const handleOpenPortal = async () => {
    setProcessingAction("portal");
    try {
      const r = await api.post("/subscriptions/billing-portal", {
        returnUrl: `${window.location.origin}/teacher/subscription`,
      });
      window.location.href = r.data.data.url;
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to open billing portal");
      setProcessingAction(null);
    }
  };

  const handleCancelPendingChange = async () => {
    if (!sub) return;
    setProcessingAction("cancelPending");
    try {
      await api.post(`/subscriptions/${sub._id}/cancel-pending-change`);
      toast.success("Scheduled change cancelled");
      await load(true);
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to cancel scheduled change");
    } finally {
      setProcessingAction(null);
    }
  };

  if (loading) return <SubscriptionSkeleton />;

  if (error) {
    return (
      <div className="flex flex-col items-center py-24 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FEF3F2] to-[#FEE4E2] shadow-lg">
          <AlertCircle className="h-8 w-8 text-[#9E0A05]" />
        </div>
        <h2 className="mt-5 text-xl font-black tracking-tight text-slate-900">
          Couldn&apos;t load subscription
        </h2>
        <p className="mt-1 max-w-md text-sm text-slate-500">{error}</p>
        <Button
          className="mt-6 h-11 rounded-xl bg-gradient-to-r from-[#0177FB] to-[#0156C7] font-bold text-white shadow-md shadow-[#0177FB]/25"
          onClick={() => load()}
        >
          <RefreshCw className="mr-1.5 h-4 w-4" /> Try again
        </Button>
      </div>
    );
  }

  if (polling) return <ProcessingSkeleton />;

  return (
    <div className="flex flex-col gap-4 py-4">
      {/* ⭐ Confetti */}
      <Confetti active={showConfetti} />

      {/* HERO */}
      <div className="rounded-2xl border border-slate-200/80 bg-gradient-to-br from-white to-slate-50/80 p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-[#0177FB]">
              Platform subscription
            </p>
            <h1 className="mt-1 text-2xl lg:text-3xl font-black tracking-tight text-slate-900">
              My plan
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Manage your Paslearn subscription, view usage, and download invoices.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/teacher/subscription/invoices">
              <Button variant="outline" className="rounded-lg">
                <ExternalLink className="mr-1.5 h-4 w-4" /> Invoices
              </Button>
            </Link>
            <Link href="/teacher/subscription/plans">
              <Button className="rounded-lg bg-gradient-to-r from-[#0177FB] to-[#0156C7] font-bold text-white shadow-md shadow-[#0177FB]/25 hover:from-[#0156C7] hover:to-[#014bb0]">
                <Sparkles className="mr-1.5 h-4 w-4" /> {sub ? "Change plan" : "Choose a plan"}
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* ⭐ SUCCESS WELCOME CARD (dismissable) */}
      {showWelcomeCard && sub && sub.status === "active" && (
        <div className="relative overflow-hidden rounded-2xl border-2 border-emerald-300 bg-gradient-to-br from-emerald-50 via-white to-teal-50 p-5 shadow-lg">
          <div className="absolute -right-16 -top-16 h-40 w-40 rounded-full bg-emerald-400/20 blur-3xl" />
          <button
            onClick={() => setShowWelcomeCard(false)}
            className="absolute right-3 top-3 rounded-lg p-1.5 text-emerald-700 hover:bg-emerald-100"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="relative flex items-start gap-4 pr-8">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/30">
              <PartyPopper className="h-7 w-7" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-lg font-black tracking-tight text-emerald-900">
                You&apos;re all set! 🎉
              </p>
              <p className="mt-0.5 text-sm text-emerald-800">
                Your <span className="font-bold">{plan?.name || "subscription"}</span> is
                now active. Every feature is ready to go — dive in.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link href="/teacher/courses">
                  <Button
                    size="sm"
                    className="rounded-lg bg-emerald-600 font-bold text-white hover:bg-emerald-700"
                  >
                    Create your first course
                    <ArrowRight className="ml-1 h-3.5 w-3.5" />
                  </Button>
                </Link>
                <Link href="/teacher/subscription/addons">
                  <Button size="sm" variant="outline" className="rounded-lg border-emerald-300 bg-white/70">
                    <Puzzle className="mr-1 h-3.5 w-3.5" /> Explore addons
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {!sub ? (
        <NoSubscriptionCard />
      ) : (
        <>
          {/* ⭐ PAST DUE BANNER */}
          {sub.status === "past_due" && (
            <div className="flex items-start gap-3 rounded-2xl border-2 border-[#FFE1C7] bg-gradient-to-br from-[#FFF6E5] via-white to-amber-50 p-4 shadow-sm">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#B54708] text-white">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-black text-[#B54708]">
                  Payment failed — action needed
                </p>
                <p className="mt-0.5 text-xs text-[#B54708]/80">
                  We couldn&apos;t charge your card
                  {sub.dunningAttempts > 0 && ` (${sub.dunningAttempts} attempt${sub.dunningAttempts === 1 ? "" : "s"})`}.
                  Update your payment method now to avoid losing access
                  {sub.currentPeriodEnd &&
                    ` on ${format(new Date(sub.currentPeriodEnd), "MMM d")}`}.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    onClick={handleOpenPortal}
                    disabled={processingAction === "portal"}
                    className="rounded-lg bg-[#B54708] font-bold text-white hover:bg-[#8C3A06]"
                  >
                    {processingAction === "portal" ? (
                      <><Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> Opening…</>
                    ) : (
                      <><CreditCard className="mr-1.5 h-3.5 w-3.5" /> Update payment method</>
                    )}
                  </Button>
                  <Link href="/teacher/subscription/plans">
                    <Button
                      size="sm"
                      variant="outline"
                      className="rounded-lg border-[#FFE1C7] bg-white/70 font-bold text-[#B54708] hover:bg-white"
                    >
                      <TrendingUp className="mr-1.5 h-3.5 w-3.5" /> Change plan
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* ⭐ TRIAL COUNTDOWN BANNER */}
          {sub.status === "trialing" && trialDaysLeft !== null && trialDaysLeft <= 7 && (
            <TrialCountdownBanner
              daysLeft={trialDaysLeft}
              trialEndsAt={sub.trialEndsAt!}
            />
          )}

          {/* ⭐ CANCEL-AT-PERIOD-END BANNER */}
          {sub.status === "canceled" && (
            <div className="flex items-start gap-3 rounded-2xl border-2 border-[#FEE4E2] bg-gradient-to-br from-[#FEF3F2] via-white to-rose-50 p-4 shadow-sm">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#9E0A05] text-white">
                <XCircle className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-black text-[#9E0A05]">
                  Subscription ending
                  {cancelDaysLeft !== null && cancelDaysLeft >= 0 && (
                    <> in {cancelDaysLeft} day{cancelDaysLeft === 1 ? "" : "s"}</>
                  )}
                </p>
                <p className="mt-0.5 text-xs text-[#9E0A05]/80">
                  {sub.currentPeriodEnd ? (
                    <>
                      You&apos;ll lose access to your plan features and any active
                      addons on{" "}
                      <span className="font-bold">
                        {format(new Date(sub.currentPeriodEnd), "MMMM d, yyyy")}
                      </span>
                      . Changed your mind?
                    </>
                  ) : (
                    "Your subscription is scheduled to end. Changed your mind?"
                  )}
                </p>
                <Button
                  size="sm"
                  onClick={handleUncancel}
                  disabled={processingAction === "uncancel"}
                  className="mt-3 rounded-lg bg-[#036B26] font-bold text-white hover:bg-[#025020]"
                >
                  {processingAction === "uncancel" ? (
                    <><Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> Reactivating…</>
                  ) : (
                    <><RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Keep my subscription</>
                  )}
                </Button>
              </div>
            </div>
          )}

          {/* ⭐ PENDING DOWNGRADE BANNER */}
          {sub.pendingPlanChange && (
            <div className="flex items-start gap-3 rounded-2xl border-2 border-amber-200 bg-gradient-to-br from-amber-50 via-white to-orange-50 p-4 shadow-sm">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <Clock className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-black text-amber-900">
                  Downgrade scheduled
                </p>
                <p className="mt-0.5 text-xs text-amber-800">
                  You&apos;ll keep{" "}
                  <span className="font-bold">{plan?.name || "your current plan"}</span>{" "}
                  until{" "}
                  <span className="font-bold">
                    {new Date(sub.pendingPlanChange.effectiveAt).toLocaleDateString("en-US", {
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                  . Your plan will then switch to{" "}
                  <span className="font-bold">{sub.pendingPlanChange.planName}</span>.
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={handleCancelPendingChange}
                disabled={!!processingAction}
                className="shrink-0 rounded-lg border-amber-300 bg-white/70 font-bold text-amber-900 hover:bg-white"
              >
                {processingAction === "cancelPending" ? (
                  <><Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> Canceling…</>
                ) : (
                  <><X className="mr-1 h-3.5 w-3.5" /> Cancel change</>
                )}
              </Button>
            </div>
          )}

          {/* ⭐ STATUS CARD — with renews-in pill */}
          <SubscriptionStatusCard
            sub={sub}
            plan={plan}
            renewalDaysLeft={renewalDaysLeft}
            onCancel={() => setShowCancelDialog(true)}
            onUncancel={handleUncancel}
            onReactivate={handleReactivate}
            processingAction={processingAction}
            onCompletePayment={() => {
              if (plan) {
                setPendingPlanId(
                  (sub as any).planSnapshot?.planId ||
                    (sub as any).plan?._id ||
                    (sub as any).plan
                );
                setPendingPlanName(plan.name);
                setPendingDialogOpen(true);
              }
            }}
          />

          {/* ⭐ ADDONS CTA */}
          <Link href="/teacher/subscription/addons">
            <div className="group relative overflow-hidden rounded-2xl border-2 border-[#0177FB]/20 bg-gradient-to-br from-[#0177FB]/5 via-white to-violet-500/5 p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#0177FB]/40 hover:shadow-lg">
              <div className="absolute -right-12 -top-12 h-32 w-32 rounded-full bg-[#0177FB]/10 blur-2xl transition-transform group-hover:scale-125" />
              <div className="relative flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0177FB] to-[#0156C7] text-white shadow-lg shadow-[#0177FB]/30">
                    <Puzzle className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-sm font-black text-slate-900">
                      Supercharge your plan
                    </p>
                    <p className="text-xs text-slate-500">
                      Buy addons for more storage, AI credits, and priority support.
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-5 w-5 shrink-0 text-[#0177FB] transition-transform group-hover:translate-x-1" />
              </div>
            </div>
          </Link>

          {features && (
            <FeaturesCard features={features} featureMeta={featureMeta} />
          )}

          {usage.length > 0 && (
            <UsageCard usage={usage} featureMeta={featureMeta} />
          )}

          {features && features.addons.length > 0 && (
            <AddonsCard addons={features.addons} />
          )}
        </>
      )}

      {/* CANCEL CONFIRMATION DIALOG */}
      {showCancelDialog && sub && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          onClick={() => setShowCancelDialog(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FEF3F2] text-[#9E0A05]">
                <XCircle className="h-5 w-5" />
              </div>
              <div>
                <p className="text-base font-black text-slate-900">
                  Cancel your subscription?
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  You&apos;ll keep full access until the end of your current billing
                  period. No further charges will occur.
                </p>
              </div>
            </div>

            {sub.currentPeriodEnd && (
              <div className="mt-4 rounded-lg border border-[#FEE4E2] bg-[#FEF3F2] p-3 text-xs text-[#9E0A05]">
                <p className="font-bold">Access ends on:</p>
                <p className="mt-0.5">
                  {format(new Date(sub.currentPeriodEnd), "MMMM d, yyyy")}
                </p>
              </div>
            )}

            {features && features.addons.length > 0 && (
              <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                <p className="font-bold">
                  {features.addons.length} active addon
                  {features.addons.length === 1 ? "" : "s"} will also expire
                </p>
                <p className="mt-0.5">
                  You&apos;ll need to re-purchase them if you re-subscribe later.
                </p>
              </div>
            )}

            <div className="mt-5 flex justify-end gap-2">
              <Button
                variant="outline"
                className="rounded-lg"
                onClick={() => setShowCancelDialog(false)}
                disabled={processingAction === "cancel"}
              >
                Keep subscription
              </Button>
              <Button
                className="rounded-lg bg-[#9E0A05] font-bold text-white hover:bg-[#7A0704]"
                onClick={handleCancel}
                disabled={processingAction === "cancel"}
              >
                {processingAction === "cancel" ? (
                  <><Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> Canceling…</>
                ) : (
                  <><XCircle className="mr-1.5 h-4 w-4" /> Yes, cancel</>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {pendingPlanId && (
        <CompletePaymentDialog
          open={pendingDialogOpen}
          onOpenChange={setPendingDialogOpen}
          planId={pendingPlanId}
          planName={pendingPlanName}
          onCompleted={() => load(true)}
        />
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Subcomponents
// ═══════════════════════════════════════════════════════════════

function TrialCountdownBanner({
  daysLeft,
  trialEndsAt,
}: {
  daysLeft: number;
  trialEndsAt: string;
}) {
  // Escalating urgency: red at 0-1, amber at 2-3, blue at 4-7
  const tier: "critical" | "warning" | "info" =
    daysLeft <= 1 ? "critical" : daysLeft <= 3 ? "warning" : "info";

  const styles = {
    critical: {
      border: "border-[#FEE4E2]",
      bg: "from-[#FEF3F2] via-white to-rose-50",
      iconBg: "bg-[#9E0A05]",
      text: "text-[#9E0A05]",
      button: "bg-[#9E0A05] hover:bg-[#7A0704]",
    },
    warning: {
      border: "border-[#FFE1C7]",
      bg: "from-[#FFF6E5] via-white to-amber-50",
      iconBg: "bg-[#B54708]",
      text: "text-[#B54708]",
      button: "bg-[#B54708] hover:bg-[#8C3A06]",
    },
    info: {
      border: "border-[#E0EAFF]",
      bg: "from-[#E0EAFF] via-white to-blue-50",
      iconBg: "bg-[#0177FB]",
      text: "text-[#0177FB]",
      button: "bg-[#0177FB] hover:bg-[#0156C7]",
    },
  }[tier];

  const headline =
    daysLeft < 0
      ? "Your trial has ended"
      : daysLeft === 0
      ? "Your trial ends today"
      : daysLeft === 1
      ? "Your trial ends tomorrow"
      : `Your trial ends in ${daysLeft} days`;

  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-2xl border-2 p-4 shadow-sm bg-gradient-to-br",
        styles.border,
        styles.bg
      )}
    >
      <div
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white",
          styles.iconBg
        )}
      >
        <Clock className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className={cn("text-sm font-black", styles.text)}>{headline}</p>
        <p className={cn("mt-0.5 text-xs opacity-80", styles.text)}>
          Trial ends{" "}
          {format(new Date(trialEndsAt), "MMMM d, yyyy")}. Add a payment method to
          keep access — no interruption, no surprises.
        </p>
        <Link href="/teacher/subscription/plans">
          <Button
            size="sm"
            className={cn("mt-3 rounded-lg font-bold text-white", styles.button)}
          >
            <Zap className="mr-1.5 h-3.5 w-3.5" /> Add payment method
          </Button>
        </Link>
      </div>
    </div>
  );
}

function NoSubscriptionCard() {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center shadow-sm">
      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-[#0177FB] to-[#0156C7] text-white shadow-lg shadow-[#0177FB]/30">
        <Crown className="h-10 w-10" />
      </div>
      <h2 className="mt-5 text-2xl font-black tracking-tight text-slate-900">
        You don&apos;t have a plan yet
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
        Choose a plan to unlock course creation, AI Studio, website builder, and
        more. Start with a free trial — no card required.
      </p>
      <Link href="/teacher/subscription/plans">
        <Button className="mt-6 h-12 rounded-xl bg-gradient-to-r from-[#0177FB] to-[#0156C7] text-base font-bold text-white shadow-md shadow-[#0177FB]/25 hover:-translate-y-0.5 hover:shadow-lg transition-all">
          <Sparkles className="mr-2 h-4 w-4" /> Browse plans
        </Button>
      </Link>
    </div>
  );
}

function SubscriptionStatusCard({
  sub,
  plan,
  renewalDaysLeft,
  onCancel,
  onUncancel,
  onReactivate,
  processingAction,
  onCompletePayment,
}: {
  sub: Subscription;
  plan: PlanInfo | null;
  renewalDaysLeft: number | null;
  onCancel: () => void;
  onUncancel: () => void;
  onReactivate: () => void;
  processingAction: string | null;
  onCompletePayment: () => void;
}) {
  const meta = STATUS_META[sub.status];
  const Icon = meta.icon;
  const periodEnd = sub.currentPeriodEnd || sub.endDate;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
      {/* Status banner */}
      <div className={cn("border-b px-6 py-4", meta.bg, `border-${meta.text.replace("text-", "")}`)}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={cn("flex h-10 w-10 items-center justify-center rounded-xl bg-white/60 backdrop-blur-sm", meta.text)}>
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className={cn("text-sm font-black", meta.text)}>{meta.label}</p>
                {sub.cancelAtPeriodEnd && sub.status === "canceled" && (
                  <span className="rounded-full bg-white/60 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#9E0A05]">
                    Cancel at period end
                  </span>
                )}
                {/* ⭐ Renews-in pill */}
                {renewalDaysLeft !== null &&
                  sub.status === "active" &&
                  !sub.cancelAtPeriodEnd && (
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wider",
                        renewalDaysLeft <= 7
                          ? "bg-white/70 text-[#B54708]"
                          : "bg-white/50 text-[#036B26]"
                      )}
                    >
                      <Bell className="h-2.5 w-2.5" />
                      {renewalDaysLeft <= 0
                        ? "Renews today"
                        : renewalDaysLeft === 1
                        ? "Renews tomorrow"
                        : `Renews in ${renewalDaysLeft} days`}
                    </span>
                  )}
              </div>
              <p className={cn("text-xs", meta.text, "opacity-80")}>{meta.description}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {sub.status === "pending" && (
              <Button
                size="sm"
                onClick={onCompletePayment}
                className="rounded-lg bg-gradient-to-r from-[#0177FB] to-[#0156C7] font-bold text-white shadow-sm"
              >
                <CreditCard className="mr-1.5 h-3.5 w-3.5" /> Complete payment
              </Button>
            )}
            {sub.status === "trialing" && (
              <Link href="/teacher/subscription/plans">
                <Button size="sm" className="rounded-lg bg-gradient-to-r from-[#0177FB] to-[#0156C7] font-bold text-white shadow-sm">
                  <Zap className="mr-1.5 h-3.5 w-3.5" /> Upgrade now
                </Button>
              </Link>
            )}
            {sub.status === "active" && !sub.cancelAtPeriodEnd && (
              <Button
                size="sm"
                variant="outline"
                onClick={onCancel}
                disabled={processingAction === "cancel"}
                className="rounded-lg bg-white/60 border-white"
              >
                {processingAction === "cancel" ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <X className="mr-1.5 h-3.5 w-3.5" />}
                Cancel
              </Button>
            )}
            {sub.status === "canceled" && (
              <Button
                size="sm"
                onClick={onUncancel}
                disabled={processingAction === "uncancel"}
                className="rounded-lg bg-white/60 font-bold text-slate-900 hover:bg-white"
              >
                {processingAction === "uncancel" ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="mr-1.5 h-3.5 w-3.5" />}
                Keep subscription
              </Button>
            )}
            {sub.status === "expired" && (
              <Button
                size="sm"
                onClick={onReactivate}
                disabled={processingAction === "reactivate"}
                className="rounded-lg bg-white font-bold text-[#0177FB] hover:bg-white/90"
              >
                {processingAction === "reactivate" ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Zap className="mr-1.5 h-3.5 w-3.5" />}
                Reactivate
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Details */}
      <div className="p-6">
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Plan</p>
            <p className="mt-1 text-2xl font-black tracking-tight text-slate-900">
              {plan?.name || "—"}
            </p>
            {plan && (
              <p className="mt-0.5 text-sm text-slate-600">
                {money(plan.price.amount, plan.price.currency)}
                <span className="text-slate-400"> / {cycleLabel(sub.billingCycle)}</span>
              </p>
            )}
          </div>

          <div className="space-y-3">
            {sub.status === "trialing" && sub.trialEndsAt && (
              <InfoRow
                icon={Sparkles}
                label="Trial ends"
                value={
                  <>
                    {format(new Date(sub.trialEndsAt), "MMM d, yyyy")}
                    {(() => {
                      const d = differenceInDays(new Date(sub.trialEndsAt), new Date());
                      return d >= 0 ? (
                        <span className="ml-2 text-xs font-bold text-[#0177FB]">
                          ({d} day{d === 1 ? "" : "s"} left)
                        </span>
                      ) : null;
                    })()}
                  </>
                }
              />
            )}

            {periodEnd && (
              <InfoRow
                icon={Calendar}
                label={sub.cancelAtPeriodEnd ? "Access ends" : "Next renewal"}
                value={
                  <>
                    {format(new Date(periodEnd), "MMM d, yyyy")}
                    {renewalDaysLeft !== null && !sub.cancelAtPeriodEnd && renewalDaysLeft >= 0 && (
                      <span className="ml-2 text-xs font-bold text-slate-500">
                        (in {renewalDaysLeft} day{renewalDaysLeft === 1 ? "" : "s"})
                      </span>
                    )}
                  </>
                }
              />
            )}

            <InfoRow
              icon={RotateCcw}
              label="Auto-renew"
              value={sub.autoRenew ? "Enabled" : "Disabled"}
            />

            {(sub.stripeSubscriptionId || sub.paypalSubscriptionId) && (
              <InfoRow
                icon={CreditCard}
                label="Provider"
                value={
                  <span className="inline-flex items-center gap-2">
                    {sub.stripeSubscriptionId && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#0177FB]/10 px-2 py-0.5 text-[10px] font-black text-[#0177FB]">
                        <CreditCard className="h-2.5 w-2.5" /> Stripe
                      </span>
                    )}
                    {sub.paypalSubscriptionId && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#003087]/10 px-2 py-0.5 text-[10px] font-black text-[#003087]">
                        <CreditCard className="h-2.5 w-2.5" /> PayPal
                      </span>
                    )}
                  </span>
                }
              />
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          <Link href="/teacher/subscription/plans">
            <Button size="sm" variant="outline" className="rounded-lg">
              <TrendingUp className="mr-1.5 h-3.5 w-3.5" />
              {sub.status === "trialing" ? "Upgrade plan" : "Change plan"}
            </Button>
          </Link>
          <Link href="/teacher/subscription/invoices">
            <Button size="sm" variant="outline" className="rounded-lg">
              <Eye className="mr-1.5 h-3.5 w-3.5" /> View invoices
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

function FeaturesCard({
  features,
  featureMeta,
}: {
  features: FeaturesMe;
  featureMeta: Record<string, FeatureMeta>;
}) {
  const grouped = useMemo(() => {
    const groups: Record<string, Array<{ key: string; value: boolean | number | string; source: string; meta?: FeatureMeta }>> = {};
    for (const [key, entry] of Object.entries(features.values)) {
      if (entry.source === "default") continue;
      const meta = featureMeta[key];
      const category = meta?.category || "custom";
      if (!groups[category]) groups[category] = [];
      groups[category].push({ key, value: entry.value, source: entry.source, meta });
    }
    return groups;
  }, [features, featureMeta]);

  const categories = Object.keys(grouped).sort((a, b) => {
    return (CATEGORY_META[a]?.order || 99) - (CATEGORY_META[b]?.order || 99);
  });

  if (categories.length === 0) return null;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
      <div className="border-b border-slate-100 bg-gradient-to-br from-white to-slate-50/80 px-6 py-4">
        <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-wider text-slate-700">
          <BadgeCheck className="h-4 w-4 text-[#0177FB]" />
          Your plan includes
        </h2>
      </div>
      <div className="p-6 space-y-4">
        {categories.map((cat) => {
          const items = grouped[cat];
          const meta = CATEGORY_META[cat] || { label: cat };
          return (
            <div key={cat}>
              <p className="mb-2 text-[10px] font-black uppercase tracking-wider text-slate-400">
                {meta.label}
              </p>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {items.map(({ key, value, source, meta: fm }) => {
                  if (typeof value === "boolean" && !value) return null;
                  return (
                    <div
                      key={key}
                      className="flex items-center gap-2 rounded-lg border border-slate-100 bg-slate-50/60 px-3 py-2"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#036B26]" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-slate-900">
                          {fm?.label || key}
                        </p>
                        {typeof value === "number" && (
                          <p className="text-[10px] font-black tabular-nums text-slate-600">
                            {value === 0 ? "Unlimited" : `${value}${fm?.unit ? ` ${fm.unit}` : ""}`}
                          </p>
                        )}
                        {source === "addon" && (
                          <p className="text-[9px] font-bold text-[#5925DC]">+ Addon</p>
                        )}
                        {source === "override" && (
                          <p className="text-[9px] font-bold text-[#B54708]">Override</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function UsageCard({
  usage,
  featureMeta,
}: {
  usage: UsageMeter[];
  featureMeta: Record<string, FeatureMeta>;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
      <div className="border-b border-slate-100 bg-gradient-to-br from-white to-slate-50/80 px-6 py-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-wider text-slate-700">
            <Zap className="h-4 w-4 text-[#FF7E02]" />
            Usage this period
          </h2>
          {usage[0]?.period && (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-black text-slate-600">
              {usage[0].period}
            </span>
          )}
        </div>
      </div>
      <div className="p-6 grid gap-3 sm:grid-cols-2">
        {usage.map((m) => {
          const meta = featureMeta[m.featureKey];
          const label = meta?.label || m.featureKey;
          const unit = meta?.unit || "";
          const pct = m.unlimited ? 0 : Math.min(100, (m.used / m.limit) * 100);
          const over = !m.unlimited && m.used >= m.limit;
          const nearing = !m.unlimited && pct >= 80 && !over;

          return (
            <div key={m.featureKey} className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-900">{label}</p>
                {m.unlimited ? (
                  <span className="rounded-full bg-[#E7F6EC] px-2 py-0.5 text-[9px] font-black uppercase text-[#036B26]">
                    Unlimited
                  </span>
                ) : (
                  <span className={cn(
                    "rounded-full px-2 py-0.5 text-[9px] font-black uppercase",
                    over ? "bg-[#FEF3F2] text-[#9E0A05]" :
                    nearing ? "bg-[#FFF6E5] text-[#B54708]" :
                    "bg-slate-100 text-slate-600"
                  )}>
                    {over ? "Over limit" : nearing ? "Nearing" : "OK"}
                  </span>
                )}
              </div>
              <p className="mt-2 text-2xl font-black tabular-nums text-slate-900">
                {m.used}
                {!m.unlimited && <span className="text-sm text-slate-400"> / {m.limit}</span>}
                {unit && <span className="ml-1 text-xs font-semibold text-slate-500">{unit}</span>}
              </p>
              {!m.unlimited && (
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={cn(
                      "h-full rounded-full",
                      over ? "bg-[#9E0A05]" : nearing ? "bg-[#FF7E02]" : "bg-[#0177FB]"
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
  );
}

function AddonsCard({ addons }: { addons: FeaturesMe["addons"] }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
      <div className="border-b border-slate-100 bg-gradient-to-br from-white to-slate-50/80 px-6 py-4">
        <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-wider text-slate-700">
          <Sparkles className="h-4 w-4 text-[#5925DC]" />
          Active addons ({addons.length})
        </h2>
      </div>
      <div className="p-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {addons.map((a) => (
          <div key={a._id} className="rounded-lg border border-slate-200 bg-slate-50/40 px-3 py-2">
            <p className="text-xs font-bold text-slate-900">{a.name}</p>
            <p className="text-[10px] text-slate-500">{a.purchaseCount}× active</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function InfoRow({ icon: Icon, label, value }: { icon: any; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50/60 px-3 py-2">
      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500">
        <Icon className="h-3.5 w-3.5" /> {label}
      </span>
      <span className="text-right text-xs font-bold text-slate-900">{value}</span>
    </div>
  );
}

function SubscriptionSkeleton() {
  return (
    <div className="flex flex-col gap-5 py-4">
      <div className="h-32 animate-pulse rounded-2xl bg-slate-100" />
      <div className="h-96 animate-pulse rounded-2xl bg-slate-100" />
      <div className="h-64 animate-pulse rounded-2xl bg-slate-100" />
    </div>
  );
}

function ProcessingSkeleton() {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-24">
      <div className="relative flex h-20 w-20 items-center justify-center">
        <div className="absolute inset-0 animate-ping rounded-full bg-[#0177FB]/30" />
        <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-[#0177FB]/10">
          <Loader2 className="h-10 w-10 animate-spin text-[#0177FB]" />
        </div>
      </div>
      <p className="text-lg font-black text-slate-900">Activating your subscription…</p>
      <p className="text-sm text-slate-500">This usually takes a few seconds</p>
    </div>
  );
}