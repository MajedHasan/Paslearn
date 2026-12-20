
"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BarChart3,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Copy,
  CreditCard,
  Download,
  Eye,
  FileText,
  Globe,
  GripVertical,
  Layout,
  Link2,
  Mail,
  Monitor,
  MoreHorizontal,
  MousePointerClick,
  Plus,
  Search,
  Settings2,
  Smartphone,
  Sparkles,
  Trash2,
  TrendingDown,
  TrendingUp,
  Type,
  Users,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";

type StepType =
  | "landing"
  | "optin"
  | "checkout"
  | "thankyou"
  | "custom";

type FunnelStep = {
  id: string;
  type: StepType;
  name: string;
  slug: string;
  headline: string;
  subheadline: string;
  body: string;
  buttonText: string;
  buttonColor: string;
  background: string;
  accent: string;
  status: "draft" | "published";
  visits: number;
  conversions: number;
  showForm: boolean;
  seoTitle: string;
  seoDescription: string;
};

type Funnel = {
  id: string;
  name: string;
  description: string;
  status: "Draft" | "Published";
  steps: FunnelStep[];
};

const uid = () => Math.random().toString(36).slice(2, 10);

const stepTypes: {
  type: StepType;
  label: string;
  description: string;
  icon: typeof Layout;
  color: string;
}[] = [
  {
    type: "landing",
    label: "Landing page",
    description: "Introduce your offer",
    icon: Layout,
    color: "#6479C7",
  },
  {
    type: "optin",
    label: "Lead capture",
    description: "Collect visitor information",
    icon: Mail,
    color: "#249B83",
  },
  {
    type: "checkout",
    label: "Checkout",
    description: "Present your offer and payment",
    icon: CreditCard,
    color: "#B17A3C",
  },
  {
    type: "thankyou",
    label: "Thank you",
    description: "Confirm the next step",
    icon: Check,
    color: "#7B69B8",
  },
  {
    type: "custom",
    label: "Custom page",
    description: "Add another funnel page",
    icon: FileText,
    color: "#657482",
  },
];

const initialFunnel: Funnel = {
  id: "funnel-1",
  name: "Free Strategy Session Funnel",
  description: "Turn interested visitors into qualified consultation leads.",
  status: "Draft",
  steps: [
    {
      id: "step-1",
      type: "landing",
      name: "Offer Landing Page",
      slug: "free-strategy-session",
      headline: "Grow Your Business With a Clear Strategy",
      subheadline:
        "Get a practical plan built around your business goals, audience, and opportunities.",
      body:
        "Stop guessing what to do next. Get expert guidance, identify your biggest growth opportunities, and leave with clear actions you can take.",
      buttonText: "Get My Free Strategy Session",
      buttonColor: "#256B65",
      background: "#F4F7F6",
      accent: "#256B65",
      status: "draft",
      visits: 1280,
      conversions: 0,
      showForm: false,
      seoTitle: "Free Business Strategy Session",
      seoDescription:
        "Book a free strategy session and discover practical opportunities to grow your business.",
    },
    {
      id: "step-2",
      type: "optin",
      name: "Lead Information",
      slug: "apply",
      headline: "Let's Understand Your Business",
      subheadline:
        "Share a few details so we can make your strategy session more valuable.",
      body:
        "Tell us about your business and what you want to achieve. Our team will review your information before the session.",
      buttonText: "Submit My Application",
      buttonColor: "#256B65",
      background: "#F4F7F6",
      accent: "#256B65",
      status: "draft",
      visits: 620,
      conversions: 124,
      showForm: true,
      seoTitle: "Apply for a Strategy Session",
      seoDescription: "Share your business details to apply for a strategy session.",
    },
    {
      id: "step-3",
      type: "thankyou",
      name: "Confirmation",
      slug: "thank-you",
      headline: "Your Application Has Been Received!",
      subheadline:
        "Thank you for sharing your information. Here's what happens next.",
      body:
        "Our team will review your application and contact you with the next steps. Keep an eye on your inbox.",
      buttonText: "Visit Our Website",
      buttonColor: "#256B65",
      background: "#F4F7F6",
      accent: "#256B65",
      status: "draft",
      visits: 124,
      conversions: 0,
      showForm: false,
      seoTitle: "Application Received",
      seoDescription: "Your strategy session application has been received.",
    },
  ],
};

function createStep(type: StepType, index: number): FunnelStep {
  const config = stepTypes.find((item) => item.type === type)!;

  const names: Record<StepType, string> = {
    landing: "New Landing Page",
    optin: "New Lead Capture",
    checkout: "New Checkout",
    thankyou: "New Thank You Page",
    custom: "New Custom Page",
  };

  const headlines: Record<StepType, string> = {
    landing: "Your Offer Starts Here",
    optin: "Tell Us About Yourself",
    checkout: "Complete Your Order",
    thankyou: "Thank You!",
    custom: "Your New Page",
  };

  return {
    id: `step-${uid()}`,
    type,
    name: names[type],
    slug: `step-${index + 1}`,
    headline: headlines[type],
    subheadline: config.description,
    body: "Add your page content here. Explain the value of your offer and guide visitors toward the next action.",
    buttonText:
      type === "checkout"
        ? "Continue to Checkout"
        : type === "thankyou"
          ? "Continue"
          : type === "optin"
            ? "Submit"
            : "Get Started",
    buttonColor: "#256B65",
    background: "#F4F7F6",
    accent: "#256B65",
    status: "draft",
    visits: 0,
    conversions: 0,
    showForm: type === "optin",
    seoTitle: names[type],
    seoDescription: "Add a short description for search engines.",
  };
}

function getStepIcon(type: StepType) {
  return stepTypes.find((item) => item.type === type)?.icon ?? FileText;
}

function getStepColor(type: StepType) {
  return stepTypes.find((item) => item.type === type)?.color ?? "#657482";
}

export default function FunnelBuilderPage() {
  const [funnels, setFunnels] = useState<Funnel[]>([initialFunnel]);
  const [activeFunnelId, setActiveFunnelId] = useState("funnel-1");
  const [activeStepId, setActiveStepId] = useState("step-1");
  const [activeTab, setActiveTab] = useState<
    "content" | "design" | "settings"
  >("content");
  const [previewMode, setPreviewMode] = useState(false);
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">(
    "desktop"
  );
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [showFunnelMenu, setShowFunnelMenu] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [search, setSearch] = useState("");
  const [savedLabel, setSavedLabel] = useState("Local draft");
  const [toast, setToast] = useState("");

  const activeFunnel =
    funnels.find((funnel) => funnel.id === activeFunnelId) ?? funnels[0];

  const activeStep =
    activeFunnel.steps.find((step) => step.id === activeStepId) ??
    activeFunnel.steps[0];

  const activeIndex = activeFunnel.steps.findIndex(
    (step) => step.id === activeStepId
  );

  const totalVisits = activeFunnel.steps.reduce(
    (sum, step) => sum + step.visits,
    0
  );

  const totalConversions = activeFunnel.steps.reduce(
    (sum, step) => sum + step.conversions,
    0
  );

  const filteredSteps = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return activeFunnel.steps;

    return activeFunnel.steps.filter(
      (step) =>
        step.name.toLowerCase().includes(term) ||
        step.slug.toLowerCase().includes(term) ||
        step.type.toLowerCase().includes(term)
    );
  }, [activeFunnel.steps, search]);

  function updateFunnel(updater: (funnel: Funnel) => Funnel) {
    setFunnels((current) =>
      current.map((funnel) =>
        funnel.id === activeFunnelId ? updater(funnel) : funnel
      )
    );
    setSavedLabel("Unsaved local changes");
  }

  function updateStep<K extends keyof FunnelStep>(
    key: K,
    value: FunnelStep[K]
  ) {
    updateFunnel((funnel) => ({
      ...funnel,
      steps: funnel.steps.map((step) =>
        step.id === activeStepId ? { ...step, [key]: value } : step
      ),
    }));
  }

  function addStep(type: StepType) {
    const step = createStep(type, activeFunnel.steps.length);
    updateFunnel((funnel) => {
      const next = [...funnel.steps];
      next.splice(activeIndex >= 0 ? activeIndex + 1 : next.length, 0, step);
      return { ...funnel, steps: next };
    });
    setActiveStepId(step.id);
    setShowAddMenu(false);
    setToast(`${stepTypes.find((item) => item.type === type)?.label} added`);
  }

  function duplicateStep() {
    const copy = {
      ...activeStep,
      id: `step-${uid()}`,
      name: `${activeStep.name} Copy`,
      slug: `${activeStep.slug}-copy`,
      status: "draft" as const,
      visits: 0,
      conversions: 0,
    };

    updateFunnel((funnel) => {
      const next = [...funnel.steps];
      next.splice(activeIndex + 1, 0, copy);
      return { ...funnel, steps: next };
    });
    setActiveStepId(copy.id);
  }

  function deleteStep() {
    if (activeFunnel.steps.length <= 1) {
      setToast("A funnel must have at least one step");
      return;
    }

    const next = activeFunnel.steps.filter(
      (step) => step.id !== activeStepId
    );
    const nextIndex = Math.max(0, activeIndex - 1);

    updateFunnel((funnel) => ({ ...funnel, steps: next }));
    setActiveStepId(next[nextIndex].id);
    setToast("Step deleted");
  }

  function moveStep(direction: -1 | 1) {
    const target = activeIndex + direction;
    if (target < 0 || target >= activeFunnel.steps.length) return;

    updateFunnel((funnel) => {
      const next = [...funnel.steps];
      [next[activeIndex], next[target]] = [next[target], next[activeIndex]];
      return { ...funnel, steps: next };
    });
  }

  function createFunnel() {
    const funnel: Funnel = {
      id: `funnel-${uid()}`,
      name: "Untitled Funnel",
      description: "A new conversion funnel",
      status: "Draft",
      steps: [createStep("landing", 0)],
    };

    setFunnels((current) => [...current, funnel]);
    setActiveFunnelId(funnel.id);
    setActiveStepId(funnel.steps[0].id);
    setShowFunnelMenu(false);
  }

  function exportFunnel() {
    const data = {
      ...activeFunnel,
      exportedAt: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${activeFunnel.name
      .trim()
      .replace(/[^a-z0-9]+/gi, "-")
      .toLowerCase() || "funnel"}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function showMessage(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2600);
  }

  function updateFunnelName(name: string) {
    updateFunnel((funnel) => ({ ...funnel, name }));
  }

  function togglePublish() {
    showMessage(
      "Publishing is not connected yet. Connect your page hosting service to publish."
    );
  }

  if (!activeFunnel || !activeStep) return null;

  return (
    <div className="fixed inset-0 z-40 flex flex-col overflow-hidden bg-[#F5F7F8] text-slate-800">
      {/* Header */}
      <header className="z-30 flex h-[64px] shrink-0 items-center justify-between border-b border-slate-200 bg-white px-5">
        <div className="flex min-w-0 items-center gap-3">
          <button
            onClick={() => (window.location.href = "/teacher")}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100"
            title="Back to Website"
          >
            <ArrowLeft size={18} />
          </button>

          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF2F2] text-[#236B68]">
            <Activity size={18} />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <input
                value={activeFunnel.name}
                onChange={(event) => updateFunnelName(event.target.value)}
                className="max-w-[240px] truncate border-b border-transparent bg-transparent text-sm font-semibold text-slate-800 outline-none hover:border-slate-300 focus:border-[#75A9A5]"
                aria-label="Funnel name"
              />
              <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                {activeFunnel.status}
              </span>
            </div>
            <p className="mt-0.5 text-[10px] text-slate-400">
              {savedLabel} · {activeFunnel.steps.length} steps
            </p>
          </div>

          <div className="relative ml-4 hidden sm:block">
            <button
              onClick={() => setShowFunnelMenu(!showFunnelMenu)}
              className="flex h-8 items-center gap-2 rounded-lg border border-slate-200 px-2.5 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
            >
              Switch funnel
              <ChevronDown size={13} />
            </button>
            {showFunnelMenu && (
              <div className="absolute left-0 top-10 z-50 w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
                {funnels.map((funnel) => (
                  <button
                    key={funnel.id}
                    onClick={() => {
                      setActiveFunnelId(funnel.id);
                      setActiveStepId(funnel.steps[0].id);
                      setShowFunnelMenu(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-xs ${
                      funnel.id === activeFunnelId
                        ? "bg-[#F0F7F6] text-[#236B68]"
                        : "text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <span className="truncate">{funnel.name}</span>
                    {funnel.id === activeFunnelId && <Check size={14} />}
                  </button>
                ))}
                <div className="my-1 h-px bg-slate-100" />
                <button
                  onClick={createFunnel}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-xs font-medium text-[#236B68] hover:bg-[#F0F7F6]"
                >
                  <Plus size={14} />
                  Create new funnel
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAnalytics(!showAnalytics)}
            className={`hidden h-9 items-center gap-2 rounded-lg px-3 text-xs font-medium transition md:flex ${
              showAnalytics
                ? "bg-[#EAF2F2] text-[#236B68]"
                : "text-slate-500 hover:bg-slate-100"
            }`}
          >
            <BarChart3 size={15} />
            Analytics
          </button>

          <Button
            variant="outline"
            size="sm"
            onClick={exportFunnel}
            className="h-9 gap-2 border-slate-200 text-xs"
          >
            <Download size={14} />
            Export
          </Button>

          <Button
            size="sm"
            onClick={togglePublish}
            className="h-9 gap-2 bg-[#236B68] text-xs text-white hover:bg-[#1B5653]"
          >
            <Globe size={14} />
            Publish
          </Button>
        </div>
      </header>

      {/* Main */}
      <div className="flex min-h-0 flex-1">
        {/* Funnel steps sidebar */}
        {!previewMode && (
          <aside className="flex w-[275px] shrink-0 flex-col border-r border-slate-200 bg-white">
            <div className="border-b border-slate-100 p-4">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.13em] text-slate-400">
                    Funnel structure
                  </p>
                  <h2 className="mt-1 text-sm font-semibold text-slate-800">
                    Conversion journey
                  </h2>
                </div>
                <button
                  onClick={() => setShowAddMenu(!showAddMenu)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EAF2F2] text-[#236B68] hover:bg-[#DCEBEA]"
                  title="Add step"
                >
                  <Plus size={16} />
                </button>
              </div>

              <div className="relative">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search funnel steps..."
                  className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs outline-none focus:border-[#75A9A5] focus:bg-white"
                />
              </div>

              {showAddMenu && (
                <div className="relative">
                  <div className="absolute right-0 top-2 z-40 w-[245px] rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
                    <p className="px-2 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Add funnel step
                    </p>
                    {stepTypes.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.type}
                          onClick={() => addStep(item.type)}
                          className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-left transition hover:bg-slate-50"
                        >
                          <span
                            className="flex h-8 w-8 items-center justify-center rounded-lg"
                            style={{
                              background: `${item.color}15`,
                              color: item.color,
                            }}
                          >
                            <Icon size={16} />
                          </span>
                          <span>
                            <span className="block text-xs font-medium text-slate-700">
                              {item.label}
                            </span>
                            <span className="mt-0.5 block text-[10px] text-slate-400">
                              {item.description}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  Visitor journey
                </span>
                <span className="text-[10px] text-slate-400">
                  {filteredSteps.length} steps
                </span>
              </div>

              <div className="relative">
                <div className="absolute bottom-8 left-[19px] top-8 w-px bg-slate-200" />

                <div className="space-y-2">
                  {filteredSteps.map((step) => {
                    const index = activeFunnel.steps.findIndex(
                      (item) => item.id === step.id
                    );
                    const Icon = getStepIcon(step.type);
                    const color = getStepColor(step.type);
                    const selected = step.id === activeStepId;

                    return (
                      <div key={step.id} className="relative">
                        <button
                          onClick={() => setActiveStepId(step.id)}
                          className={`relative z-10 flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                            selected
                              ? "border-[#8CB6B1] bg-[#F1F8F7] shadow-sm"
                              : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                          }`}
                        >
                          <span
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                            style={{
                              background: `${color}16`,
                              color,
                            }}
                          >
                            <Icon size={18} />
                          </span>

                          <span className="min-w-0 flex-1">
                            <span className="mb-1 flex items-center gap-1.5">
                              <span className="truncate text-xs font-semibold text-slate-700">
                                {step.name}
                              </span>
                              {step.status === "published" && (
                                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                              )}
                            </span>
                            <span className="block truncate text-[10px] text-slate-400">
                              /{step.slug}
                            </span>
                          </span>

                          <span className="text-[10px] tabular-nums text-slate-400">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                        </button>

                        {index !== activeFunnel.steps.length - 1 && (
                          <div className="relative z-10 flex h-7 items-center pl-[17px]">
                            <div className="flex h-5 w-5 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-400">
                              <ArrowDown size={11} />
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {filteredSteps.length === 0 && (
                  <p className="py-8 text-center text-xs text-slate-400">
                    No matching steps.
                  </p>
                )}
              </div>

              <button
                onClick={() => setShowAddMenu(true)}
                className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 text-xs font-medium text-slate-500 transition hover:border-[#75A9A5] hover:bg-[#F4F9F8] hover:text-[#236B68]"
              >
                <Plus size={14} />
                Add another step
              </button>
            </div>

            <div className="border-t border-slate-100 p-3">
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[10px] font-semibold text-slate-600">
                    Funnel overview
                  </span>
                  <Activity size={13} className="text-slate-400" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-lg font-semibold tabular-nums text-slate-800">
                      {totalVisits.toLocaleString()}
                    </p>
                    <p className="text-[10px] text-slate-400">Step visits</p>
                  </div>
                  <div>
                    <p className="text-lg font-semibold tabular-nums text-slate-800">
                      {totalConversions.toLocaleString()}
                    </p>
                    <p className="text-[10px] text-slate-400">Conversions</p>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        )}

        {/* Center editor */}
        <main className="flex min-w-0 flex-1 flex-col">
          {!previewMode && (
            <div className="flex h-[54px] shrink-0 items-center justify-between border-b border-slate-200 bg-white px-5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-700">
                  {activeStep.name}
                </span>
                <ChevronRight size={13} className="text-slate-300" />
                <span className="text-[11px] text-slate-400">
                  {stepTypes.find((item) => item.type === activeStep.type)?.label}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => moveStep(-1)}
                  disabled={activeIndex <= 0}
                  title="Move step earlier"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                >
                  <ArrowUp size={15} />
                </button>
                <button
                  onClick={() => moveStep(1)}
                  disabled={activeIndex >= activeFunnel.steps.length - 1}
                  title="Move step later"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                >
                  <ArrowDown size={15} />
                </button>
                <div className="mx-1 h-5 w-px bg-slate-200" />
                <button
                  onClick={duplicateStep}
                  className="flex h-8 items-center gap-2 rounded-lg px-2.5 text-xs text-slate-500 hover:bg-slate-100"
                >
                  <Copy size={14} />
                  Duplicate
                </button>
                <button
                  onClick={deleteStep}
                  className="flex h-8 items-center gap-2 rounded-lg px-2.5 text-xs text-slate-500 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 size={14} />
                  Delete
                </button>
              </div>
            </div>
          )}

          {showAnalytics && !previewMode && (
            <div className="grid shrink-0 grid-cols-3 gap-3 border-b border-slate-200 bg-white px-5 py-4">
              <MetricCard
                label="Total step visits"
                value={totalVisits.toLocaleString()}
                icon={<Users size={16} />}
                detail="Sample interface data"
              />
              <MetricCard
                label="Recorded conversions"
                value={totalConversions.toLocaleString()}
                icon={<Check size={16} />}
                detail="Sample interface data"
              />
              <MetricCard
                label="Step conversion rate"
                value={`${totalVisits ? ((totalConversions / totalVisits) * 100).toFixed(1) : "0.0"}%`}
                icon={<TrendingUp size={16} />}
                detail="Illustrative calculation"
              />
            </div>
          )}

          <div className="relative flex min-h-0 flex-1 items-start justify-center overflow-auto bg-[#EDF0F3] px-8 py-8">
            {previewMode && (
              <div className="fixed left-1/2 top-[76px] z-30 flex -translate-x-1/2 items-center gap-2 rounded-full border border-slate-200 bg-white p-1.5 shadow-lg">
                <button
                  onClick={() => setPreviewDevice("desktop")}
                  className={`flex h-8 items-center gap-2 rounded-full px-3 text-xs ${
                    previewDevice === "desktop"
                      ? "bg-slate-900 text-white"
                      : "text-slate-500 hover:bg-slate-100"
                  }`}
                >
                  <Monitor size={14} />
                  Desktop
                </button>
                <button
                  onClick={() => setPreviewDevice("mobile")}
                  className={`flex h-8 items-center gap-2 rounded-full px-3 text-xs ${
                    previewDevice === "mobile"
                      ? "bg-slate-900 text-white"
                      : "text-slate-500 hover:bg-slate-100"
                  }`}
                >
                  <Smartphone size={14} />
                  Mobile
                </button>
                <div className="mx-1 h-5 w-px bg-slate-200" />
                <button
                  onClick={() => setPreviewMode(false)}
                  className="px-2 text-xs font-semibold text-[#236B68]"
                >
                  Exit preview
                </button>
              </div>
            )}

            <div
              className={`relative mt-2 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_12px_40px_rgba(30,42,55,0.10)] transition-all ${
                previewMode && previewDevice === "mobile"
                  ? "max-w-[390px] rounded-[28px] border-[6px] border-slate-800"
                  : "max-w-[900px]"
              }`}
            >
              <FunnelPagePreview
                step={activeStep}
                funnelName={activeFunnel.name}
                previewMode={previewMode}
              />
            </div>
          </div>

          {!previewMode && (
            <div className="flex h-[45px] shrink-0 items-center justify-between border-t border-slate-200 bg-white px-5">
              <span className="text-[10px] text-slate-400">
                Editing step {activeIndex + 1} of {activeFunnel.steps.length}
              </span>
              <button
                onClick={() => setPreviewMode(true)}
                className="flex items-center gap-2 text-xs font-medium text-[#236B68] hover:underline"
              >
                <Eye size={14} />
                Preview this page
              </button>
            </div>
          )}
        </main>

        {/* Right settings */}
        {!previewMode && (
          <aside className="flex w-[300px] shrink-0 flex-col border-l border-slate-200 bg-white">
            <div className="flex h-[54px] shrink-0 items-center justify-between border-b border-slate-100 px-4">
              <div className="flex items-center gap-2">
                <Settings2 size={16} className="text-slate-500" />
                <span className="text-xs font-semibold text-slate-800">
                  Page editor
                </span>
              </div>
              <button className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100">
                <MoreHorizontal size={17} />
              </button>
            </div>

            <div className="flex shrink-0 border-b border-slate-100 px-3">
              {(
                [
                  ["content", "Content"],
                  ["design", "Design"],
                  ["settings", "Settings"],
                ] as const
              ).map(([tab, label]) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`flex h-11 flex-1 items-center justify-center border-b-2 text-xs font-medium transition ${
                    activeTab === tab
                      ? "border-[#397E79] text-[#236B68]"
                      : "border-transparent text-slate-400 hover:text-slate-700"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              {activeTab === "content" ? (
                <div className="space-y-5">
                  <section>
                    <h3 className="mb-3 text-xs font-semibold text-slate-800">
                      Page identity
                    </h3>
                    <Field label="Internal step name">
                      <input
                        value={activeStep.name}
                        onChange={(event) =>
                          updateStep("name", event.target.value)
                        }
                        className={fieldClass}
                      />
                    </Field>
                    <Field label="Page URL slug">
                      <div className="flex h-9 items-center rounded-lg border border-slate-200 px-2.5 focus-within:border-[#75A9A5]">
                        <span className="text-[10px] text-slate-400">/</span>
                        <input
                          value={activeStep.slug}
                          onChange={(event) =>
                            updateStep(
                              "slug",
                              event.target.value
                                .toLowerCase()
                                .replace(/[^a-z0-9-]/g, "-")
                            )
                          }
                          className="min-w-0 flex-1 bg-transparent pl-1 text-xs outline-none"
                        />
                      </div>
                    </Field>
                  </section>

                  <div className="h-px bg-slate-100" />

                  <section>
                    <h3 className="mb-3 text-xs font-semibold text-slate-800">
                      Main content
                    </h3>
                    <Field label="Headline">
                      <textarea
                        rows={3}
                        value={activeStep.headline}
                        onChange={(event) =>
                          updateStep("headline", event.target.value)
                        }
                        className={`${fieldClass} resize-y leading-5`}
                      />
                    </Field>
                    <Field label="Subheadline">
                      <textarea
                        rows={3}
                        value={activeStep.subheadline}
                        onChange={(event) =>
                          updateStep("subheadline", event.target.value)
                        }
                        className={`${fieldClass} resize-y leading-5`}
                      />
                    </Field>
                    <Field label="Body copy">
                      <textarea
                        rows={5}
                        value={activeStep.body}
                        onChange={(event) =>
                          updateStep("body", event.target.value)
                        }
                        className={`${fieldClass} resize-y leading-5`}
                      />
                    </Field>
                    <Field label="Button text">
                      <input
                        value={activeStep.buttonText}
                        onChange={(event) =>
                          updateStep("buttonText", event.target.value)
                        }
                        className={fieldClass}
                      />
                    </Field>
                  </section>

                  {activeStep.type === "optin" && (
                    <section className="rounded-xl border border-[#D8E9E6] bg-[#F5FAF9] p-3">
                      <div className="mb-2 flex items-center gap-2">
                        <Mail size={15} className="text-[#397E79]" />
                        <span className="text-xs font-semibold text-slate-700">
                          Lead capture form
                        </span>
                      </div>
                      <label className="flex items-center gap-2 text-[11px] text-slate-600">
                        <input
                          type="checkbox"
                          checked={activeStep.showForm}
                          onChange={(event) =>
                            updateStep("showForm", event.target.checked)
                          }
                          className="accent-[#397E79]"
                        />
                        Show lead form in preview
                      </label>
                      <p className="mt-2 text-[10px] leading-5 text-slate-400">
                        Form submission and lead storage need a connected
                        backend.
                      </p>
                    </section>
                  )}
                </div>
              ) : activeTab === "design" ? (
                <div className="space-y-5">
                  <section>
                    <h3 className="mb-3 text-xs font-semibold text-slate-800">
                      Page appearance
                    </h3>
                    <ColorField
                      label="Background"
                      value={activeStep.background}
                      onChange={(value) => updateStep("background", value)}
                    />
                    <ColorField
                      label="Accent color"
                      value={activeStep.accent}
                      onChange={(value) => updateStep("accent", value)}
                    />
                    <ColorField
                      label="Button color"
                      value={activeStep.buttonColor}
                      onChange={(value) => updateStep("buttonColor", value)}
                    />
                  </section>

                  <div className="h-px bg-slate-100" />

                  <section>
                    <h3 className="mb-3 text-xs font-semibold text-slate-800">
                      Quick design presets
                    </h3>
                    <div className="space-y-2">
                      {[
                        {
                          name: "Clean & professional",
                          background: "#F4F7F6",
                          accent: "#256B65",
                          button: "#256B65",
                        },
                        {
                          name: "Warm & premium",
                          background: "#F8F2E9",
                          accent: "#9A7046",
                          button: "#805A37",
                        },
                        {
                          name: "Bold & modern",
                          background: "#111827",
                          accent: "#A5B4FC",
                          button: "#6366F1",
                        },
                        {
                          name: "Fresh & minimal",
                          background: "#F0FDF4",
                          accent: "#15803D",
                          button: "#15803D",
                        },
                      ].map((preset) => (
                        <button
                          key={preset.name}
                          onClick={() => {
                            updateStep("background", preset.background);
                            updateStep("accent", preset.accent);
                            updateStep("buttonColor", preset.button);
                          }}
                          className="flex w-full items-center gap-3 rounded-xl border border-slate-200 p-2.5 text-left transition hover:border-[#9ABDB8] hover:bg-slate-50"
                        >
                          <div
                            className="flex h-9 w-12 items-end rounded-md p-1"
                            style={{ background: preset.background }}
                          >
                            <div
                              className="h-2 w-7 rounded"
                              style={{ background: preset.accent }}
                            />
                          </div>
                          <span className="text-[11px] font-medium text-slate-600">
                            {preset.name}
                          </span>
                        </button>
                      ))}
                    </div>
                  </section>
                </div>
              ) : (
                <div className="space-y-5">
                  <section>
                    <h3 className="mb-3 text-xs font-semibold text-slate-800">
                      Search engine settings
                    </h3>
                    <Field label="SEO title">
                      <input
                        value={activeStep.seoTitle}
                        onChange={(event) =>
                          updateStep("seoTitle", event.target.value)
                        }
                        className={fieldClass}
                      />
                    </Field>
                    <Field label="Meta description">
                      <textarea
                        rows={4}
                        value={activeStep.seoDescription}
                        onChange={(event) =>
                          updateStep("seoDescription", event.target.value)
                        }
                        className={`${fieldClass} resize-y leading-5`}
                      />
                    </Field>
                  </section>

                  <div className="h-px bg-slate-100" />

                  <section>
                    <h3 className="mb-3 text-xs font-semibold text-slate-800">
                      Step status
                    </h3>
                    <label className="mb-1.5 block text-[11px] font-medium text-slate-500">
                      Status
                    </label>
                    <select
                      value={activeStep.status}
                      onChange={(event) =>
                        updateStep(
                          "status",
                          event.target.value as FunnelStep["status"]
                        )
                      }
                      className={fieldClass}
                    >
                      <option value="draft">Draft</option>
                      <option value="published">Published</option>
                    </select>
                    <p className="mt-2 text-[10px] leading-5 text-slate-400">
                      This is a local design status only. It does not publish
                      the page to a live website.
                    </p>
                  </section>

                  <div className="h-px bg-slate-100" />

                  <section>
                    <h3 className="mb-3 text-xs font-semibold text-slate-800">
                      Page actions
                    </h3>
                    <button
                      onClick={duplicateStep}
                      className="flex h-10 w-full items-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
                    >
                      <Copy size={14} />
                      Duplicate this step
                    </button>
                    <button
                      onClick={deleteStep}
                      className="mt-2 flex h-10 w-full items-center gap-2 rounded-lg border border-red-100 px-3 text-xs font-medium text-red-600 hover:bg-red-50"
                    >
                      <Trash2 size={14} />
                      Delete this step
                    </button>
                  </section>
                </div>
              )}
            </div>

            <div className="border-t border-slate-100 p-3">
              <div className="flex items-center gap-2 text-[10px] text-slate-400">
                <CircleHelp size={13} />
                Preview updates as you edit.
              </div>
            </div>
          </aside>
        )}
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-3 text-xs font-medium text-white shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}

const fieldClass =
  "h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none transition focus:border-[#75A9A5]";

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="mb-3 block">
      <span className="mb-1.5 block text-[11px] font-medium text-slate-500">
        {label}
      </span>
      {children}
    </label>
  );
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <span className="text-[11px] text-slate-500">{label}</span>
      <label className="flex h-8 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-2">
        <span
          className="h-4 w-4 rounded border border-black/10"
          style={{ background: value }}
        />
        <span className="text-[10px] font-medium uppercase text-slate-500">
          {value}
        </span>
        <input
          type="color"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-5 w-5 cursor-pointer opacity-0"
          aria-label={label}
        />
      </label>
    </div>
  );
}

function MetricCard({
  label,
  value,
  icon,
  detail,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  detail: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[10px] font-medium text-slate-500">{label}</span>
        <span className="text-slate-400">{icon}</span>
      </div>
      <p className="text-xl font-semibold tabular-nums text-slate-800">
        {value}
      </p>
      <p className="mt-1 text-[10px] text-slate-400">{detail}</p>
    </div>
  );
}

function FunnelPagePreview({
  step,
  funnelName,
  previewMode,
}: {
  step: FunnelStep;
  funnelName: string;
  previewMode: boolean;
}) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [submitted, setSubmitted] = useState(false);

  return (
    <div
      className="min-h-[650px] overflow-hidden"
      style={{ background: step.background }}
    >
      <header className="flex h-[68px] items-center justify-between border-b border-black/5 bg-white/80 px-8">
        <div className="flex items-center gap-2">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-lg text-white"
            style={{ background: step.accent }}
          >
            <Sparkles size={16} />
          </div>
          <span className="text-xs font-bold tracking-tight text-slate-800">
            {funnelName}
          </span>
        </div>
        <span className="hidden text-[11px] text-slate-400 sm:block">
          {step.type === "checkout" ? "Secure checkout" : "Welcome"}
        </span>
      </header>

      <div className="mx-auto flex max-w-[720px] flex-col items-center px-8 py-20 text-center">
        {step.type === "thankyou" && (
          <div
            className="mb-7 flex h-16 w-16 items-center justify-center rounded-full text-white"
            style={{ background: step.accent }}
          >
            <Check size={30} />
          </div>
        )}

        {step.type === "checkout" && (
          <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm">
            <CreditCard size={25} style={{ color: step.accent }} />
          </div>
        )}

        <p
          className="mb-5 text-[10px] font-bold uppercase tracking-[0.22em]"
          style={{ color: step.accent }}
        >
          {step.type === "landing"
            ? "A better way forward"
            : step.type === "optin"
              ? "One quick step"
              : step.type === "checkout"
                ? "Complete your purchase"
                : step.type === "thankyou"
                  ? "All done"
                  : "Discover more"}
        </p>

        <h1 className="max-w-[680px] text-4xl font-bold leading-[1.15] tracking-tight text-slate-900 sm:text-5xl">
          {step.headline}
        </h1>

        <p className="mt-6 max-w-[570px] text-sm leading-7 text-slate-600">
          {step.subheadline}
        </p>

        {step.body && (
          <p className="mt-4 max-w-[560px] text-xs leading-7 text-slate-500">
            {step.body}
          </p>
        )}

        {step.showForm && step.type === "optin" ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              setSubmitted(true);
            }}
            className="mt-9 w-full max-w-[440px] rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-[0_8px_30px_rgba(20,35,45,0.06)]"
          >
            {submitted ? (
              <div className="py-6 text-center">
                <div
                  className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full text-white"
                  style={{ background: step.accent }}
                >
                  <Check size={22} />
                </div>
                <p className="text-sm font-semibold text-slate-800">
                  Demo form submitted
                </p>
                <p className="mt-2 text-xs text-slate-500">
                  This preview does not send or store your information.
                </p>
              </div>
            ) : (
              <>
                <label className="mb-1.5 block text-[11px] font-medium text-slate-600">
                  Your name
                </label>
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                  placeholder="Enter your name"
                  className="mb-4 h-11 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-slate-400"
                />
                <label className="mb-1.5 block text-[11px] font-medium text-slate-600">
                  Email address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  placeholder="you@example.com"
                  className="mb-5 h-11 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-slate-400"
                />
                <button
                  type="submit"
                  className="h-12 w-full rounded-lg px-4 text-xs font-semibold text-white transition hover:opacity-90"
                  style={{ background: step.buttonColor }}
                >
                  {step.buttonText}
                  <ArrowRight size={14} className="ml-2 inline" />
                </button>
              </>
            )}
          </form>
        ) : (
          <button
            onClick={() => {
              if (previewMode) {
                window.alert(
                  "This is a design preview. Connect your funnel actions to enable live navigation."
                );
              }
            }}
            className="mt-9 inline-flex h-12 items-center justify-center gap-3 rounded-lg px-7 text-xs font-semibold text-white shadow-lg transition hover:-translate-y-0.5 hover:opacity-90"
            style={{
              background: step.buttonColor,
              boxShadow: `0 8px 20px ${step.buttonColor}30`,
            }}
          >
            {step.buttonText}
            <ArrowRight size={15} />
          </button>
        )}

        {step.type === "checkout" && (
          <div className="mt-7 flex items-center gap-5 text-[10px] text-slate-400">
            <span className="flex items-center gap-1">
              <Check size={12} /> Secure payment
            </span>
            <span className="flex items-center gap-1">
              <Check size={12} /> Protected checkout
            </span>
          </div>
        )}
      </div>

      <footer className="border-t border-black/5 bg-white/60 px-8 py-6 text-center">
        <p className="text-[10px] text-slate-400">
          © {new Date().getFullYear()} {funnelName}. All rights reserved.
        </p>
      </footer>
    </div>
  );
}
