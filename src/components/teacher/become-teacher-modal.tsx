// src/app/(public)/become-teacher/become-teacher-modal.tsx
"use client";

import { useEffect, useState } from "react";
import { TeacherFormStep } from "./teacher-form-step";
import { ChoosePlanStep } from "./choose-plan-step";
import { ChooseTemplateStep } from "./choose-template-step";
import { X, Check, ArrowLeft, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// ═══════════════════════════════════════════════════════════════
// Types
// ═══════════════════════════════════════════════════════════════

interface BecomeTeacherModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export type TeacherFormData = {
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
};

const STEPS = [
  { num: 1, title: "Profile" },
  { num: 2, title: "Plan" },
  { num: 3, title: "Style" },
] as const;

const STEP_TITLES = ["Tell us about you", "Pick your plan", "Choose your style"];

const INITIAL_FORM: TeacherFormData = {
  academicCareer: [{ schoolName: "" }],
  certificates: [{ name: "" }],
  reference: "",
  recommendation: "",
  customFields: [{ value: "" }, { value: "" }, { value: "" }, { value: "" }],
};

// ═══════════════════════════════════════════════════════════════
// Component
// ═══════════════════════════════════════════════════════════════

export function BecomeTeacherModal({
  open,
  onOpenChange,
}: BecomeTeacherModalProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<TeacherFormData>(INITIAL_FORM);
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);

  const totalSteps = STEPS.length;

  useEffect(() => {
    if (!open) {
      document.body.style.overflow = "unset";
      return;
    }
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !showCloseConfirm) {
        document.getElementById("become-teacher-close")?.click();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, showCloseConfirm]);

  const hasUnsavedData = (): boolean =>
    !!(
      formData.photo ||
      formData.domain ||
      formData.reference ||
      formData.recommendation ||
      formData.recommendationImage ||
      formData.academicCareer.some((c) => c.schoolName) ||
      formData.certificates.some((c) => c.name) ||
      formData.selectedPlan ||
      formData.selectedTemplate
    );

  const resetAndClose = () => {
    setCurrentStep(1);
    setFormData(INITIAL_FORM);
    setShowCloseConfirm(false);
    onOpenChange(false);
  };

  const handleCloseAttempt = () => {
    if (hasUnsavedData()) setShowCloseConfirm(true);
    else resetAndClose();
  };

  const handleNext = () => {
    if (currentStep < totalSteps) setCurrentStep(currentStep + 1);
  };

  const handleBack = () => {
    if (currentStep > 1) setCurrentStep(currentStep - 1);
  };

  const updateFormData = (data: Partial<TeacherFormData>) => {
    setFormData((prev) => ({ ...prev, ...data }));
  };

  const handleStepClick = (stepNum: number) => {
    if (stepNum < currentStep) setCurrentStep(stepNum);
  };

  if (!open) return null;

  const progressPct = Math.round((currentStep / totalSteps) * 100);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6">
      <div
        className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm animate-in fade-in duration-200"
        onClick={handleCloseAttempt}
      />

      <div className="relative z-50 flex h-[96vh] w-full max-w-[1440px] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl animate-in zoom-in-95 fade-in duration-200 sm:rounded-3xl">
        {/* ═══════ COMPACT HEADER (56px) ═══════ */}
        <div className="relative shrink-0 overflow-hidden bg-gradient-to-r from-[#0177fb] via-[#0156c7] to-[#0145b8]">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -right-16 -top-16 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
            <div className="absolute -left-16 -bottom-16 h-40 w-40 rounded-full bg-cyan-400/20 blur-2xl" />
          </div>

          <div className="relative px-3 py-3 sm:px-5">
            <div className="flex items-center gap-3">
              {/* Back arrow */}
              {currentStep > 1 ? (
                <button
                  onClick={handleBack}
                  className="shrink-0 rounded-full p-1.5 text-white/90 transition-all hover:bg-white/20 hover:text-white"
                  aria-label="Back"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
              ) : (
                <div className="h-7 w-7 shrink-0" />
              )}

              {/* Title block */}
              <div className="min-w-0 flex-1">
                <p className="text-[9px] font-black uppercase tracking-[0.15em] text-white/70">
                  Become a teacher · {currentStep}/{totalSteps}
                </p>
                <h2 className="truncate text-sm font-black tracking-tight text-white sm:text-base">
                  {STEP_TITLES[currentStep - 1]}
                </h2>
              </div>

              {/* Step dots (desktop) */}
              <div className="hidden items-center gap-1 md:flex">
                {STEPS.map((s, idx) => (
                  <div key={s.num} className="flex items-center gap-1">
                    <button
                      disabled={s.num >= currentStep}
                      onClick={() => handleStepClick(s.num)}
                      className={cn(
                        "flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-black transition-all",
                        s.num < currentStep &&
                          "cursor-pointer bg-emerald-500 text-white hover:scale-110 hover:shadow-md",
                        s.num === currentStep &&
                          "bg-white text-[#0156c7] shadow-md ring-2 ring-white/40",
                        s.num > currentStep && "cursor-default bg-white/20 text-white/50"
                      )}
                    >
                      {s.num < currentStep ? (
                        <Check className="h-3 w-3" strokeWidth={3} />
                      ) : (
                        s.num
                      )}
                    </button>
                    {idx < STEPS.length - 1 && (
                      <div
                        className={cn(
                          "h-0.5 w-4 rounded-full transition-colors sm:w-5",
                          s.num < currentStep ? "bg-emerald-400" : "bg-white/20"
                        )}
                      />
                    )}
                  </div>
                ))}
              </div>

              {/* Progress % (mobile) */}
              <span className="shrink-0 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-black tabular-nums text-white md:hidden">
                {progressPct}%
              </span>

              {/* Close */}
              <button
                id="become-teacher-close"
                onClick={handleCloseAttempt}
                className="shrink-0 rounded-full p-1.5 text-white/90 transition-all hover:rotate-90 hover:bg-white/20 hover:text-white"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* ⭐ 2px animated progress bar pinned to bottom of header */}
          <div className="absolute inset-x-0 bottom-0 h-0.5 bg-white/10">
            <div
              className="h-full bg-gradient-to-r from-cyan-300 to-white transition-all duration-500 ease-out"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* ═══════ CONTENT ═══════ */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden bg-gradient-to-br from-slate-50 via-blue-50/30 to-white">
          <div className="px-3 py-5 sm:px-6 sm:py-7 md:px-8">
            <div
              key={currentStep}
              className="animate-in fade-in slide-in-from-right-2 duration-300"
            >
              {currentStep === 1 && (
                <TeacherFormStep
                  data={formData}
                  onUpdate={updateFormData}
                  onNext={handleNext}
                  onBack={handleCloseAttempt}
                />
              )}
              {currentStep === 2 && (
                <ChoosePlanStep
                  data={formData}
                  onUpdate={updateFormData}
                  onNext={handleNext}
                  onBack={handleBack}
                />
              )}
              {currentStep === 3 && (
                <ChooseTemplateStep
                  data={formData}
                  onUpdate={updateFormData}
                  onBack={handleBack}
                  onComplete={handleCloseAttempt}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ═══════ CLOSE CONFIRMATION ═══════ */}
      {showCloseConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div
            className="absolute inset-0 bg-slate-900/70 backdrop-blur-sm"
            onClick={() => setShowCloseConfirm(false)}
          />
          <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
                <AlertCircle className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <h3 className="text-base font-black text-slate-900">
                  Lose your progress?
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  You haven&apos;t finished signing up. If you close now,
                  everything you entered will be lost.
                </p>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setShowCloseConfirm(false)}
                className="rounded-xl font-semibold"
              >
                Keep editing
              </Button>
              <Button
                onClick={resetAndClose}
                className="rounded-xl bg-red-600 font-bold text-white hover:bg-red-700"
              >
                Close anyway
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}