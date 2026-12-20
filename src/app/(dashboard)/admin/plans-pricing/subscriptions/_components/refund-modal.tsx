// app/admin/subscriptions/_components/refund-modal.tsx
"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertCircle, Loader2, RotateCcw, Shield, CheckCircle2, Info,
  ChevronDown, ChevronRight, Bug, Copy, Check, Package,
} from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/api";
import { cn } from "@/lib/utils";

export interface RefundTargetInvoice {
  _id: string;
  subscriptionId: string;
  invoiceNumber: string;
  amount: number;
  amountPaid: number;
  currency: string;
  reason: string;
  provider: string;
  status: string;
  periodStart: string;
  periodEnd: string;
}

interface RefundableAddons {
  count: number;
  refundableCount: number;
  totalAmount: number;
  currency: string;
  addons: Array<{
    _id: string;
    name: string;
    pricePaid: number;
    currency: string;
    hasStripeRef: boolean;
  }>;
}

export function RefundModal({
  invoice, open, onOpenChange, onRefunded,
}: {
  invoice: RefundTargetInvoice | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onRefunded: () => void;
}) {
  const [amount, setAmount] = useState<number>(0);
  const [reason, setReason] = useState("");
  const [cancelSubscription, setCancelSubscription] = useState(false);
  const [refundAddons, setRefundAddons] = useState(false);
  const [addonInfo, setAddonInfo] = useState<RefundableAddons | null>(null);
  const [addonInfoLoading, setAddonInfoLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showAdvanced, setShowAdvanced] = useState(false);
  const [manualPaymentRef, setManualPaymentRef] = useState("");
  const [diagnosing, setDiagnosing] = useState(false);
  const [diagnostic, setDiagnostic] = useState<any>(null);
  const [copiedDiag, setCopiedDiag] = useState(false);

  // Reset on new invoice
  useEffect(() => {
    if (!invoice) return;
    setAmount(invoice.amountPaid);
    setReason("");
    setCancelSubscription(invoice.reason === "subscription_create");
    setRefundAddons(false);
    setAddonInfo(null);
    setError(null);
    setShowAdvanced(false);
    setManualPaymentRef("");
    setDiagnostic(null);
  }, [invoice]);

  // Fetch refundable addons
  useEffect(() => {
    if (!open || !invoice) return;
    setAddonInfoLoading(true);
    api.get(`/subscriptions/admin/${invoice.subscriptionId}/refundable-addons`)
      .then((r) => setAddonInfo(r.data.data))
      .catch(() => setAddonInfo(null))
      .finally(() => setAddonInfoLoading(false));
  }, [open, invoice]);

  // Auto-check addon refund when cancelling
  useEffect(() => {
    if (!cancelSubscription) {
      setRefundAddons(false);
    } else if (addonInfo && addonInfo.count > 0) {
      setRefundAddons(true);
    }
  }, [cancelSubscription, addonInfo]);

  if (!invoice) return null;

  const isStripe = invoice.provider === "stripe";
  const maxRefund = invoice.amountPaid;
  const addonTotal = refundAddons && addonInfo ? addonInfo.totalAmount : 0;
  const grandTotal = amount + addonTotal;

  const runDiagnostic = async () => {
    setDiagnosing(true);
    setDiagnostic(null);
    try {
      const r = await api.get(`/subscriptions/admin/invoices/${invoice._id}/refund-debug`);
      setDiagnostic(r.data.data);
    } catch (e: any) {
      setDiagnostic({
        target: null,
        diagnostic: { error: e?.response?.data?.message || e?.message },
      });
    } finally {
      setDiagnosing(false);
    }
  };

  const copyDiagnostic = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(diagnostic, null, 2));
      setCopiedDiag(true);
      toast.success("Diagnostic copied");
      setTimeout(() => setCopiedDiag(false), 2000);
    } catch {}
  };

  const submit = async () => {
    setError(null);
    if (!reason.trim() || reason.trim().length < 5) {
      setError("Reason must be at least 5 characters");
      return;
    }
    if (amount <= 0) {
      setError("Amount must be positive");
      return;
    }
    if (amount > maxRefund) {
      setError(`Amount cannot exceed ${maxRefund.toFixed(2)}`);
      return;
    }

    const payload: any = {
      amount,
      reason: reason.trim(),
      cancelSubscription,
      refundAddons,
    };
    if (manualPaymentRef.trim()) {
      if (manualPaymentRef.startsWith("pi_")) payload.paymentIntentId = manualPaymentRef.trim();
      else if (manualPaymentRef.startsWith("ch_")) payload.chargeId = manualPaymentRef.trim();
      else {
        setError("Manual reference must start with 'pi_' or 'ch_'");
        return;
      }
    }

    setSaving(true);
    try {
      const r = await api.post(`/subscriptions/admin/invoices/${invoice._id}/refund`, payload);
      const d = r.data.data;

      if (d.addonsRefunded > 0 && d.addonsFailed === 0) {
        toast.success(`Invoice + ${d.addonsRefunded} addon${d.addonsRefunded === 1 ? "" : "s"} refunded`);
      } else if (d.addonsRefunded > 0 && d.addonsFailed > 0) {
        toast.warning(`Invoice refunded. ${d.addonsRefunded} addon(s) succeeded, ${d.addonsFailed} failed.`, {
          description: d.addonErrors.slice(0, 2).join(" · "),
        });
      } else if (refundAddons && d.addonsFailed > 0) {
        toast.warning("Invoice refunded, but addon refunds failed.", {
          description: d.addonErrors.slice(0, 2).join(" · "),
        });
      } else {
        toast.success(
          cancelSubscription
            ? "Invoice refunded and subscription cancelled"
            : "Invoice refunded"
        );
      }

      onRefunded();
      onOpenChange(false);
    } catch (e: any) {
      setError(e?.response?.data?.message || "Failed to refund invoice");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-black text-slate-900">
            <RotateCcw className="h-5 w-5 text-[#EB5017]" />
            Refund invoice
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Invoice{" "}
            <span className="font-mono font-bold">{invoice.invoiceNumber}</span>{" "}
            · Paid{" "}
            {new Intl.NumberFormat("en-US", {
              style: "currency", currency: invoice.currency,
            }).format(invoice.amountPaid)}
          </DialogDescription>
        </DialogHeader>

        {!isStripe && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span className="font-semibold">
              This is a {invoice.provider} invoice. Refund it via the {invoice.provider} dashboard first.
            </span>
          </div>
        )}

        {isStripe && (
          <div className="space-y-3">
            <div>
              <Label>Refund amount</Label>
              <Input
                type="number"
                min={0.01}
                max={maxRefund}
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                disabled={saving}
                className="mt-1.5 rounded-lg tabular-nums"
              />
              <div className="mt-1 flex items-center justify-between">
                <p className="text-[10px] text-slate-500">
                  Max: {invoice.currency} {maxRefund.toFixed(2)}
                </p>
                {amount < maxRefund && amount > 0 && (
                  <p className="text-[10px] font-bold text-amber-700">Partial refund</p>
                )}
              </div>
            </div>

            <div>
              <Label>Reason *</Label>
              <Input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g., customer request, duplicate charge"
                disabled={saving}
                className="mt-1.5 rounded-lg"
              />
              <p className="mt-1 text-[10px] text-slate-500">
                Minimum 5 characters — stored for audit trail.
              </p>
            </div>

            <label
              className={cn(
                "flex cursor-pointer items-start gap-2 rounded-lg border p-3",
                cancelSubscription
                  ? "border-[#9E0A05]/30 bg-[#FEF3F2]"
                  : "border-slate-200 bg-white"
              )}
            >
              <input
                type="checkbox"
                checked={cancelSubscription}
                onChange={(e) => setCancelSubscription(e.target.checked)}
                disabled={saving}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#9E0A05] focus:ring-[#9E0A05]/20"
              />
              <div className="flex-1">
                <p className="text-xs font-black text-slate-900">
                  Also cancel the subscription
                </p>
                <p className="mt-0.5 text-[10px] text-slate-500">
                  {invoice.reason === "subscription_create"
                    ? "Recommended for initial-payment refunds — teacher loses access immediately."
                    : "Optional. Leave unchecked to keep access until period end."}
                </p>
              </div>
            </label>

            {addonInfoLoading ? (
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/60 p-3 text-xs text-slate-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Checking active addons…
              </div>
            ) : addonInfo && addonInfo.count > 0 ? (
              <label
                className={cn(
                  "flex cursor-pointer items-start gap-2 rounded-lg border p-3",
                  refundAddons
                    ? "border-violet-500/30 bg-violet-50"
                    : "border-slate-200 bg-white"
                )}
              >
                <input
                  type="checkbox"
                  checked={refundAddons}
                  onChange={(e) => setRefundAddons(e.target.checked)}
                  disabled={saving}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-violet-600 focus:ring-violet-500/20"
                />
                <div className="flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-black text-slate-900">
                      <Package className="mr-1 inline h-3 w-3 text-violet-600" />
                      Also refund {addonInfo.count} active addon{addonInfo.count === 1 ? "" : "s"}
                    </p>
                    <p className="shrink-0 text-sm font-black tabular-nums text-violet-700">
                      +{addonInfo.currency} {addonInfo.totalAmount.toFixed(2)}
                    </p>
                  </div>
                  <p className="mt-0.5 text-[10px] text-slate-500">
                    {addonInfo.refundableCount === addonInfo.count
                      ? "All addons will be refunded automatically via Stripe."
                      : `${addonInfo.refundableCount} of ${addonInfo.count} have Stripe records — the rest must be refunded manually.`}
                  </p>
                </div>
              </label>
            ) : null}

            <div className="rounded-lg border border-slate-200 bg-slate-50/40">
              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                className="flex w-full items-center gap-2 px-3 py-2 text-left"
              >
                {showAdvanced ? (
                  <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5 text-slate-500" />
                )}
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                  Advanced
                </span>
              </button>

              {showAdvanced && (
                <div className="space-y-3 border-t border-slate-200 p-3">
                  <div>
                    <Label className="text-[11px]">Manual payment reference (optional)</Label>
                    <Input
                      value={manualPaymentRef}
                      onChange={(e) => setManualPaymentRef(e.target.value)}
                      placeholder="pi_... or ch_..."
                      disabled={saving}
                      className="mt-1 h-8 rounded-md font-mono text-xs"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                        Diagnostic
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={runDiagnostic}
                        disabled={diagnosing}
                        className="h-7 rounded-md text-[10px]"
                      >
                        {diagnosing ? (
                          <><Loader2 className="mr-1 h-3 w-3 animate-spin" /> Running…</>
                        ) : (
                          <><Bug className="mr-1 h-3 w-3" /> Run</>
                        )}
                      </Button>
                    </div>

                    {diagnostic && (
                      <div className="mt-2 rounded-md border border-slate-200 bg-white p-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-slate-700">
                            {diagnostic.target ? (
                              <span className="text-emerald-700">✓ Resolved</span>
                            ) : (
                              <span className="text-rose-700">✗ Not resolved</span>
                            )}
                          </span>
                          <button
                            onClick={copyDiagnostic}
                            className="rounded p-1 hover:bg-slate-100"
                          >
                            {copiedDiag ? (
                              <Check className="h-3 w-3 text-emerald-600" />
                            ) : (
                              <Copy className="h-3 w-3 text-slate-500" />
                            )}
                          </button>
                        </div>
                        <pre className="mt-1.5 max-h-40 overflow-auto whitespace-pre-wrap break-all rounded bg-slate-900 p-2 font-mono text-[9px] leading-tight text-slate-100">
                          {JSON.stringify(diagnostic, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-[#FEE4E2] bg-[#FEF3F2] p-2.5 text-xs text-[#9E0A05]">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span className="font-bold break-words">{error}</span>
              </div>
            )}

            <div className="space-y-1 rounded-lg bg-slate-50 px-3 py-2 text-[11px]">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-600">Invoice refund</span>
                <span className="font-black tabular-nums text-slate-900">
                  {invoice.currency} {amount.toFixed(2)}
                </span>
              </div>
              {refundAddons && addonInfo && (
                <div className="flex items-center justify-between">
                  <span className="font-bold text-violet-700">
                    {addonInfo.count} addon{addonInfo.count === 1 ? "" : "s"}
                  </span>
                  <span className="font-black tabular-nums text-violet-700">
                    {addonInfo.currency} {addonInfo.totalAmount.toFixed(2)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between border-t border-slate-200 pt-1">
                <span className="flex items-center gap-1 font-black text-slate-900">
                  <Shield className="h-3 w-3 text-emerald-500" />
                  Total refund
                </span>
                <span className="font-black tabular-nums text-slate-900">
                  {invoice.currency} {grandTotal.toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button
            variant="outline"
            className="rounded-lg"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button
            onClick={submit}
            disabled={saving || !isStripe}
            className="rounded-lg bg-gradient-to-r from-[#EB5017] to-[#B33A0F] font-bold text-white shadow-md shadow-[#EB5017]/25 hover:from-[#D94512]"
          >
            {saving ? (
              <><Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> Refunding…</>
            ) : (
              <><CheckCircle2 className="mr-1.5 h-4 w-4" /> Refund {invoice.currency} {grandTotal.toFixed(2)}</>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}