
"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Copy,
  Download,
  Eye,
  FilePlus2,
  LayoutGrid,
  Maximize2,
  MoreHorizontal,
  Palette,
  Play,
  Plus,
  Redo2,
  Settings2,
  Sparkles,
  Type,
  Undo2,
  Trash2,
  WandSparkles,
  Image as ImageIcon,
  Layers,
  Monitor,
  Check,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";

type Slide = {
  id: number;
  type: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  body: string;
  background: string;
  accent: string;
};

const initialSlides: Slide[] = [
  {
    id: 1,
    type: "cover",
    eyebrow: "MASTERCLASS",
    title: "The Art of\nLearning Better",
    subtitle: "A practical guide to mastering anything",
    body: "Created for modern learners",
    background: "#172C35",
    accent: "#C6F277",
  },
  {
    id: 2,
    type: "content",
    eyebrow: "01 — THE FOUNDATION",
    title: "Learning is a skill.",
    subtitle: "Not a talent you're born with.",
    body: "The most effective learners don't necessarily study harder. They build better systems, practice consistently, and understand how their minds work.",
    background: "#F6F4EE",
    accent: "#7D9560",
  },
  {
    id: 3,
    type: "statement",
    eyebrow: "THE BIG IDEA",
    title: "Consistency beats intensity.",
    subtitle: "Small improvements compound into extraordinary results.",
    body: "01 / START SMALL     02 / STAY CONSISTENT",
    background: "#DDE8CF",
    accent: "#263E2B",
  },
  {
    id: 4,
    type: "content",
    eyebrow: "02 — THE FRAMEWORK",
    title: "Three principles",
    subtitle: "Build a system that works.",
    body: "Active recall — retrieve information instead of rereading.\n\nSpaced repetition — revisit information over time.\n\nDeliberate practice — focus on what you don't understand.",
    background: "#F6F4EE",
    accent: "#7D9560",
  },
];

const themes = [
  { name: "Forest", background: "#172C35", accent: "#C6F277" },
  { name: "Ivory", background: "#F6F4EE", accent: "#7D9560" },
  { name: "Lavender", background: "#EAE6F6", accent: "#7663BB" },
  { name: "Midnight", background: "#171725", accent: "#A99AFF" },
  { name: "Sand", background: "#F0E5D5", accent: "#B87948" },
];

export default function PresentationDesignPage() {
  const [slides, setSlides] = useState<Slide[]>(initialSlides);
  const [activeId, setActiveId] = useState(1);
  const [activeTab, setActiveTab] = useState<"design" | "layout">("design");
  const [showPreview, setShowPreview] = useState(false);
  const [showThemes, setShowThemes] = useState(false);
  const [presentationName, setPresentationName] =
    useState("The Art of Learning Better");
  const [zoom, setZoom] = useState(100);
  const [history, setHistory] = useState<Slide[][]>([]);
  const [future, setFuture] = useState<Slide[][]>([]);

  const activeSlide = slides.find((s) => s.id === activeId) ?? slides[0];

  const currentIndex = slides.findIndex((s) => s.id === activeId);

  const saveHistory = () => {
    setHistory((prev) => [...prev.slice(-19), slides]);
    setFuture([]);
  };

  const updateSlide = (key: keyof Slide, value: string) => {
    saveHistory();
    setSlides((prev) =>
      prev.map((slide) =>
        slide.id === activeId ? { ...slide, [key]: value } : slide
      )
    );
  };

  const addSlide = (type = "content") => {
    saveHistory();

    const newSlide: Slide = {
      id: Date.now(),
      type,
      eyebrow: "NEW SECTION",
      title: "Your next big idea.",
      subtitle: "Add a compelling subtitle here.",
      body: "Start writing your presentation content here.",
      background: "#F6F4EE",
      accent: "#7D9560",
    };

    setSlides((prev) => [...prev, newSlide]);
    setActiveId(newSlide.id);
  };

  const duplicateSlide = () => {
    saveHistory();
    const copy = {
      ...activeSlide,
      id: Date.now(),
      title: activeSlide.title + " (Copy)",
    };
    setSlides((prev) => [
      ...prev.slice(0, currentIndex + 1),
      copy,
      ...prev.slice(currentIndex + 1),
    ]);
    setActiveId(copy.id);
  };

  const deleteSlide = () => {
    if (slides.length <= 1) return;

    saveHistory();
    const remaining = slides.filter((s) => s.id !== activeId);
    setSlides(remaining);
    setActiveId(remaining[Math.max(0, currentIndex - 1)].id);
  };

  const undo = () => {
    if (!history.length) return;
    const previous = history[history.length - 1];
    setFuture((prev) => [slides, ...prev]);
    setSlides(previous);
    setHistory((prev) => prev.slice(0, -1));
    if (!previous.some((s) => s.id === activeId)) {
      setActiveId(previous[0].id);
    }
  };

  const redo = () => {
    if (!future.length) return;
    const next = future[0];
    setHistory((prev) => [...prev, slides]);
    setSlides(next);
    setFuture((prev) => prev.slice(1));
  };

  const changeTheme = (theme: (typeof themes)[number]) => {
    updateSlide("background", theme.background);
    updateSlide("accent", theme.accent);
    setShowThemes(false);
  };

  const exportPresentation = () => {
    const content = JSON.stringify(
      { name: presentationName, slides },
      null,
      2
    );

    const blob = new Blob([content], {
      type: "application/json",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${presentationName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const slideStyle = useMemo(
    () => ({
      backgroundColor: activeSlide.background,
      color:
        activeSlide.background === "#F6F4EE" ||
        activeSlide.background === "#EAE6F6" ||
        activeSlide.background === "#F0E5D5" ||
        activeSlide.background === "#DDE8CF"
          ? "#202820"
          : "#FFFFFF",
    }),
    [activeSlide]
  );

  const nextSlide = () => {
    if (currentIndex < slides.length - 1) {
      setActiveId(slides[currentIndex + 1].id);
    }
  };

  const previousSlide = () => {
    if (currentIndex > 0) {
      setActiveId(slides[currentIndex - 1].id);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex flex-col overflow-hidden bg-[#F7F8FA] text-[#20242D]">

      {/* TOP NAVIGATION */}

      <header className="z-20 flex h-[68px] shrink-0 items-center justify-between border-b border-[#E9EBEF] bg-white px-5">

        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => window.history.back()}>
            <ArrowLeft className="h-4 w-4" />
          </Button>

          <div className="h-8 w-px bg-gray-200" />

          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EDEAFF] text-[#7663BB]">
            <LayoutGrid className="h-[19px] w-[19px]" />
          </div>

          <div>
            <input
              value={presentationName}
              onChange={(e) => setPresentationName(e.target.value)}
              className="w-[210px] border-none bg-transparent text-sm font-semibold outline-none"
            />
            <p className="text-[11px] text-gray-400">Presentation Studio</p>
          </div>
        </div>

        <div className="hidden items-center gap-1 md:flex">
          <Button variant="ghost" size="icon" onClick={undo} disabled={!history.length}>
            <Undo2 className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={redo} disabled={!future.length}>
            <Redo2 className="h-4 w-4" />
          </Button>

          <div className="mx-3 h-7 w-px bg-gray-200" />

          <span className="text-xs text-gray-400">
            {slides.length} slides
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            className="hidden h-9 gap-2 rounded-lg sm:flex"
            onClick={() => setShowPreview(true)}
          >
            <Eye className="h-4 w-4" />
            Preview
          </Button>

          <Button
            className="h-9 gap-2 rounded-lg bg-[#262A36] px-4 text-white hover:bg-[#393D49]"
            onClick={exportPresentation}
          >
            <Download className="h-4 w-4" />
            Export
          </Button>
        </div>
      </header>

      {/* MAIN WORKSPACE */}

      <div className="flex min-h-0 flex-1">

        {/* LEFT SIDEBAR */}

        <aside className="hidden w-[245px] shrink-0 flex-col border-r border-[#E9EBEF] bg-white lg:flex">

          <div className="flex h-[60px] items-center justify-between border-b border-gray-100 px-5">
            <div>
              <h3 className="text-sm font-semibold">Slides</h3>
              <p className="text-[11px] text-gray-400">
                Organize your story
              </p>
            </div>

            <Button
              size="icon"
              variant="outline"
              className="h-8 w-8 rounded-lg"
              onClick={() => addSlide()}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {slides.map((slide, index) => (
              <button
                key={slide.id}
                onClick={() => setActiveId(slide.id)}
                className={`group w-full rounded-xl border p-2 text-left transition-all ${
                  activeId === slide.id
                    ? "border-[#7663BB] bg-[#F6F4FF] ring-2 ring-[#7663BB]/10"
                    : "border-transparent hover:border-gray-200 hover:bg-gray-50"
                }`}
              >
                <div
                  className="relative flex aspect-video flex-col justify-center overflow-hidden rounded-md p-4"
                  style={{ background: slide.background }}
                >
                  <span
                    className="mb-2 text-[7px] font-bold tracking-[0.2em]"
                    style={{
                      color: slide.accent,
                    }}
                  >
                    {slide.eyebrow}
                  </span>

                  <span
                    className="line-clamp-2 whitespace-pre-line text-[12px] font-bold leading-tight"
                    style={{
                      color: slide.background === "#F6F4EE" ||
                        slide.background === "#EAE6F6" ||
                        slide.background === "#F0E5D5" ||
                        slide.background === "#DDE8CF"
                        ? "#202820"
                        : "#FFFFFF",
                    }}
                  >
                    {slide.title}
                  </span>
                </div>

                <div className="flex items-center justify-between px-1 pt-2">
                  <span className="text-[11px] font-medium text-gray-500">
                    {String(index + 1).padStart(2, "0")} · {slide.type}
                  </span>

                  <span className="text-[10px] text-gray-400">
                    {activeId === slide.id ? "Editing" : ""}
                  </span>
                </div>
              </button>
            ))}

            <button
              onClick={() => addSlide()}
              className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-gray-300 text-gray-400 transition hover:border-[#7663BB] hover:bg-[#F6F4FF] hover:text-[#7663BB]"
            >
              <Plus className="h-5 w-5" />
              <span className="text-xs font-medium">Add a new slide</span>
            </button>
          </div>

          <div className="border-t border-gray-100 p-4">
            <div className="rounded-xl bg-[#F8F7FC] p-3">
              <div className="mb-2 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#7663BB]" />
                <span className="text-xs font-semibold">AI Assistant</span>
              </div>
              <p className="text-[11px] leading-relaxed text-gray-500">
                Need help with your presentation? AI-powered creation can be connected here.
              </p>
            </div>
          </div>
        </aside>

        {/* CENTER CANVAS */}

        <main className="relative flex min-w-0 flex-1 flex-col">

          <div className="flex h-[60px] shrink-0 items-center justify-between border-b border-[#E9EBEF] bg-white px-5">

            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveTab("design")}
                className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium ${
                  activeTab === "design"
                    ? "bg-[#F0EDFF] text-[#7663BB]"
                    : "text-gray-500 hover:bg-gray-50"
                }`}
              >
                <Palette className="h-4 w-4" />
                Design
              </button>

              <button
                onClick={() => setActiveTab("layout")}
                className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium ${
                  activeTab === "layout"
                    ? "bg-[#F0EDFF] text-[#7663BB]"
                    : "text-gray-500 hover:bg-gray-50"
                }`}
              >
                <Layers className="h-4 w-4" />
                Layout
              </button>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={duplicateSlide}
                title="Duplicate slide"
              >
                <Copy className="h-4 w-4" />
              </Button>

              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-red-500"
                onClick={deleteSlide}
                disabled={slides.length <= 1}
                title="Delete slide"
              >
                <Trash2 className="h-4 w-4" />
              </Button>

              <div className="mx-1 h-6 w-px bg-gray-200" />

              <Button
                variant="ghost"
                size="icon"
                onClick={previousSlide}
                disabled={currentIndex === 0}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>

              <span className="min-w-[55px] text-center text-xs text-gray-500">
                {currentIndex + 1} / {slides.length}
              </span>

              <Button
                variant="ghost"
                size="icon"
                onClick={nextSlide}
                disabled={currentIndex === slides.length - 1}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-auto p-5 md:p-10">

            <div
              className="relative aspect-video w-full max-w-[1000px] shrink-0 overflow-hidden rounded-sm shadow-[0_15px_60px_rgba(20,25,40,0.12)] transition-all duration-200"
              style={{
                ...slideStyle,
                transform: `scale(${zoom / 100})`,
                transformOrigin: "center center",
              }}
            >
              <div className="absolute inset-0 flex flex-col justify-center px-[10%] py-[8%]">

                <div
                  className="mb-[4%] text-[clamp(8px,1vw,13px)] font-bold tracking-[0.28em]"
                  style={{ color: activeSlide.accent }}
                >
                  {activeSlide.eyebrow}
                </div>

                <textarea
                  value={activeSlide.title}
                  onChange={(e) => updateSlide("title", e.target.value)}
                  spellCheck={false}
                  className="w-full resize-none overflow-hidden whitespace-pre-wrap border-none bg-transparent text-[clamp(30px,5vw,68px)] font-bold leading-[1.04] tracking-[-0.055em] outline-none"
                  style={{ color: slideStyle.color }}
                  rows={Math.max(1, activeSlide.title.split("\n").length)}
                />

                <input
                  value={activeSlide.subtitle}
                  onChange={(e) => updateSlide("subtitle", e.target.value)}
                  className="mt-[3%] w-full border-none bg-transparent text-[clamp(12px,1.6vw,20px)] font-medium outline-none opacity-75"
                  style={{ color: slideStyle.color }}
                />

                <textarea
                  value={activeSlide.body}
                  onChange={(e) => updateSlide("body", e.target.value)}
                  spellCheck={false}
                  className="mt-[5%] max-w-[75%] resize-none border-none bg-transparent text-[clamp(10px,1.2vw,16px)] leading-[1.8] outline-none opacity-65"
                  style={{ color: slideStyle.color }}
                  rows={Math.min(5, Math.max(2, activeSlide.body.split("\n").length))}
                />

                <div
                  className="absolute bottom-[7%] right-[8%] h-2 w-2 rounded-full"
                  style={{ background: activeSlide.accent }}
                />
              </div>

            </div>
          </div>

          {/* BOTTOM CONTROLS */}

          <div className="flex h-[54px] shrink-0 items-center justify-between border-t border-[#E9EBEF] bg-white px-5">

            <div className="flex items-center gap-2 text-xs text-gray-400">
              <Monitor className="h-4 w-4" />
              <span className="hidden sm:inline">16:9 Presentation</span>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setZoom(Math.max(50, zoom - 10))}
                className="text-sm text-gray-500 hover:text-gray-900"
              >
                −
              </button>

              <span className="min-w-[40px] text-center text-xs text-gray-500">
                {zoom}%
              </span>

              <button
                onClick={() => setZoom(Math.min(150, zoom + 10))}
                className="text-sm text-gray-500 hover:text-gray-900"
              >
                +
              </button>

              <button
                onClick={() => setZoom(100)}
                className="ml-2 text-xs text-gray-400 hover:text-gray-900"
              >
                Fit
              </button>
            </div>

            <button
              onClick={() => setShowPreview(true)}
              className="flex items-center gap-2 text-xs font-medium text-[#7663BB]"
            >
              <Play className="h-4 w-4" />
              Present
            </button>
          </div>
        </main>

        {/* RIGHT PROPERTY PANEL */}

        <aside className="hidden w-[280px] shrink-0 flex-col border-l border-[#E9EBEF] bg-white xl:flex">

          <div className="flex h-[60px] items-center justify-between border-b border-gray-100 px-5">
            <div>
              <h3 className="text-sm font-semibold">Design properties</h3>
              <p className="text-[11px] text-gray-400">Customize your slide</p>
            </div>
            <Settings2 className="h-4 w-4 text-gray-400" />
          </div>

          <div className="flex-1 space-y-6 overflow-y-auto p-5">

            {activeTab === "design" ? (
              <>
                <section>
                  <div className="mb-3 flex items-center justify-between">
                    <h4 className="text-xs font-semibold">Background</h4>
                    <span className="text-[10px] text-gray-400">Color</span>
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={activeSlide.background}
                      onChange={(e) => updateSlide("background", e.target.value)}
                      className="h-10 w-full cursor-pointer rounded-lg border border-gray-200 p-1"
                    />
                    <input
                      value={activeSlide.background}
                      onChange={(e) => updateSlide("background", e.target.value)}
                      className="w-[95px] rounded-lg border border-gray-200 px-2 text-xs uppercase outline-none focus:border-[#7663BB]"
                    />
                  </div>
                </section>

                <section>
                  <div className="mb-3 flex items-center justify-between">
                    <h4 className="text-xs font-semibold">Accent color</h4>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={activeSlide.accent}
                      onChange={(e) => updateSlide("accent", e.target.value)}
                      className="h-10 w-full cursor-pointer rounded-lg border border-gray-200 p-1"
                    />
                    <input
                      value={activeSlide.accent}
                      onChange={(e) => updateSlide("accent", e.target.value)}
                      className="w-[95px] rounded-lg border border-gray-200 px-2 text-xs uppercase outline-none focus:border-[#7663BB]"
                    />
                  </div>
                </section>

                <section>
                  <div className="mb-3 flex items-center justify-between">
                    <h4 className="text-xs font-semibold">Color palettes</h4>
                    <button
                      onClick={() => setShowThemes(!showThemes)}
                      className="text-[11px] font-medium text-[#7663BB]"
                    >
                      {showThemes ? "Close" : "Explore"}
                    </button>
                  </div>

                  <div className="grid grid-cols-5 gap-2">
                    {themes.map((theme) => (
                      <button
                        key={theme.name}
                        title={theme.name}
                        onClick={() => changeTheme(theme)}
                        className="flex aspect-square flex-col overflow-hidden rounded-lg border border-gray-200 p-1 transition hover:scale-105"
                      >
                        <span
                          className="h-full w-full rounded-md"
                          style={{ background: theme.background }}
                        />
                        <span
                          className="mt-1 h-1 w-full rounded"
                          style={{ background: theme.accent }}
                        />
                      </button>
                    ))}
                  </div>

                  {showThemes && (
                    <div className="mt-3 space-y-2">
                      {themes.map((theme) => (
                        <button
                          key={theme.name}
                          onClick={() => changeTheme(theme)}
                          className="flex w-full items-center gap-3 rounded-lg border border-gray-100 p-2 text-left text-xs hover:bg-gray-50"
                        >
                          <span
                            className="h-7 w-7 rounded-md"
                            style={{ background: theme.background }}
                          />
                          {theme.name}
                          <span
                            className="ml-auto h-4 w-4 rounded-full"
                            style={{ background: theme.accent }}
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </section>

                <section>
                  <h4 className="mb-3 text-xs font-semibold">Slide type</h4>
                  <div className="grid grid-cols-2 gap-2">
                    {["cover", "content", "statement", "closing"].map((type) => (
                      <button
                        key={type}
                        onClick={() => updateSlide("type", type)}
                        className={`rounded-lg border px-3 py-3 text-left text-xs capitalize transition ${
                          activeSlide.type === type
                            ? "border-[#7663BB] bg-[#F6F4FF] text-[#7663BB]"
                            : "border-gray-200 hover:bg-gray-50"
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </section>
              </>
            ) : (
              <section>
                <h4 className="mb-3 text-xs font-semibold">Slide layouts</h4>
                <div className="space-y-3">
                  {[
                    { label: "Cover slide", type: "cover" },
                    { label: "Content slide", type: "content" },
                    { label: "Statement slide", type: "statement" },
                    { label: "Closing slide", type: "closing" },
                  ].map((layout) => (
                    <button
                      key={layout.type}
                      onClick={() => {
                        updateSlide("type", layout.type);
                        setActiveTab("design");
                      }}
                      className="flex w-full items-center gap-3 rounded-xl border border-gray-200 p-3 text-left transition hover:border-[#7663BB] hover:bg-[#F8F7FC]"
                    >
                      <div className="flex h-12 w-16 flex-col justify-center gap-1 rounded-md bg-[#172C35] p-2">
                        <div className="h-1 w-6 rounded bg-[#C6F277]" />
                        <div className="h-2 w-10 rounded bg-white" />
                        <div className="h-1 w-7 rounded bg-white/40" />
                      </div>
                      <span className="text-xs font-medium">{layout.label}</span>
                    </button>
                  ))}
                </div>
              </section>
            )}

          </div>

          <div className="border-t border-gray-100 p-4">
            <Button
              className="h-10 w-full gap-2 rounded-lg bg-[#7663BB] text-white hover:bg-[#6652AA]"
              onClick={() => addSlide()}
            >
              <Plus className="h-4 w-4" />
              Add slide
            </Button>
          </div>
        </aside>
      </div>

      {/* PRESENTATION PREVIEW */}

      {showPreview && (
        <div className="fixed inset-0 z-50 flex flex-col bg-[#11131B] p-4 md:p-8">

          <div className="flex items-center justify-between pb-5 text-white">
            <div>
              <h3 className="text-sm font-semibold">{presentationName}</h3>
              <p className="text-xs text-white/40">Presentation preview</p>
            </div>

            <Button
              variant="ghost"
              size="icon"
              className="text-white hover:bg-white/10 hover:text-white"
              onClick={() => setShowPreview(false)}
            >
              <X className="h-5 w-5" />
            </Button>
          </div>

          <div className="flex min-h-0 flex-1 items-center justify-center">
            <div
              className="relative flex aspect-video w-full max-w-[1200px] flex-col justify-center overflow-hidden px-[10%] py-[8%] shadow-2xl"
              style={{
                background: activeSlide.background,
                color: slideStyle.color,
              }}
            >
              <span
                className="mb-6 text-sm font-bold tracking-[0.3em]"
                style={{ color: activeSlide.accent }}
              >
                {activeSlide.eyebrow}
              </span>

              <h1 className="whitespace-pre-line text-4xl font-bold leading-tight tracking-tight md:text-7xl">
                {activeSlide.title}
              </h1>

              <p className="mt-6 text-lg opacity-75 md:text-2xl">
                {activeSlide.subtitle}
              </p>

              <p className="mt-8 max-w-2xl whitespace-pre-line text-sm leading-relaxed opacity-60 md:text-lg">
                {activeSlide.body}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-center gap-6 pt-5">
            <Button
              variant="ghost"
              className="text-white hover:bg-white/10 hover:text-white"
              disabled={currentIndex === 0}
              onClick={previousSlide}
            >
              <ChevronLeft className="mr-2 h-4 w-4" />
              Previous
            </Button>

            <span className="text-xs text-white/50">
              {currentIndex + 1} / {slides.length}
            </span>

            <Button
              variant="ghost"
              className="text-white hover:bg-white/10 hover:text-white"
              disabled={currentIndex === slides.length - 1}
              onClick={nextSlide}
            >
              Next
              <ChevronRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

    </div>
  );
}
