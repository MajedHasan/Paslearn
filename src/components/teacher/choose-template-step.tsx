// src/app/(public)/become-teacher/steps/choose-template-step.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import api from "@/lib/api";
import { cn } from "@/lib/utils";
import {
  Loader2, CheckCircle2, Sparkles, ArrowLeft, ArrowRight,
  ImageIcon, LayoutTemplate, AlertCircle,
} from "lucide-react";

interface Theme {
  _id: string;
  name: string;
  slug: string;
  description: string;
  thumbnail: string;
  category?: { _id: string; name: string };
  tags: string[];
  pages: any[];
  modules: any[];
}

interface FormData {
  photo?: File;
  domain?: string;
  academicCareer: Array<{ schoolName: string }>;
  certificates: Array<{ name: string }>;
  reference: string;
  recommendation: string;
  recommendationImage?: File;
  customFields: Array<{ value: string }>;
  selectedPlan?: string;
  selectedTemplate?: string;
}

interface ChooseTemplateStepProps {
  data: FormData;
  onUpdate: (data: Partial<FormData>) => void;
  onBack: () => void;
  onComplete: () => void;
}

export function ChooseTemplateStep({
  data, onUpdate, onBack, onComplete,
}: ChooseTemplateStepProps) {
  const router = useRouter();
  const [themes, setThemes] = useState<Theme[]>([]);
  const [selectedThemeId, setSelectedThemeId] = useState(data.selectedTemplate || "");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadThemes = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get("/themes");
      setThemes(res.data?.data || []);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to load templates");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadThemes(); }, []);

  const handleSelect = (themeId: string) => {
    setSelectedThemeId(themeId);
    onUpdate({ selectedTemplate: themeId });
  };

  const handleSubmit = async () => {
    if (!selectedThemeId) {
      toast.error("Please select a template to continue");
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      if (data.photo) fd.append("photo", data.photo);
      fd.append("domain", data.domain || "");
      fd.append("academicCareer", JSON.stringify(data.academicCareer));
      fd.append("certificates", JSON.stringify(data.certificates));
      fd.append("reference", data.reference || "");
      fd.append("recommendation", data.recommendation || "");
      if (data.recommendationImage) fd.append("recommendationImage", data.recommendationImage);
      fd.append("customFields", JSON.stringify(data.customFields || {}));
      fd.append("selectedPlan", data.selectedPlan || "");
      fd.append("selectedTemplate", selectedThemeId);

      const res = await api.post("/teacher-profile/apply", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      const status = res.data.data?.status;
      onComplete();

      if (status === "active") {
        toast.success("🎉 Welcome to Paslearn!", {
          description: "Your teacher account is live — let's build something amazing.",
          duration: 4000,
        });
        setTimeout(() => router.replace("/teacher"), 1200);
        return;
      }

      if (status === "pending_payment") {
        toast.success("Almost there!", {
          description: "Complete your payment to activate your teacher account.",
          duration: 5000,
        });
        setTimeout(() => router.replace("/onboarding/complete-payment"), 800);
        return;
      }

      // Fallback (shouldn't happen)
      setTimeout(() => router.replace("/teacher"), 1000);
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message || "Failed to submit application. Please try again."
      );
      setSubmitting(false);
    }
  };

  // ── Loading ──
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2 className="w-10 h-10 text-[#0177fb] animate-spin mb-3" />
        <p className="text-gray-500 font-medium">Loading templates…</p>
      </div>
    );
  }

  // ── Error ──
  if (error) {
    return (
      <div className="text-center py-16">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
        <p className="text-red-600 font-semibold mb-2">Couldn&apos;t load templates</p>
        <p className="text-gray-500 mb-4">{error}</p>
        <Button variant="outline" onClick={loadThemes}>Try again</Button>
      </div>
    );
  }

  // ── Empty ──
  if (themes.length === 0) {
    return (
      <div className="text-center py-16">
        <LayoutTemplate className="w-12 h-12 text-gray-300 mx-auto mb-4" />
        <p className="text-gray-600 font-semibold mb-2">No templates available</p>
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
          <Sparkles className="h-3 w-3" /> Step 3 of 3
        </div>
        <h3 className="text-3xl lg:text-4xl font-black text-gray-900 mb-2 tracking-tight">
          Choose your landing page
        </h3>
        <p className="text-base text-gray-500 max-w-xl mx-auto">
          Pick a beautiful template to showcase your courses. You can customize everything later.
        </p>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {themes.map((theme) => {
          const isSelected = selectedThemeId === theme._id;
          return (
            <div
              key={theme._id}
              onClick={() => handleSelect(theme._id)}
              className={cn(
                "group relative flex flex-col overflow-hidden rounded-2xl border-2 bg-white cursor-pointer transition-all duration-300",
                isSelected
                  ? "border-[#0177fb] shadow-xl shadow-[#0177fb]/15 ring-4 ring-[#0177fb]/10"
                  : "border-slate-200 hover:border-slate-300 hover:-translate-y-0.5 hover:shadow-lg"
              )}
            >
              {isSelected && (
                <div className="absolute right-3 top-3 z-20 inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-white shadow-sm">
                  <CheckCircle2 className="h-2.5 w-2.5" /> Selected
                </div>
              )}

              <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                {theme.thumbnail ? (
                  <img
                    src={theme.thumbnail}
                    alt={theme.name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = "none";
                    }}
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center text-slate-400">
                    <ImageIcon className="h-10 w-10 mb-2" />
                    <span className="text-xs">No preview</span>
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-4">
                  <h4 className="text-lg font-black text-white">{theme.name}</h4>
                  {theme.description && (
                    <p className="mt-0.5 line-clamp-1 text-xs text-white/80">
                      {theme.description}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-1 items-center justify-between p-4">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  {theme.pages?.length || 0} pages · {theme.modules?.length || 0} modules
                </span>
                <Button
                  size="sm"
                  variant={isSelected ? "default" : "outline"}
                  className={cn(
                    "h-8 rounded-lg text-xs font-bold",
                    isSelected && "bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600"
                  )}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelect(theme._id);
                  }}
                >
                  {isSelected ? "✓ Selected" : "Select"}
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:justify-between">
        <Button
          type="button"
          onClick={onBack}
          variant="outline"
          disabled={submitting}
          className="h-12 rounded-xl px-6 font-bold"
        >
          <ArrowLeft className="mr-2 h-4 w-4" /> Back
        </Button>
        <Button
          type="button"
          onClick={handleSubmit}
          disabled={submitting || !selectedThemeId}
          className="h-12 rounded-xl bg-gradient-to-r from-[#0177fb] to-[#0156c7] px-8 font-bold text-white shadow-md shadow-[#0177fb]/25 hover:-translate-y-0.5 hover:shadow-lg transition-all disabled:opacity-50 disabled:transform-none"
        >
          {submitting ? (
            <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Submitting…</>
          ) : (
            <><CheckCircle2 className="mr-2 h-4 w-4" /> Submit & continue <ArrowRight className="ml-2 h-4 w-4" /></>
          )}
        </Button>
      </div>
    </div>
  );
}