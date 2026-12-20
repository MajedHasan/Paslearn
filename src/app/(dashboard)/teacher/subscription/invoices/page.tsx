// app/teacher/subscription/invoices/page.tsx
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Receipt, Loader2, RefreshCw, AlertCircle, ArrowLeft, Download,
  ChevronLeft, ChevronRight, FileText, CreditCard, Calendar,
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import api from "@/lib/api";
import { cn } from "@/lib/utils";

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

const STATUS_META: Record<Invoice["status"], { bg: string; text: string }> = {
  draft: { bg: "bg-slate-100", text: "text-slate-600" },
  open: { bg: "bg-[#FFF6E5]", text: "text-[#B54708]" },
  paid: { bg: "bg-[#E7F6EC]", text: "text-[#036B26]" },
  failed: { bg: "bg-[#FEF3F2]", text: "text-[#9E0A05]" },
  void: { bg: "bg-slate-200", text: "text-slate-600" },
  refunded: { bg: "bg-[#F4F3FF]", text: "text-[#5925DC]" },
};

function money(n: number, currency: string) {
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

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const limit = 20;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const r = await api.get("/subscriptions/my/invoices", {
        params: { page, limit },
        headers: { "Cache-Control": "no-store" },
      });
      setInvoices(r.data.data || []);
      setTotal(r.data.total || 0);
      setTotalPages(r.data.totalPages || 1);
    } catch (e: any) {
      setError(e?.response?.data?.message || "Failed to load invoices");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { load(); }, [load]);

  const handleDownload = async (invoice: Invoice) => {
    setDownloadingId(invoice._id);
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
      setDownloadingId(null);
    }
  };

  if (loading && invoices.length === 0) return <InvoicesSkeleton />;

  if (error) {
    return (
      <div className="flex flex-col items-center py-24 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FEF3F2] to-[#FEE4E2] shadow-lg">
          <AlertCircle className="h-8 w-8 text-[#9E0A05]" />
        </div>
        <h2 className="mt-5 text-xl font-black tracking-tight text-slate-900">Couldn&apos;t load invoices</h2>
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
      <div className="rounded-2xl border border-slate-200/80 bg-gradient-to-br from-white to-slate-50/80 p-6 shadow-sm">
        <Link href="/teacher/subscription" className="inline-flex items-center gap-1 text-sm font-bold text-slate-600 hover:text-slate-900">
          <ArrowLeft className="h-4 w-4" /> Back to subscription
        </Link>
        <div className="mt-3 flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-[#0177FB]">
              Billing
            </p>
            <h1 className="mt-1 text-2xl lg:text-3xl font-black tracking-tight text-slate-900">
              Invoice history
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Download PDF copies of every charge to your subscription.
            </p>
          </div>
          <Button onClick={load} disabled={loading} variant="outline" className="rounded-lg">
            <RefreshCw className={cn("mr-1.5 h-4 w-4", loading && "animate-spin")} /> Refresh
          </Button>
        </div>
      </div>

      {/* LIST */}
      {invoices.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-12 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0177FB] to-[#0156C7] text-white shadow-lg shadow-[#0177FB]/25">
            <Receipt className="h-8 w-8" />
          </div>
          <h3 className="mt-4 text-xl font-black text-slate-900">No invoices yet</h3>
          <p className="mt-1 max-w-md mx-auto text-sm text-slate-500">
            Invoice history appears here once your first subscription charge completes.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-[10px] font-black uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="text-left px-6 py-3">Invoice</th>
                  <th className="text-left px-6 py-3">Period</th>
                  <th className="text-right px-6 py-3">Amount</th>
                  <th className="text-left px-6 py-3">Status</th>
                  <th className="text-left px-6 py-3">Provider</th>
                  <th className="text-right px-6 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.map((inv) => {
                  const meta = STATUS_META[inv.status] || STATUS_META.draft;
                  return (
                    <tr key={inv._id} className="hover:bg-slate-50/50">
                      <td className="px-6 py-3">
                        <p className="font-mono text-xs font-bold text-slate-900">{inv.invoiceNumber}</p>
                        <p className="text-[10px] text-slate-500">
                          {format(new Date(inv.createdAt), "MMM d, yyyy")}
                        </p>
                      </td>
                      <td className="px-6 py-3 text-xs text-slate-700">
                        {format(new Date(inv.periodStart), "MMM d")} – {format(new Date(inv.periodEnd), "MMM d, yyyy")}
                      </td>
                      <td className="px-6 py-3 text-right font-black tabular-nums text-slate-900">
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
                      <td className="px-6 py-3 text-xs">
                        <span className="inline-flex items-center gap-1 text-slate-700">
                          <CreditCard className="h-3 w-3" />
                          <span className="capitalize">{inv.provider}</span>
                        </span>
                      </td>
                      <td className="px-6 py-3 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDownload(inv)}
                          disabled={downloadingId === inv._id}
                          className="h-8 rounded-md"
                        >
                          {downloadingId === inv._id ? (
                            <><Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> Downloading…</>
                          ) : (
                            <><Download className="mr-1.5 h-3.5 w-3.5" /> PDF</>
                          )}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3">
              <p className="text-xs text-slate-500">
                Showing {(page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total}
              </p>
              <div className="flex items-center gap-1">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-8 rounded-md"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </Button>
                <span className="px-2 text-xs font-bold tabular-nums text-slate-700">{page} / {totalPages}</span>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="h-8 rounded-md"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function InvoicesSkeleton() {
  return (
    <div className="flex flex-col gap-5 py-4">
      <div className="h-32 animate-pulse rounded-2xl bg-slate-100" />
      <div className="h-96 animate-pulse rounded-2xl bg-slate-100" />
    </div>
  );
}