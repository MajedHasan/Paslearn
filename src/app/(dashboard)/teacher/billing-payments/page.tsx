// app/teacher/billing-payments/page.tsx
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  CreditCard, Crown, Sparkles, CheckCircle2, XCircle, AlertCircle,
  Clock, Loader2, RefreshCw, ArrowLeft, ExternalLink, Download, Receipt,
  Calendar, Zap, Wallet, X, RotateCcw, TrendingUp, ShieldCheck, Lock,
  ChevronRight, Package, Activity, BadgeCheck, Info, ArrowRight,
} from "lucide-react";
import { format, formatDistanceToNow, differenceInDays } from "date-fns";
import { toast } from "sonner";
import api from "@/lib/api";
import { cn } from "@/lib/utils";
import { CompletePaymentDialog } from "../_components/complete-payment-dialog";

// ═══════════════════════════════════════════════════════════════
// Types
// ═══════════════════════════════════════════════════════════════

type SubStatus =
  | "pending" | "trialing" | "active" | "past_due" | "canceled" | "expired";

interface SubscriptionPlan {
  _id?: string;
  name: string;
  slug: string;
  price: { amount: number; currency: string; billingCycle: string };
}

interface Subscription {
  _id: string;
  plan: SubscriptionPlan | string;
  planSnapshot?: {
    planId: string;
    name: string;
    slug: string;
    price: { amount: number; currency: string; billingCycle: string };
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
  stripeSubscriptionId?: string;
  paypalSubscriptionId?: string;
}

interface Invoice {
  _id: string;
  invoiceNumber: string;
  amount: number;
  amountPaid: number;
  currency: string;
  status: "draft" | "open" | "paid" | "failed" | "void" | "refunded";
  reason: string;
  periodStart: string;
  periodEnd: string;
  provider: "stripe" | "paypal" | "manual";
  paidAt?: string;
  createdAt: string;
}

interface PaymentMethod {
  id: string;
  brand: string;
  last4: string;
  expMonth: number;
  expYear: number;
  country?: string;
  isDefault: boolean;
}

interface UsageMeter {
  featureKey: string;
  used: number;
  limit: number;
  remaining: number;
  unlimited: boolean;
  period: string;
}

interface ActiveAddon {
  _id: string;
  name: string;
  purchaseCount: number;
}

interface FeaturesMe {
  addons: ActiveAddon[];
}

interface FeatureMeta {
  key: string;
  label: string;
  unit?: string;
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
    description: "You're in your free trial. Upgrade any time to keep access.",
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
    description: "Your last payment failed. Update your card to keep access.",
  },
  canceled: {
    label: "Canceling",
    bg: "bg-[#FEF3F2]",
    text: "text-[#9E0A05]",
    dot: "bg-[#9E0A05]",
    icon: XCircle,
    description: "Your subscription will end at the current period's close.",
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

const INVOICE_STATUS_META: Record<
  Invoice["status"],
  { bg: string; text: string }
> = {
  draft:    { bg: "bg-slate-100",   text: "text-slate-600" },
  open:     { bg: "bg-[#FFF6E5]",   text: "text-[#B54708]" },
  paid:     { bg: "bg-[#E7F6EC]",   text: "text-[#036B26]" },
  failed:   { bg: "bg-[#FEF3F2]",   text: "text-[#9E0A05]" },
  void:     { bg: "bg-slate-200",   text: "text-slate-600" },
  refunded: { bg: "bg-[#F4F3FF]",   text: "text-[#5925DC]" },
};

const CARD_BRAND_LABEL: Record<string, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "American Express",
  discover: "Discover",
  diners: "Diners Club",
  jcb: "JCB",
  unionpay: "UnionPay",
  unknown: "Card",
  card: "Card",
};

function money(n: number, currency = "USD") {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(n || 0);
  } catch {
    return `${currency} ${n.toFixed(2)}`;
  }
}

function cycleLabel(cycle: string) {
  return cycle === "monthly" ? "month" : cycle === "yearly" ? "year" : "lifetime";
}

function getPlanInfo(sub: Subscription): SubscriptionPlan | null {
  if (sub.planSnapshot) {
    return {
      name: sub.planSnapshot.name,
      slug: sub.planSnapshot.slug,
      price: sub.planSnapshot.price,
    };
  }
  if (sub.plan && typeof sub.plan === "object") return sub.plan as SubscriptionPlan;
  return null;
}

// ═══════════════════════════════════════════════════════════════
// Page
// ═══════════════════════════════════════════════════════════════

export default function BillingPaymentsPage() {
  const router = useRouter();

  const [sub, setSub] = useState<Subscription | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [usage, setUsage] = useState<UsageMeter[]>([]);
  const [addons, setAddons] = useState<ActiveAddon[]>([]);
  const [featureMeta, setFeatureMeta] = useState<Record<string, FeatureMeta>>({});

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pendingDialogOpen, setPendingDialogOpen] = useState(false);
  const [pendingPlanId, setPendingPlanId] = useState<string | null>(null);
  const [pendingPlanName, setPendingPlanName] = useState("");
  const [error, setError] = useState<string | null>(null);

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [uncancelling, setUncancelling] = useState(false);
  const [reactivating, setReactivating] = useState(false);
  const [openingPortal, setOpeningPortal] = useState(false);
  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState<string | null>(null);

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const [subRes, invoicesRes, methodsRes, usageRes, featuresRes, metaRes] =
        await Promise.all([
          api.get("/subscriptions/active", { headers: { "Cache-Control": "no-store" } }).catch(() => ({ data: { data: null } })),
          api.get("/subscriptions/my/invoices", { params: { limit: 50 }, headers: { "Cache-Control": "no-store" } }).catch(() => ({ data: { data: [] } })),
          api.get("/subscriptions/payment-methods", { headers: { "Cache-Control": "no-store" } }).catch(() => ({ data: { data: [] } })),
          api.get("/usage/me", { headers: { "Cache-Control": "no-store" } }).catch(() => ({ data: { data: { meters: [] } } })),
          api.get("/features/me", { headers: { "Cache-Control": "no-store" } }).catch(() => ({ data: { data: { addons: [] } } })),
          api.get("/plans/features-registry", { headers: { "Cache-Control": "no-store" } }).catch(() => ({ data: { data: [] } })),
        ]);

      setSub(subRes.data.data || null);
      setInvoices(invoicesRes.data.data || []);
      setPaymentMethods(methodsRes.data.data || []);
      setUsage((usageRes as any).data?.data?.meters || []);
      setAddons(((featuresRes as any).data?.data?.addons || []) as ActiveAddon[]);

      const metaMap: Record<string, FeatureMeta> = {};
      ((metaRes as any).data?.data || []).forEach((f: FeatureMeta) => {
        metaMap[f.key] = f;
      });
      setFeatureMeta(metaMap);
    } catch (e: any) {
      setError(e?.response?.data?.message || "Failed to load billing information");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleOpenPortal = async () => {
    setOpeningPortal(true);
    try {
      const r = await api.post("/subscriptions/billing-portal", {
        returnUrl: `${window.location.origin}/teacher/billing-payments`,
      });
      window.location.href = r.data.data.url;
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to open billing portal");
      setOpeningPortal(false);
    }
  };

  const handleCancel = async () => {
    if (!sub) return;
    setCancelling(true);
    try {
      await api.patch(`/subscriptions/${sub._id}/cancel`);
      toast.success("Subscription scheduled to cancel at period end");
      setCancelOpen(false);
      await load(true);
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to cancel");
    } finally {
      setCancelling(false);
    }
  };

  const handleUncancel = async () => {
    if (!sub) return;
    setUncancelling(true);
    try {
      await api.patch(`/subscriptions/${sub._id}/uncancel`);
      toast.success("Cancellation undone — subscription will renew");
      await load(true);
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to reactivate");
    } finally {
      setUncancelling(false);
    }
  };

  const handleReactivate = async () => {
    if (!sub) return;
    setReactivating(true);
    try {
      await api.patch(`/subscriptions/${sub._id}/reactivate`);
      toast.success("Subscription reactivated");
      await load(true);
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to reactivate");
    } finally {
      setReactivating(false);
    }
  };

  const handleDownloadInvoice = async (invoice: Invoice) => {
    setDownloadingInvoiceId(invoice._id);
    try {
      const r = await api.get(`/subscriptions/invoices/${invoice._id}/pdf`, {
        responseType: "blob",
      });
      const url = URL.createObjectURL(r.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${invoice.invoiceNumber}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success("Invoice downloaded");
    } catch {
      toast.error("Failed to download invoice");
    } finally {
      setDownloadingInvoiceId(null);
    }
  };

  if (loading) return <BillingSkeleton />;

  if (error) {
    return (
      <div className="flex flex-col items-center py-24 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FEF3F2] to-[#FEE4E2] shadow-lg">
          <AlertCircle className="h-8 w-8 text-[#9E0A05]" />
        </div>
        <h2 className="mt-5 text-xl font-black tracking-tight text-slate-900">
          Couldn&apos;t load billing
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

  return (
    <div className="relative flex flex-col gap-5 py-4">
      {refreshing && (
        <div className="fixed right-6 top-20 z-50 flex items-center gap-2 rounded-full border border-[#0177FB]/30 bg-white px-3 py-1.5 shadow-lg">
          <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#0177FB]" />
          <span className="text-xs font-bold text-[#0177FB]">Refreshing…</span>
        </div>
      )}

      {/* HERO */}
      <div className="rounded-2xl border border-slate-200/80 bg-gradient-to-br from-white to-slate-50/80 p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-[#0177FB]">
              Billing
            </p>
            <h1 className="mt-1 text-2xl lg:text-3xl font-black tracking-tight text-slate-900">
              Billing &amp; Payments
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Manage your subscription, payment methods, and invoice history.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              onClick={() => load(true)}
              disabled={refreshing}
              variant="outline"
              className="rounded-lg"
            >
              <RefreshCw className={cn("mr-1.5 h-4 w-4", refreshing && "animate-spin")} />
              Refresh
            </Button>
            <Button
              onClick={handleOpenPortal}
              disabled={openingPortal || !sub?.stripeSubscriptionId}
              className="rounded-lg bg-gradient-to-r from-[#0177FB] to-[#0156C7] font-bold text-white shadow-md shadow-[#0177FB]/25"
            >
              {openingPortal ? (
                <><Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> Opening…</>
              ) : (
                <><CreditCard className="mr-1.5 h-4 w-4" /> Manage billing</>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* SUBSCRIPTION */}
      {sub ? (
        <SubscriptionCard
          sub={sub}
          onCancel={() => setCancelOpen(true)}
          onUncancel={handleUncancel}
          onReactivate={handleReactivate}
          cancelling={cancelling}
          uncancelling={uncancelling}
          reactivating={reactivating}
          onCompletePayment={() => {
            const plan = getPlanInfo(sub);
            if (plan?.slug) {
              setPendingPlanId((sub as any).planSnapshot?.planId || (sub as any).plan?._id || (sub as any).plan);
              setPendingPlanName(plan.name);
              setPendingDialogOpen(true);
            }
          }}
        />
      ) : (
        <NoSubscriptionCard />
      )}

      {/* PAYMENT METHODS + USAGE — 2-column */}
      <div className="grid gap-5 lg:grid-cols-2">
        <PaymentMethodsCard
          methods={paymentMethods}
          hasSubscription={!!sub}
          hasStripeCustomer={!!sub?.stripeSubscriptionId}
          hasPayPalCustomer={!!sub?.paypalSubscriptionId}
          onOpenPortal={handleOpenPortal}
          opening={openingPortal}
        />

        <UsageCard usage={usage} featureMeta={featureMeta} />
      </div>

      {/* INVOICES */}
      <InvoicesCard
        invoices={invoices}
        onDownload={handleDownloadInvoice}
        downloadingId={downloadingInvoiceId}
      />

      {/* ADDONS */}
      {addons.length > 0 && <AddonsCard addons={addons} />}

      {/* CANCEL DIALOG */}
      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-black text-slate-900">
              <XCircle className="h-5 w-5 text-[#9E0A05]" />
              Cancel subscription?
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              You&apos;ll keep full access until the end of your current billing period.
              No further charges will occur.
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-xl border border-[#FEE4E2] bg-[#FEF3F2] p-3 text-xs text-[#9E0A05]">
            <p className="font-bold">Your access will end on:</p>
            <p className="mt-0.5">
              {sub?.currentPeriodEnd
                ? format(new Date(sub.currentPeriodEnd), "MMMM d, yyyy")
                : "the end of your current period"}
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              className="rounded-lg"
              onClick={() => setCancelOpen(false)}
              disabled={cancelling}
            >
              Keep subscription
            </Button>
            <Button
              className="rounded-lg bg-[#9E0A05] font-bold text-white hover:bg-[#7A0704]"
              onClick={handleCancel}
              disabled={cancelling}
            >
              {cancelling ? (
                <><Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> Canceling…</>
              ) : (
                <><XCircle className="mr-1.5 h-4 w-4" /> Yes, cancel</>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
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

function NoSubscriptionCard() {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-sm">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0177FB] to-[#0156C7] text-white shadow-lg shadow-[#0177FB]/25">
        <Crown className="h-8 w-8" />
      </div>
      <h2 className="mt-4 text-xl font-black tracking-tight text-slate-900">
        No active subscription
      </h2>
      <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
        Pick a plan to unlock course creation, AI Studio, and more. Start with a free trial — no card required.
      </p>
      <Link href="/teacher/subscription/plans">
        <Button className="mt-5 h-11 rounded-xl bg-gradient-to-r from-[#0177FB] to-[#0156C7] font-bold text-white shadow-md shadow-[#0177FB]/25">
          <Sparkles className="mr-2 h-4 w-4" /> Browse plans
        </Button>
      </Link>
    </div>
  );
}

function SubscriptionCard({
  sub, onCancel, onUncancel, onReactivate,
  cancelling, uncancelling, reactivating, onCompletePayment,
}: {
  sub: Subscription;
  onCancel: () => void;
  onUncancel: () => void;
  onReactivate: () => void;
  cancelling: boolean;
  uncancelling: boolean;
  reactivating: boolean;
  onCompletePayment: () => void;
}) {
  const plan = getPlanInfo(sub);
  const meta = STATUS_META[sub.status];
  const Icon = meta.icon;

  const periodEnd = sub.currentPeriodEnd || sub.endDate;
  const trialEnd = sub.trialEndsAt;
  const daysRemaining = periodEnd ? Math.max(0, differenceInDays(new Date(periodEnd), new Date())) : null;
  const trialDaysLeft = trialEnd ? Math.max(0, differenceInDays(new Date(trialEnd), new Date())) : null;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
      <div className={cn("border-b px-6 py-4", meta.bg)}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={cn("flex h-10 w-10 items-center justify-center rounded-xl bg-white/60 backdrop-blur-sm", meta.text)}>
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <p className={cn("text-sm font-black", meta.text)}>{meta.label}</p>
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
              <Button size="sm" variant="outline" onClick={onCancel} disabled={cancelling} className="rounded-lg bg-white/60 border-white">
                {cancelling ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <X className="mr-1.5 h-3.5 w-3.5" />}
                Cancel
              </Button>
            )}
            {sub.status === "canceled" && (
              <Button size="sm" onClick={onUncancel} disabled={uncancelling} className="rounded-lg bg-white/60 font-bold text-slate-900 hover:bg-white">
                {uncancelling ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="mr-1.5 h-3.5 w-3.5" />}
                Keep subscription
              </Button>
            )}
            {sub.status === "expired" && (
              <Button size="sm" onClick={onReactivate} disabled={reactivating} className="rounded-lg bg-white font-bold text-[#0177FB] hover:bg-white/90">
                {reactivating ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Zap className="mr-1.5 h-3.5 w-3.5" />}
                Reactivate
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="p-6">
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Current plan</p>
            <p className="mt-1 text-2xl font-black tracking-tight text-slate-900">
              {plan?.name || "—"}
            </p>
            {plan && (
              <p className="mt-0.5 text-sm text-slate-600">
                {money(plan.price.amount, plan.price.currency)}
                <span className="text-slate-400"> / {cycleLabel(sub.billingCycle)}</span>
              </p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {sub.stripeSubscriptionId && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#0177FB]/10 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#0177FB]">
                  <CreditCard className="h-2.5 w-2.5" /> Stripe
                </span>
              )}
              {sub.paypalSubscriptionId && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#003087]/10 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#003087]">
                  <CreditCard className="h-2.5 w-2.5" /> PayPal
                </span>
              )}
            </div>
          </div>

          <div className="space-y-2">
            {sub.status === "trialing" && trialEnd && (
              <InfoRow
                icon={Sparkles}
                label="Trial ends"
                value={
                  <>
                    {format(new Date(trialEnd), "MMM d, yyyy")}
                    {trialDaysLeft !== null && (
                      <span className="ml-2 text-xs font-bold text-[#0177FB]">({trialDaysLeft} days left)</span>
                    )}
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
                    {daysRemaining !== null && !sub.cancelAtPeriodEnd && (
                      <span className="ml-2 text-xs font-bold text-slate-500">(in {daysRemaining} days)</span>
                    )}
                  </>
                }
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function PaymentMethodsCard({
  methods, hasSubscription, hasStripeCustomer, hasPayPalCustomer,
  onOpenPortal, opening,
}: {
  methods: PaymentMethod[];
  hasSubscription: boolean;
  hasStripeCustomer: boolean;
  hasPayPalCustomer: boolean;
  onOpenPortal: () => void;
  opening: boolean;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
      <div className="border-b border-slate-100 bg-gradient-to-br from-white to-slate-50/80 px-6 py-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-wider text-slate-700">
            <CreditCard className="h-4 w-4 text-[#0177FB]" />
            Payment methods
          </h2>
          {hasStripeCustomer && (
            <Button
              size="sm"
              variant="outline"
              onClick={onOpenPortal}
              disabled={opening}
              className="rounded-lg"
            >
              {opening ? (
                <><Loader2 className="mr-1 h-3 w-3 animate-spin" /> Opening…</>
              ) : (
                <><ExternalLink className="mr-1 h-3 w-3" /> Manage</>
              )}
            </Button>
          )}
        </div>
      </div>

      <div className="p-6">
        {!hasSubscription ? (
          <div className="py-6 text-center">
            <CreditCard className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-2 text-sm font-bold text-slate-700">No payment methods yet</p>
            <p className="mt-0.5 text-xs text-slate-500">
              Add a payment method after subscribing to a plan.
            </p>
          </div>
        ) : hasPayPalCustomer && !hasStripeCustomer ? (
          <div className="rounded-xl border border-[#003087]/20 bg-[#003087]/5 p-4 text-xs">
            <p className="font-bold text-[#003087]">
              <Wallet className="mr-1 inline h-3 w-3" /> PayPal subscription
            </p>
            <p className="mt-1 text-slate-600">
              Your payment is managed through PayPal. Update your card or cancel directly on PayPal.
            </p>
          </div>
        ) : methods.length === 0 ? (
          <div className="py-6 text-center">
            <Lock className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-2 text-sm font-bold text-slate-700">No saved cards</p>
            <p className="mx-auto mt-0.5 max-w-xs text-xs text-slate-500">
              Add a payment method through Stripe&apos;s secure portal. Your card details never touch our servers.
            </p>
            <Button
              onClick={onOpenPortal}
              disabled={opening || !hasStripeCustomer}
              className="mt-3 rounded-lg bg-gradient-to-r from-[#0177FB] to-[#0156C7] font-bold text-white shadow-md shadow-[#0177FB]/25"
            >
              {opening ? (
                <><Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> Opening…</>
              ) : (
                <><CreditCard className="mr-1.5 h-4 w-4" /> Add payment method</>
              )}
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            {methods.map((pm) => (
              <div
                key={pm.id}
                className={cn(
                  "flex items-center gap-3 rounded-xl border p-3",
                  pm.isDefault ? "border-[#0177FB]/30 bg-[#0177FB]/5" : "border-slate-200 bg-white"
                )}
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-slate-100 to-slate-200 text-slate-700">
                  <CreditCard className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-slate-900">
                    {CARD_BRAND_LABEL[pm.brand] || pm.brand} •••• {pm.last4}
                  </p>
                  <p className="text-xs text-slate-500">
                    Expires {String(pm.expMonth).padStart(2, "0")}/{pm.expYear}
                    {pm.country && ` · ${pm.country}`}
                  </p>
                </div>
                {pm.isDefault && (
                  <span className="shrink-0 rounded-full bg-[#0177FB] px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-white">
                    Default
                  </span>
                )}
              </div>
            ))}

            <div className="mt-3 rounded-lg border border-[#0177FB]/20 bg-[#0177FB]/5 p-3 text-xs text-[#0177FB]">
              <Info className="mr-1 inline h-3 w-3" />
              Manage or add cards through Stripe&apos;s secure portal.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function UsageCard({
  usage, featureMeta,
}: {
  usage: UsageMeter[];
  featureMeta: Record<string, FeatureMeta>;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
      <div className="border-b border-slate-100 bg-gradient-to-br from-white to-slate-50/80 px-6 py-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-wider text-slate-700">
            <Activity className="h-4 w-4 text-[#FF7E02]" />
            Usage this period
          </h2>
          {usage[0]?.period && (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-black text-slate-600">
              {usage[0].period}
            </span>
          )}
        </div>
      </div>

      <div className="p-6">
        {usage.length === 0 ? (
          <div className="py-6 text-center">
            <Activity className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-2 text-sm font-bold text-slate-700">No usage tracked</p>
            <p className="mt-0.5 text-xs text-slate-500">
              Usage meters appear here once you start consuming AI credits or other quotas.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {usage.map((m) => {
              const meta = featureMeta[m.featureKey];
              const label = meta?.label || m.featureKey;
              const unit = meta?.unit || "";
              const pct = m.unlimited ? 0 : Math.min(100, (m.used / m.limit) * 100);
              const over = !m.unlimited && m.used >= m.limit;
              const nearing = !m.unlimited && pct >= 80 && !over;

              return (
                <div key={m.featureKey}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-slate-900">{label}</p>
                    <span className={cn(
                      "rounded-full px-2 py-0.5 text-[9px] font-black uppercase",
                      m.unlimited ? "bg-[#E7F6EC] text-[#036B26]" :
                      over ? "bg-[#FEF3F2] text-[#9E0A05]" :
                      nearing ? "bg-[#FFF6E5] text-[#B54708]" :
                      "bg-slate-100 text-slate-600"
                    )}>
                      {m.unlimited ? "Unlimited" : over ? "Over" : nearing ? "Nearing" : "OK"}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between gap-2">
                    <p className="text-lg font-black tabular-nums text-slate-900">
                      {m.used}
                      {!m.unlimited && <span className="text-xs text-slate-400"> / {m.limit}</span>}
                      {unit && <span className="ml-1 text-[10px] font-semibold text-slate-500">{unit}</span>}
                    </p>
                  </div>
                  {!m.unlimited && (
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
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
        )}
      </div>
    </div>
  );
}

function InvoicesCard({
  invoices, onDownload, downloadingId,
}: {
  invoices: Invoice[];
  onDownload: (inv: Invoice) => void;
  downloadingId: string | null;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
      <div className="border-b border-slate-100 bg-gradient-to-br from-white to-slate-50/80 px-6 py-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-wider text-slate-700">
            <Receipt className="h-4 w-4 text-[#0177FB]" />
            Invoices
          </h2>
          <span className="text-xs font-bold text-slate-500">
            {invoices.length} total
          </span>
        </div>
      </div>

      {invoices.length === 0 ? (
        <div className="p-12 text-center">
          <Receipt className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-2 text-sm font-bold text-slate-700">No invoices yet</p>
          <p className="mt-0.5 text-xs text-slate-500">
            Your first invoice will appear here after your first subscription charge.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-[10px] font-black uppercase tracking-wider text-slate-500">
              <tr>
                <th className="text-left px-6 py-3">Invoice</th>
                <th className="text-left px-6 py-3">Period</th>
                <th className="text-right px-6 py-3">Amount</th>
                <th className="text-left px-6 py-3">Status</th>
                <th className="text-left px-6 py-3">Provider</th>
                <th className="text-right px-6 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoices.map((inv) => {
                const meta = INVOICE_STATUS_META[inv.status] || INVOICE_STATUS_META.draft;
                return (
                  <tr key={inv._id} className="hover:bg-slate-50/50">
                    <td className="px-6 py-3">
                      <p className="font-mono text-xs font-bold text-slate-900">{inv.invoiceNumber}</p>
                      <p className="text-[10px] text-slate-500">
                        {format(new Date(inv.createdAt), "MMM d, yyyy")}
                      </p>
                    </td>
                    <td className="px-6 py-3 text-xs text-slate-700 whitespace-nowrap">
                      {format(new Date(inv.periodStart), "MMM d")} – {format(new Date(inv.periodEnd), "MMM d, yyyy")}
                    </td>
                    <td className="px-6 py-3 text-right font-black tabular-nums text-slate-900 whitespace-nowrap">
                      {money(inv.amount, inv.currency)}
                    </td>
                    <td className="px-6 py-3">
                      <span className={cn(
                        "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wider",
                        meta.bg, meta.text
                      )}>
                        {inv.status}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-xs capitalize text-slate-700">
                      {inv.provider}
                    </td>
                    <td className="px-6 py-3 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onDownload(inv)}
                        disabled={downloadingId === inv._id}
                        className="h-8 rounded-md"
                      >
                        {downloadingId === inv._id ? (
                          <><Loader2 className="mr-1 h-3 w-3 animate-spin" /> Downloading…</>
                        ) : (
                          <><Download className="mr-1 h-3 w-3" /> PDF</>
                        )}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function AddonsCard({ addons }: { addons: ActiveAddon[] }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
      <div className="border-b border-slate-100 bg-gradient-to-br from-white to-slate-50/80 px-6 py-4">
        <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-wider text-slate-700">
          <Package className="h-4 w-4 text-[#5925DC]" />
          Active addons
        </h2>
      </div>
      <div className="p-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {addons.map((a) => (
          <div key={a._id} className="rounded-lg border border-slate-200 bg-slate-50/40 px-3 py-2">
            <p className="text-xs font-bold text-slate-900">{a.name}</p>
            <p className="text-[10px] text-slate-500">
              {a.purchaseCount}× active
            </p>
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

function BillingSkeleton() {
  return (
    <div className="flex flex-col gap-5 py-4">
      <style jsx>{`
        @keyframes adminShimmer { 0%{background-position:-1000px 0} 100%{background-position:1000px 0} }
        .admin-shimmer { background: linear-gradient(90deg,#DBEAFE 0%,#EFF6FF 50%,#DBEAFE 100%); background-size: 1000px 100%; animation: adminShimmer 2s infinite linear; }
      `}</style>
      <div className="flex items-center gap-2 rounded-xl border border-[#0177FB]/20 bg-[#EFF6FF] px-4 py-2.5">
        <span className="relative flex h-2.5 w-2.5">
          <span className="absolute inset-0 animate-ping rounded-full bg-[#0177FB] opacity-75" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#0177FB]" />
        </span>
        <p className="text-xs font-bold text-[#0177FB]">Loading billing…</p>
      </div>
      <div className="admin-shimmer h-28 rounded-2xl" />
      <div className="admin-shimmer h-64 rounded-2xl" />
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="admin-shimmer h-64 rounded-2xl" />
        <div className="admin-shimmer h-64 rounded-2xl" />
      </div>
      <div className="admin-shimmer h-80 rounded-2xl" />
    </div>
  );
}