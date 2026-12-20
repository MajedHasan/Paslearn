// app/teacher/_components/complete-payment-dialog.tsx
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements, PaymentElement, useStripe, useElements,
} from "@stripe/react-stripe-js";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Lock, Loader2, Shield, AlertCircle, CreditCard } from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/api";
import { getStoredReferralCode, clearReferralCode } from "@/lib/affiliate-tracking";

const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || ""
);

function PayForm({ localSubscriptionId, onError, onSuccess }: {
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

      // ⭐ Clear the referral code — attribution is captured
      clearReferralCode();

      // Verify fallback
      try {
        await api.post(`/subscriptions/${localSubscriptionId}/verify`);
      } catch (vErr: any) {
        console.warn("Verify fallback failed (webhook may still activate):", vErr?.message);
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
        className="h-12 w-full rounded-xl bg-gradient-to-r from-[#0177FB] to-[#0156C7] text-base font-black text-white shadow-lg shadow-[#0177FB]/25 disabled:opacity-50"
      >
        {processing ? (
          <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Processing…</>
        ) : (
          <><Lock className="mr-2 h-4 w-4" /> Complete payment</>
        )}
      </Button>
      <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
        <Shield className="h-3 w-3 text-emerald-500" />
        Secured by Stripe
      </p>
    </form>
  );
}

export function CompletePaymentDialog({
  open, onOpenChange, planId, planName, onCompleted,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  planId: string;
  planName: string;
  onCompleted?: () => void;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [localSubscriptionId, setLocalSubscriptionId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadSecret = useCallback(async () => {
    setLoading(true);
    setError(null);
    setClientSecret(null);
    setLocalSubscriptionId(null);
    try {
      // ⭐ Pass affiliate code so the backend can attribute this subscription
      const affiliateCode = getStoredReferralCode();
      const r = await api.post("/subscriptions/checkout", {
        planId,
        provider: "stripe",
        affiliateCode: affiliateCode || undefined,
      });
      setClientSecret(r.data.data.clientSecret);
      setLocalSubscriptionId(r.data.data.localSubscriptionId);
    } catch (e: any) {
      setError(e?.response?.data?.message || "Failed to prepare payment");
    } finally {
      setLoading(false);
    }
  }, [planId]);

  useEffect(() => {
    if (open) loadSecret();
  }, [open, loadSecret]);

  const handleSuccess = () => {
    toast.success("Payment submitted — activating…");
    onOpenChange(false);
    onCompleted?.();
    router.push("/teacher/subscription?success=1");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-black text-slate-900">
            <CreditCard className="h-5 w-5 text-[#0177FB]" /> Complete your payment
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Finish subscribing to <span className="font-bold text-slate-900">{planName}</span>. You can cancel anytime.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-[#FEE4E2] bg-[#FEF3F2] p-2.5 text-xs text-[#9E0A05]">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span className="font-bold">{error}</span>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-10">
            <Loader2 className="h-8 w-8 animate-spin text-[#0177FB]" />
          </div>
        ) : clientSecret && localSubscriptionId ? (
          <Elements
            stripe={stripePromise}
            options={{
              clientSecret,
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
            <PayForm
              localSubscriptionId={localSubscriptionId}
              onError={(m) => setError(m)}
              onSuccess={handleSuccess}
            />
          </Elements>
        ) : !error ? (
          <p className="py-6 text-center text-sm text-slate-500">Preparing payment…</p>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}