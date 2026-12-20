
"use client";

import { useMemo, useState } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Copy,
  Download,
  Eye,
  FileDown,
  FilePlus2,
  FileText,
  Image as ImageIcon,
  LayoutTemplate,
  MoreHorizontal,
  Palette,
  Plus,
  Search,
  Settings2,
  Sparkles,
  Trash2,
  Type,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";

type PageType = "cover" | "chapter" | "content" | "quote" | "image";
type Align = "left" | "center" | "right";

type BookPage = {
  id: string;
  type: PageType;
  chapter: string;
  title: string;
  subtitle: string;
  body: string;
  quote: string;
  author: string;
  imageUrl: string;
  background: string;
  accent: string;
  titleColor: string;
  bodyColor: string;
  titleSize: number;
  bodySize: number;
  alignment: Align;
};

type BookTheme = {
  name: string;
  background: string;
  accent: string;
  titleColor: string;
  bodyColor: string;
  font: string;
};

const initialPages: BookPage[] = [
  {
    id: "page-1",
    type: "cover",
    chapter: "Introduction",
    title: "The Art of\nEffective Learning",
    subtitle: "A practical guide to building better learning habits",
    body: "",
    quote: "",
    author: "",
    imageUrl: "",
    background: "#142D3D",
    accent: "#D8B77A",
    titleColor: "#FFFFFF",
    bodyColor: "#E6E9E8",
    titleSize: 48,
    bodySize: 16,
    alignment: "center",
  },
  {
    id: "page-2",
    type: "content",
    chapter: "Introduction",
    title: "A better way to learn",
    subtitle: "Start with intention",
    body:
      "Learning is not simply about collecting information. It is about understanding ideas, connecting them to what you already know, and using that knowledge with confidence.\n\nThe most effective learners do not necessarily study for the longest hours. They create a system that helps them focus, practice, reflect, and improve consistently.\n\nIn this book, we will explore practical methods that make learning more deliberate and more rewarding.",
    quote: "",
    author: "",
    imageUrl: "",
    background: "#FFFFFF",
    accent: "#B58A51",
    titleColor: "#1B2932",
    bodyColor: "#53616B",
    titleSize: 32,
    bodySize: 15,
    alignment: "left",
  },
  {
    id: "page-3",
    type: "chapter",
    chapter: "Chapter 01",
    title: "Build your\nlearning foundation",
    subtitle: "Chapter 01",
    body:
      "Before you improve the way you learn, you need to understand how your attention, environment, and habits shape your results.",
    quote: "",
    author: "",
    imageUrl: "",
    background: "#E9E4DA",
    accent: "#9A7046",
    titleColor: "#24323A",
    bodyColor: "#59636A",
    titleSize: 42,
    bodySize: 16,
    alignment: "left",
  },
  {
    id: "page-4",
    type: "content",
    chapter: "Chapter 01",
    title: "Make focus a habit",
    subtitle: "Protect your attention",
    body:
      "Your attention is one of your most valuable learning resources. Every interruption makes it harder to return to a deep state of concentration.\n\nStart with one clearly defined task. Put away unnecessary distractions, choose a realistic time block, and decide what you want to accomplish before you begin.\n\nA focused 30-minute session can be more valuable than several hours of distracted studying.",
    quote: "",
    author: "",
    imageUrl: "",
    background: "#FFFFFF",
    accent: "#B58A51",
    titleColor: "#1B2932",
    bodyColor: "#53616B",
    titleSize: 32,
    bodySize: 15,
    alignment: "left",
  },
  {
    id: "page-5",
    type: "quote",
    chapter: "Chapter 01",
    title: "A thought to remember",
    subtitle: "",
    body: "",
    quote:
      "The beautiful thing about learning is that nobody can take it away from you.",
    author: "B. B. King",
    imageUrl: "",
    background: "#142D3D",
    accent: "#D8B77A",
    titleColor: "#FFFFFF",
    bodyColor: "#E6E9E8",
    titleSize: 36,
    bodySize: 18,
    alignment: "center",
  },
  {
    id: "page-6",
    type: "content",
    chapter: "Chapter 02",
    title: "Practice with purpose",
    subtitle: "Turn knowledge into skill",
    body:
      "Understanding an idea is only the beginning. Real progress happens when you put that idea into practice.\n\nUse small exercises to test what you know. Explain concepts in your own words. Notice where you struggle, then return to those areas with a specific plan.\n\nMake practice regular, measurable, and connected to the outcomes you care about.",
    quote: "",
    author: "",
    imageUrl: "",
    background: "#FFFFFF",
    accent: "#B58A51",
    titleColor: "#1B2932",
    bodyColor: "#53616B",
    titleSize: 32,
    bodySize: 15,
    alignment: "left",
  },
];

const themes: BookTheme[] = [
  {
    name: "Classic",
    background: "#FFFFFF",
    accent: "#B58A51",
    titleColor: "#1B2932",
    bodyColor: "#53616B",
    font: "Georgia",
  },
  {
    name: "Midnight",
    background: "#142D3D",
    accent: "#D8B77A",
    titleColor: "#FFFFFF",
    bodyColor: "#E6E9E8",
    font: "Georgia",
  },
  {
    name: "Minimal",
    background: "#F4F2ED",
    accent: "#788B80",
    titleColor: "#252D2A",
    bodyColor: "#626B65",
    font: "Arial",
  },
  {
    name: "Editorial",
    background: "#E9E4DA",
    accent: "#9A7046",
    titleColor: "#24323A",
    bodyColor: "#59636A",
    font: "Georgia",
  },
];

const pageTypeLabels: Record<PageType, string> = {
  cover: "Book cover",
  chapter: "Chapter opener",
  content: "Content page",
  quote: "Quote page",
  image: "Image page",
};

const uid = () => `page-${Math.random().toString(36).slice(2, 10)}`;

function createPage(type: PageType, chapter: string): BookPage {
  const theme = themes[0];

  return {
    id: uid(),
    type,
    chapter,
    title:
      type === "chapter"
        ? "Your chapter title"
        : type === "quote"
          ? "A thought to remember"
          : type === "cover"
            ? "Your Book Title"
            : type === "image"
              ? "A visual story"
              : "Your page title",
    subtitle:
      type === "chapter"
        ? "A short chapter introduction"
        : type === "cover"
          ? "Add a subtitle for your book"
          : "",
    body:
      type === "content"
        ? "Start writing your content here. Add your ideas, explain important concepts, and organize your thoughts into readable paragraphs."
        : "",
    quote:
      type === "quote"
        ? "Add a meaningful quote that supports your message."
        : "",
    author: type === "quote" ? "Author name" : "",
    imageUrl: "",
    background: type === "cover" ? "#142D3D" : theme.background,
    accent: type === "cover" ? "#D8B77A" : theme.accent,
    titleColor: type === "cover" ? "#FFFFFF" : theme.titleColor,
    bodyColor: type === "cover" ? "#E6E9E8" : theme.bodyColor,
    titleSize: type === "cover" ? 46 : 32,
    bodySize: 15,
    alignment: type === "cover" || type === "quote" ? "center" : "left",
  };
}

export default function EbookBuilderPage() {
  const [pages, setPages] = useState<BookPage[]>(initialPages);
  const [activePageId, setActivePageId] = useState(initialPages[0].id);
  const [bookTitle, setBookTitle] = useState("The Art of Effective Learning");
  const [bookAuthor, setBookAuthor] = useState("Your Name");
  const [activePanel, setActivePanel] = useState<"design" | "settings">(
    "design"
  );
  const [activeTab, setActiveTab] = useState<"content" | "style">("content");
  const [selectedTheme, setSelectedTheme] = useState("Classic");
  const [zoom, setZoom] = useState(75);
  const [previewMode, setPreviewMode] = useState(false);
  const [showPageMenu, setShowPageMenu] = useState(false);
  const [search, setSearch] = useState("");
  const [savedLabel, setSavedLabel] = useState("All changes are local");

  const activePage = useMemo(
    () => pages.find((page) => page.id === activePageId) ?? pages[0],
    [pages, activePageId]
  );

  const activeIndex = pages.findIndex((page) => page.id === activePageId);

  const chapters = useMemo(() => {
    return Array.from(new Set(pages.map((page) => page.chapter)));
  }, [pages]);

  const filteredPages = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return pages;

    return pages.filter(
      (page) =>
        page.title.toLowerCase().includes(term) ||
        page.chapter.toLowerCase().includes(term) ||
        pageTypeLabels[page.type].toLowerCase().includes(term)
    );
  }, [pages, search]);

  function updatePage<K extends keyof BookPage>(
    key: K,
    value: BookPage[K]
  ) {
    setPages((current) =>
      current.map((page) =>
        page.id === activePageId ? { ...page, [key]: value } : page
      )
    );
    setSavedLabel("Unsaved local changes");
  }

  function addPage(type: PageType = "content") {
    const chapter = activePage?.chapter || "New Chapter";
    const page = createPage(type, chapter);
    const next = [...pages];
    next.splice(Math.max(activeIndex + 1, 0), 0, page);
    setPages(next);
    setActivePageId(page.id);
    setShowPageMenu(false);
    setSavedLabel("Unsaved local changes");
  }

  function duplicatePage() {
    if (!activePage) return;
    const copy = { ...activePage, id: uid(), title: `${activePage.title} (Copy)` };
    const next = [...pages];
    next.splice(activeIndex + 1, 0, copy);
    setPages(next);
    setActivePageId(copy.id);
    setShowPageMenu(false);
    setSavedLabel("Unsaved local changes");
  }

  function deletePage() {
    if (pages.length <= 1) return;
    const next = pages.filter((page) => page.id !== activePageId);
    const nextIndex = Math.max(0, activeIndex - 1);
    setPages(next);
    setActivePageId(next[nextIndex].id);
    setShowPageMenu(false);
    setSavedLabel("Unsaved local changes");
  }

  function movePage(direction: -1 | 1) {
    const targetIndex = activeIndex + direction;
    if (targetIndex < 0 || targetIndex >= pages.length) return;

    const next = [...pages];
    [next[activeIndex], next[targetIndex]] = [
      next[targetIndex],
      next[activeIndex],
    ];
    setPages(next);
    setSavedLabel("Unsaved local changes");
  }

  function applyTheme(theme: BookTheme) {
    setSelectedTheme(theme.name);
    setPages((current) =>
      current.map((page) => {
        if (page.type === "cover") {
          return {
            ...page,
            background: theme.name === "Classic" ? "#142D3D" : theme.background,
            accent: theme.accent,
            titleColor: theme.name === "Classic" ? "#FFFFFF" : theme.titleColor,
            bodyColor: theme.name === "Classic" ? "#E6E9E8" : theme.bodyColor,
          };
        }

        return {
          ...page,
          background: theme.background,
          accent: theme.accent,
          titleColor: theme.titleColor,
          bodyColor: theme.bodyColor,
        };
      })
    );
    setSavedLabel("Unsaved local changes");
  }

  function exportBook() {
    const data = {
      title: bookTitle,
      author: bookAuthor,
      exportedAt: new Date().toISOString(),
      pages,
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${bookTitle.trim().replace(/[^a-z0-9]+/gi, "-").toLowerCase() || "ebook"}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function printBook() {
    window.print();
  }

  function changePage(id: string) {
    setActivePageId(id);
    setActiveTab("content");
  }

  if (!activePage) return null;

  return (
    <div className="fixed inset-0 z-40 flex flex-col overflow-hidden bg-[#F5F6F8] text-slate-800">
      <style jsx global>{`
        @media print {
          @page {
            size: A4;
            margin: 0;
          }
          html,
          body {
            background: white !important;
          }
          body * {
            visibility: hidden !important;
          }
          #ebook-print-area,
          #ebook-print-area * {
            visibility: visible !important;
          }
          #ebook-print-area {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
          }
          .ebook-print-page {
            width: 210mm !important;
            height: 297mm !important;
            margin: 0 !important;
            padding: 24mm !important;
            box-shadow: none !important;
            page-break-after: always !important;
            break-after: page !important;
            overflow: hidden !important;
          }
          .ebook-print-page:last-child {
            page-break-after: auto !important;
            break-after: auto !important;
          }
        }
      `}</style>

      {/* Top navigation */}
      <header className="z-20 flex h-[62px] shrink-0 items-center justify-between border-b border-slate-200 bg-white px-5">
        <div className="flex min-w-0 items-center gap-4">
          <button
            onClick={() => (window.location.href = "/teacher")}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            title="Back to Design Studio"
          >
            <ArrowLeft size={18} />
          </button>

          <div className="h-7 w-px bg-slate-200" />

          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF2F2] text-[#236B68]">
              <BookOpen size={18} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-slate-900">
                  E-Book Studio
                </span>
                <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                  BETA
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <span>{savedLabel}</span>
                <span className="h-1 w-1 rounded-full bg-slate-300" />
                <span>{pages.length} pages</span>
              </div>
            </div>
          </div>

          <div className="ml-5 hidden h-8 items-center gap-2 rounded-lg border border-slate-200 px-3 lg:flex">
            <FileText size={14} className="text-slate-400" />
            <input
              value={bookTitle}
              onChange={(event) => {
                setBookTitle(event.target.value);
                setSavedLabel("Unsaved local changes");
              }}
              className="w-48 bg-transparent text-xs font-medium text-slate-700 outline-none"
              aria-label="Book title"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setPreviewMode(!previewMode)}
            className={`hidden h-9 items-center gap-2 rounded-lg px-3 text-xs font-medium transition sm:flex ${
              previewMode
                ? "bg-slate-900 text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Eye size={15} />
            {previewMode ? "Exit preview" : "Preview"}
          </button>

          <Button
            variant="outline"
            size="sm"
            onClick={exportBook}
            className="h-9 gap-2 border-slate-200 text-xs"
          >
            <Download size={14} />
            Export data
          </Button>

          <Button
            size="sm"
            onClick={printBook}
            className="h-9 gap-2 bg-[#236B68] text-xs text-white hover:bg-[#1B5653]"
          >
            <FileDown size={14} />
            Export PDF
          </Button>
        </div>
      </header>

      {/* Main workspace */}
      <div className="flex min-h-0 flex-1">
        {!previewMode && (
          <aside className="flex w-[250px] shrink-0 flex-col border-r border-slate-200 bg-white">
            <div className="border-b border-slate-100 px-4 py-4">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                    Your document
                  </p>
                  <h2 className="mt-1 text-sm font-semibold text-slate-800">
                    Pages & chapters
                  </h2>
                </div>
                <button
                  onClick={() => setShowPageMenu(!showPageMenu)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EAF2F2] text-[#236B68] transition hover:bg-[#DCEBEA]"
                  title="Add page"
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
                  placeholder="Find a page..."
                  className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs outline-none transition placeholder:text-slate-400 focus:border-[#75A9A5] focus:bg-white"
                />
              </div>

              {showPageMenu && (
                <div className="relative">
                  <div className="absolute right-0 top-2 z-30 w-52 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
                    {(
                      [
                        ["content", "Content page", FileText],
                        ["chapter", "Chapter opener", BookOpen],
                        ["quote", "Quote page", Type],
                        ["image", "Image page", ImageIcon],
                        ["cover", "Book cover", LayoutTemplate],
                      ] as const
                    ).map(([type, label, Icon]) => (
                      <button
                        key={type}
                        onClick={() => addPage(type)}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                      >
                        <Icon size={15} className="text-slate-400" />
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
              {chapters.map((chapter) => {
                const chapterPages = filteredPages.filter(
                  (page) => page.chapter === chapter
                );

                if (!chapterPages.length) return null;

                return (
                  <div key={chapter} className="mb-5">
                    <div className="mb-2 flex items-center justify-between px-1">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                        {chapter}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {chapterPages.length}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {chapterPages.map((page) => {
                        const pageNumber = pages.findIndex(
                          (item) => item.id === page.id
                        );
                        const isActive = page.id === activePageId;

                        return (
                          <button
                            key={page.id}
                            onClick={() => changePage(page.id)}
                            className={`group flex w-full items-center gap-3 rounded-xl border p-2 text-left transition ${
                              isActive
                                ? "border-[#91B8B4] bg-[#F0F7F6] ring-1 ring-[#D7E9E7]"
                                : "border-transparent hover:border-slate-200 hover:bg-slate-50"
                            }`}
                          >
                            <div
                              className="relative flex h-[62px] w-[45px] shrink-0 flex-col overflow-hidden rounded border border-black/10 p-1.5 shadow-sm"
                              style={{ background: page.background }}
                            >
                              <div
                                className="mb-1 h-1 w-4 rounded-full"
                                style={{ background: page.accent }}
                              />
                              <div
                                className="mb-1.5 h-1 w-full rounded-sm opacity-80"
                                style={{ background: page.titleColor }}
                              />
                              {page.type === "cover" ? (
                                <div
                                  className="mt-auto h-2 w-3/4 rounded-sm"
                                  style={{ background: page.accent }}
                                />
                              ) : (
                                <>
                                  <div
                                    className="mb-1 h-[2px] w-full rounded opacity-50"
                                    style={{ background: page.bodyColor }}
                                  />
                                  <div
                                    className="mb-1 h-[2px] w-4/5 rounded opacity-50"
                                    style={{ background: page.bodyColor }}
                                  />
                                  <div
                                    className="h-[2px] w-2/3 rounded opacity-50"
                                    style={{ background: page.bodyColor }}
                                  />
                                </>
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="mb-1 flex items-center gap-1.5">
                                <span className="text-[10px] font-medium text-slate-400">
                                  {String(pageNumber + 1).padStart(2, "0")}
                                </span>
                                <span className="truncate text-xs font-semibold text-slate-700">
                                  {page.title.replace(/\n/g, " ")}
                                </span>
                              </div>
                              <p className="truncate text-[10px] text-slate-400">
                                {pageTypeLabels[page.type]}
                              </p>
                            </div>

                            {isActive && (
                              <div className="h-1.5 w-1.5 rounded-full bg-[#397E79]" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {filteredPages.length === 0 && (
                <div className="py-10 text-center">
                  <Search size={20} className="mx-auto mb-2 text-slate-300" />
                  <p className="text-xs text-slate-500">No matching pages</p>
                </div>
              )}
            </div>

            <div className="border-t border-slate-100 p-3">
              <button
                onClick={() => addPage("content")}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 text-xs font-medium text-slate-500 transition hover:border-[#75A9A5] hover:bg-[#F4F9F8] hover:text-[#236B68]"
              >
                <Plus size={15} />
                Add a new page
              </button>
            </div>
          </aside>
        )}

        {/* Center canvas */}
        <main className="relative flex min-w-0 flex-1 flex-col">
          {!previewMode && (
            <div className="flex h-[54px] shrink-0 items-center justify-between border-b border-slate-200 bg-white px-5">
              <div className="flex items-center gap-1">
                <button
                  onClick={() => movePage(-1)}
                  disabled={activeIndex <= 0}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30"
                  title="Move page up"
                >
                  <ArrowUp size={15} />
                </button>
                <button
                  onClick={() => movePage(1)}
                  disabled={activeIndex >= pages.length - 1}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30"
                  title="Move page down"
                >
                  <ArrowDown size={15} />
                </button>

                <div className="mx-2 h-5 w-px bg-slate-200" />

                <button
                  onClick={duplicatePage}
                  className="flex h-8 items-center gap-2 rounded-lg px-2.5 text-xs text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                >
                  <Copy size={14} />
                  Duplicate
                </button>

                <button
                  onClick={deletePage}
                  disabled={pages.length <= 1}
                  className="flex h-8 items-center gap-2 rounded-lg px-2.5 text-xs text-slate-500 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
                >
                  <Trash2 size={14} />
                  Delete
                </button>

                <div className="mx-2 h-5 w-px bg-slate-200" />

                <span className="text-[11px] text-slate-400">
                  {pageTypeLabels[activePage.type]}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setZoom((value) => Math.max(40, value - 5))}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                  title="Zoom out"
                >
                  <ZoomOut size={15} />
                </button>
                <span className="w-10 text-center text-[11px] font-medium tabular-nums text-slate-500">
                  {zoom}%
                </span>
                <button
                  onClick={() => setZoom((value) => Math.min(110, value + 5))}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                  title="Zoom in"
                >
                  <ZoomIn size={15} />
                </button>
              </div>
            </div>
          )}

          <div className="relative flex min-h-0 flex-1 items-start justify-center overflow-auto bg-[#E9ECF0] px-8 py-10">
            {previewMode && (
              <div className="fixed left-1/2 top-[76px] z-30 flex -translate-x-1/2 items-center gap-3 rounded-full border border-slate-200 bg-white px-4 py-2 shadow-lg">
                <span className="text-xs font-medium text-slate-600">
                  Preview mode
                </span>
                <button
                  onClick={() => setPreviewMode(false)}
                  className="text-xs font-semibold text-[#236B68] hover:underline"
                >
                  Return to editor
                </button>
              </div>
            )}

            <div
              className="relative shrink-0 transition-transform duration-200"
              style={{
                width: `${595 * (zoom / 100)}px`,
                height: `${842 * (zoom / 100)}px`,
              }}
            >
              <div
                className="absolute left-0 top-0 h-[842px] w-[595px] origin-top-left overflow-hidden shadow-[0_12px_50px_rgba(25,35,45,0.16)]"
                style={{
                  transform: `scale(${zoom / 100})`,
                  background: activePage.background,
                  color: activePage.titleColor,
                  fontFamily:
                    selectedTheme === "Minimal" ? "Arial, sans-serif" : "Georgia, serif",
                }}
              >
                <BookPageCanvas
                  page={activePage}
                  pageNumber={activeIndex + 1}
                  totalPages={pages.length}
                  author={bookAuthor}
                  onChange={updatePage}
                  readOnly={previewMode}
                />
              </div>
            </div>

            {!previewMode && (
              <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-full border border-slate-200 bg-white px-3 py-2 shadow-lg">
                <button
                  onClick={() =>
                    changePage(pages[Math.max(0, activeIndex - 1)].id)
                  }
                  disabled={activeIndex === 0}
                  className="flex h-7 w-7 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                >
                  <ChevronLeft size={16} />
                </button>
                <span className="min-w-[75px] text-center text-[11px] font-medium text-slate-600">
                  Page {activeIndex + 1} of {pages.length}
                </span>
                <button
                  onClick={() =>
                    changePage(
                      pages[Math.min(pages.length - 1, activeIndex + 1)].id
                    )
                  }
                  disabled={activeIndex === pages.length - 1}
                  className="flex h-7 w-7 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
          </div>

          {/* Print-only complete book */}
          <div id="ebook-print-area" className="hidden">
            {pages.map((page, index) => (
              <div
                key={page.id}
                className="ebook-print-page relative flex flex-col justify-center overflow-hidden"
                style={{
                  width: "210mm",
                  height: "297mm",
                  padding: "24mm",
                  background: page.background,
                  color: page.titleColor,
                  fontFamily: "Georgia, serif",
                  textAlign: page.alignment,
                }}
              >
                <BookPagePrintContent
                  page={page}
                  pageNumber={index + 1}
                  author={bookAuthor}
                />
              </div>
            ))}
          </div>
        </main>

        {/* Right properties panel */}
        {!previewMode && (
          <aside className="flex w-[300px] shrink-0 flex-col border-l border-slate-200 bg-white">
            <div className="flex h-[54px] shrink-0 items-center justify-between border-b border-slate-100 px-4">
              <div className="flex items-center gap-2">
                <Settings2 size={16} className="text-slate-500" />
                <span className="text-xs font-semibold text-slate-800">
                  Page properties
                </span>
              </div>
              <button
                onClick={() => setActivePanel(activePanel === "design" ? "settings" : "design")}
                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100"
                title="Switch panel"
              >
                <MoreHorizontal size={17} />
              </button>
            </div>

            <div className="flex shrink-0 border-b border-slate-100 px-4">
              <button
                onClick={() => {
                  setActivePanel("design");
                  setActiveTab("content");
                }}
                className={`flex h-11 flex-1 items-center justify-center gap-2 border-b-2 text-xs font-medium transition ${
                  activePanel === "design"
                    ? "border-[#397E79] text-[#236B68]"
                    : "border-transparent text-slate-400 hover:text-slate-700"
                }`}
              >
                <Type size={14} />
                Content
              </button>
              <button
                onClick={() => {
                  setActivePanel("design");
                  setActiveTab("style");
                }}
                className={`flex h-11 flex-1 items-center justify-center gap-2 border-b-2 text-xs font-medium transition ${
                  activePanel === "design" && activeTab === "style"
                    ? "border-[#397E79] text-[#236B68]"
                    : "border-transparent text-slate-400 hover:text-slate-700"
                }`}
              >
                <Palette size={14} />
                Style
              </button>
              <button
                onClick={() => setActivePanel("settings")}
                className={`flex h-11 flex-1 items-center justify-center gap-2 border-b-2 text-xs font-medium transition ${
                  activePanel === "settings"
                    ? "border-[#397E79] text-[#236B68]"
                    : "border-transparent text-slate-400 hover:text-slate-700"
                }`}
              >
                <Settings2 size={14} />
                Book
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              {activePanel === "settings" ? (
                <div className="space-y-6">
                  <section>
                    <h3 className="mb-3 text-xs font-semibold text-slate-800">
                      Book information
                    </h3>
                    <label className="mb-1.5 block text-[11px] font-medium text-slate-500">
                      Book title
                    </label>
                    <input
                      value={bookTitle}
                      onChange={(event) => setBookTitle(event.target.value)}
                      className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-[#75A9A5]"
                    />
                    <label className="mb-1.5 mt-3 block text-[11px] font-medium text-slate-500">
                      Author
                    </label>
                    <input
                      value={bookAuthor}
                      onChange={(event) => setBookAuthor(event.target.value)}
                      className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-[#75A9A5]"
                    />
                  </section>

                  <div className="h-px bg-slate-100" />

                  <section>
                    <h3 className="mb-1 text-xs font-semibold text-slate-800">
                      Document themes
                    </h3>
                    <p className="mb-3 text-[11px] leading-5 text-slate-400">
                      Apply a consistent visual style across your book.
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {themes.map((theme) => (
                        <button
                          key={theme.name}
                          onClick={() => applyTheme(theme)}
                          className={`rounded-xl border p-2 text-left transition ${
                            selectedTheme === theme.name
                              ? "border-[#75A9A5] bg-[#F3F8F7] ring-1 ring-[#D7E9E7]"
                              : "border-slate-200 hover:border-slate-300"
                          }`}
                        >
                          <div
                            className="mb-2 flex h-14 items-end gap-1 overflow-hidden rounded-md p-2"
                            style={{ background: theme.background }}
                          >
                            <div
                              className="h-7 w-1/2 rounded-sm"
                              style={{ background: theme.titleColor }}
                            />
                            <div
                              className="h-4 w-1/4 rounded-sm"
                              style={{ background: theme.accent }}
                            />
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-medium text-slate-700">
                              {theme.name}
                            </span>
                            {selectedTheme === theme.name && (
                              <Check size={13} className="text-[#236B68]" />
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  </section>

                  <div className="h-px bg-slate-100" />

                  <section>
                    <h3 className="mb-2 text-xs font-semibold text-slate-800">
                      Export options
                    </h3>
                    <button
                      onClick={printBook}
                      className="flex w-full items-center gap-3 rounded-xl border border-slate-200 p-3 text-left transition hover:border-[#75A9A5] hover:bg-[#F7FAFA]"
                    >
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EAF2F2] text-[#236B68]">
                        <FileDown size={17} />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-700">
                          Print / Save as PDF
                        </p>
                        <p className="mt-0.5 text-[10px] text-slate-400">
                          Use your browser&apos;s print dialog
                        </p>
                      </div>
                    </button>
                    <button
                      onClick={exportBook}
                      className="mt-2 flex w-full items-center gap-3 rounded-xl border border-slate-200 p-3 text-left transition hover:border-[#75A9A5] hover:bg-[#F7FAFA]"
                    >
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                        <Download size={17} />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-700">
                          Export project data
                        </p>
                        <p className="mt-0.5 text-[10px] text-slate-400">
                          Download editable JSON
                        </p>
                      </div>
                    </button>
                  </section>
                </div>
              ) : activeTab === "content" ? (
                <div className="space-y-5">
                  <section>
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="text-xs font-semibold text-slate-800">
                        Page content
                      </h3>
                      <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] text-slate-500">
                        {pageTypeLabels[activePage.type]}
                      </span>
                    </div>

                    <label className="mb-1.5 block text-[11px] font-medium text-slate-500">
                      Page title
                    </label>
                    <textarea
                      rows={2}
                      value={activePage.title}
                      onChange={(event) => updatePage("title", event.target.value)}
                      className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-xs leading-5 outline-none focus:border-[#75A9A5]"
                    />

                    {activePage.type !== "quote" && (
                      <>
                        <label className="mb-1.5 mt-3 block text-[11px] font-medium text-slate-500">
                          Subtitle
                        </label>
                        <input
                          value={activePage.subtitle}
                          onChange={(event) =>
                            updatePage("subtitle", event.target.value)
                          }
                          placeholder="Add a subtitle..."
                          className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-[#75A9A5]"
                        />
                      </>
                    )}

                    {activePage.type === "quote" ? (
                      <>
                        <label className="mb-1.5 mt-3 block text-[11px] font-medium text-slate-500">
                          Quote
                        </label>
                        <textarea
                          rows={5}
                          value={activePage.quote}
                          onChange={(event) =>
                            updatePage("quote", event.target.value)
                          }
                          className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-xs leading-5 outline-none focus:border-[#75A9A5]"
                        />
                        <label className="mb-1.5 mt-3 block text-[11px] font-medium text-slate-500">
                          Attribution
                        </label>
                        <input
                          value={activePage.author}
                          onChange={(event) =>
                            updatePage("author", event.target.value)
                          }
                          className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-[#75A9A5]"
                        />
                      </>
                    ) : activePage.type !== "cover" &&
                      activePage.type !== "image" ? (
                      <>
                        <label className="mb-1.5 mt-3 block text-[11px] font-medium text-slate-500">
                          Body text
                        </label>
                        <textarea
                          rows={11}
                          value={activePage.body}
                          onChange={(event) =>
                            updatePage("body", event.target.value)
                          }
                          className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-xs leading-6 outline-none focus:border-[#75A9A5]"
                        />
                        <p className="mt-1 text-[10px] text-slate-400">
                          Separate paragraphs with a blank line.
                        </p>
                      </>
                    ) : null}

                    {activePage.type === "image" && (
                      <>
                        <label className="mb-1.5 mt-3 block text-[11px] font-medium text-slate-500">
                          Image URL
                        </label>
                        <input
                          value={activePage.imageUrl}
                          onChange={(event) =>
                            updatePage("imageUrl", event.target.value)
                          }
                          placeholder="https://example.com/image.jpg"
                          className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-[#75A9A5]"
                        />
                      </>
                    )}
                  </section>

                  <div className="h-px bg-slate-100" />

                  <section>
                    <h3 className="mb-3 text-xs font-semibold text-slate-800">
                      Page organization
                    </h3>
                    <label className="mb-1.5 block text-[11px] font-medium text-slate-500">
                      Chapter
                    </label>
                    <input
                      value={activePage.chapter}
                      onChange={(event) =>
                        updatePage("chapter", event.target.value)
                      }
                      list="ebook-chapters"
                      className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-[#75A9A5]"
                    />
                    <datalist id="ebook-chapters">
                      {chapters.map((chapter) => (
                        <option key={chapter} value={chapter} />
                      ))}
                    </datalist>
                  </section>
                </div>
              ) : (
                <div className="space-y-6">
                  <section>
                    <h3 className="mb-3 text-xs font-semibold text-slate-800">
                      Typography
                    </h3>
                    <label className="mb-2 flex items-center justify-between text-[11px] font-medium text-slate-500">
                      Title size
                      <span className="tabular-nums">{activePage.titleSize}px</span>
                    </label>
                    <input
                      type="range"
                      min="20"
                      max="60"
                      value={activePage.titleSize}
                      onChange={(event) =>
                        updatePage("titleSize", Number(event.target.value))
                      }
                      className="w-full accent-[#397E79]"
                    />

                    <label className="mb-2 mt-5 flex items-center justify-between text-[11px] font-medium text-slate-500">
                      Body size
                      <span className="tabular-nums">{activePage.bodySize}px</span>
                    </label>
                    <input
                      type="range"
                      min="11"
                      max="24"
                      value={activePage.bodySize}
                      onChange={(event) =>
                        updatePage("bodySize", Number(event.target.value))
                      }
                      className="w-full accent-[#397E79]"
                    />
                  </section>

                  <div className="h-px bg-slate-100" />

                  <section>
                    <h3 className="mb-3 text-xs font-semibold text-slate-800">
                      Text alignment
                    </h3>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          ["left", AlignLeft],
                          ["center", AlignCenter],
                          ["right", AlignRight],
                        ] as const
                      ).map(([align, Icon]) => (
                        <button
                          key={align}
                          onClick={() => updatePage("alignment", align)}
                          className={`flex h-10 items-center justify-center rounded-lg border transition ${
                            activePage.alignment === align
                              ? "border-[#75A9A5] bg-[#F0F7F6] text-[#236B68]"
                              : "border-slate-200 text-slate-500 hover:bg-slate-50"
                          }`}
                        >
                          <Icon size={16} />
                        </button>
                      ))}
                    </div>
                  </section>

                  <div className="h-px bg-slate-100" />

                  <section>
                    <h3 className="mb-3 text-xs font-semibold text-slate-800">
                      Page colors
                    </h3>
                    {(
                      [
                        ["Background", "background"],
                        ["Title", "titleColor"],
                        ["Body text", "bodyColor"],
                        ["Accent", "accent"],
                      ] as const
                    ).map(([label, key]) => (
                      <div
                        key={key}
                        className="mb-3 flex items-center justify-between"
                      >
                        <span className="text-[11px] text-slate-500">
                          {label}
                        </span>
                        <label className="flex h-8 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-2">
                          <span
                            className="h-4 w-4 rounded border border-black/10"
                            style={{ background: activePage[key] }}
                          />
                          <span className="text-[10px] font-medium uppercase text-slate-500">
                            {activePage[key]}
                          </span>
                          <input
                            type="color"
                            value={activePage[key]}
                            onChange={(event) =>
                              updatePage(key, event.target.value)
                            }
                            className="h-5 w-5 cursor-pointer opacity-0"
                            aria-label={`${label} color`}
                          />
                        </label>
                      </div>
                    ))}
                  </section>

                  <div className="rounded-xl bg-[#F3F7F6] p-3">
                    <div className="flex items-start gap-2">
                      <Sparkles
                        size={15}
                        className="mt-0.5 shrink-0 text-[#397E79]"
                      />
                      <div>
                        <p className="text-[11px] font-semibold text-[#285E5A]">
                          Design tip
                        </p>
                        <p className="mt-1 text-[10px] leading-5 text-slate-500">
                          Use a consistent title scale and generous spacing.
                          A clear visual hierarchy makes long-form content
                          easier to read.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-slate-100 p-3">
              <div className="flex items-center gap-2 text-[10px] text-slate-400">
                <CircleHelp size={13} />
                Changes update the page preview instantly.
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}

function BookPageCanvas({
  page,
  pageNumber,
  totalPages,
  author,
  onChange,
  readOnly,
}: {
  page: BookPage;
  pageNumber: number;
  totalPages: number;
  author: string;
  onChange: <K extends keyof BookPage>(key: K, value: BookPage[K]) => void;
  readOnly: boolean;
}) {
  const titleStyle = {
    color: page.titleColor,
    fontSize: `${page.titleSize}px`,
    textAlign: page.alignment as Align,
    lineHeight: 1.12,
    whiteSpace: "pre-wrap" as const,
  };

  const bodyStyle = {
    color: page.bodyColor,
    fontSize: `${page.bodySize}px`,
    textAlign: page.alignment as Align,
    lineHeight: 1.9,
    whiteSpace: "pre-wrap" as const,
  };

  const editableClass =
    "w-full bg-transparent outline-none transition focus-visible:ring-1 focus-visible:ring-[#9DBBB7]";

  if (page.type === "cover") {
    return (
      <div className="relative flex h-full flex-col items-center justify-center px-[72px] py-[90px] text-center">
        <div
          className="absolute left-12 right-12 top-12 h-px"
          style={{ background: page.accent, opacity: 0.65 }}
        />
        <div
          className="mb-12 h-1 w-16 rounded-full"
          style={{ background: page.accent }}
        />
        <textarea
          readOnly={readOnly}
          value={page.title}
          onChange={(event) => onChange("title", event.target.value)}
          rows={3}
          className={`${editableClass} resize-none text-center font-semibold tracking-tight`}
          style={titleStyle}
        />
        <input
          readOnly={readOnly}
          value={page.subtitle}
          onChange={(event) => onChange("subtitle", event.target.value)}
          className={`${editableClass} mt-7 text-center font-sans text-sm leading-7`}
          style={{ color: page.bodyColor }}
        />
        <div
          className="mt-16 h-px w-20"
          style={{ background: page.accent, opacity: 0.75 }}
        />
        <p
          className="mt-5 font-sans text-[11px] uppercase tracking-[0.28em]"
          style={{ color: page.accent }}
        >
          {author}
        </p>
        <div
          className="absolute bottom-12 left-12 right-12 h-px"
          style={{ background: page.accent, opacity: 0.65 }}
        />
      </div>
    );
  }

  if (page.type === "chapter") {
    return (
      <div className="flex h-full flex-col justify-center px-[78px] py-[80px]">
        <div
          className="mb-8 h-1 w-14 rounded-full"
          style={{ background: page.accent }}
        />
        <p
          className="mb-5 font-sans text-[11px] font-semibold uppercase tracking-[0.25em]"
          style={{ color: page.accent }}
        >
          {page.subtitle || page.chapter}
        </p>
        <textarea
          readOnly={readOnly}
          value={page.title}
          onChange={(event) => onChange("title", event.target.value)}
          rows={3}
          className={`${editableClass} resize-none font-semibold tracking-tight`}
          style={titleStyle}
        />
        <textarea
          readOnly={readOnly}
          value={page.body}
          onChange={(event) => onChange("body", event.target.value)}
          rows={4}
          placeholder="Add a short chapter introduction..."
          className={`${editableClass} mt-8 resize-none font-sans`}
          style={bodyStyle}
        />
        <span
          className="mt-16 font-sans text-[10px] tracking-[0.2em]"
          style={{ color: page.accent }}
        >
          {String(pageNumber).padStart(2, "0")}
        </span>
      </div>
    );
  }

  if (page.type === "quote") {
    return (
      <div className="flex h-full flex-col items-center justify-center px-[78px] text-center">
        <div
          className="mb-10 text-7xl leading-none"
          style={{ color: page.accent }}
        >
          “
        </div>
        <textarea
          readOnly={readOnly}
          value={page.quote}
          onChange={(event) => onChange("quote", event.target.value)}
          rows={5}
          className={`${editableClass} resize-none font-semibold italic`}
          style={titleStyle}
        />
        <div
          className="mb-5 mt-10 h-px w-12"
          style={{ background: page.accent }}
        />
        <input
          readOnly={readOnly}
          value={page.author}
          onChange={(event) => onChange("author", event.target.value)}
          className={`${editableClass} text-center font-sans text-xs uppercase tracking-[0.2em]`}
          style={{ color: page.bodyColor }}
        />
        <span
          className="absolute bottom-12 font-sans text-[10px]"
          style={{ color: page.accent }}
        >
          {String(pageNumber).padStart(2, "0")}
        </span>
      </div>
    );
  }

  if (page.type === "image") {
    return (
      <div className="flex h-full flex-col px-[65px] py-[80px]">
        <textarea
          readOnly={readOnly}
          value={page.title}
          onChange={(event) => onChange("title", event.target.value)}
          rows={2}
          className={`${editableClass} mb-8 resize-none font-semibold`}
          style={titleStyle}
        />
        {page.imageUrl ? (
          <img
            src={page.imageUrl}
            alt={page.title}
            className="min-h-0 flex-1 object-cover"
          />
        ) : (
          <div
            className="flex min-h-0 flex-1 flex-col items-center justify-center border border-dashed"
            style={{ borderColor: page.accent, background: `${page.accent}10` }}
          >
            <ImageIcon size={34} style={{ color: page.accent }} />
            <p className="mt-3 font-sans text-xs" style={{ color: page.bodyColor }}>
              Add an image URL in the Content panel
            </p>
          </div>
        )}
        <p
          className="mt-5 font-sans text-[10px]"
          style={{ color: page.bodyColor }}
        >
          {page.subtitle}
        </p>
      </div>
    );
  }

  return (
    <div className="relative flex h-full flex-col px-[72px] py-[74px]">
      <div
        className="mb-10 h-1 w-12 rounded-full"
        style={{ background: page.accent }}
      />
      <textarea
        readOnly={readOnly}
        value={page.title}
        onChange={(event) => onChange("title", event.target.value)}
        rows={2}
        className={`${editableClass} resize-none font-semibold tracking-tight`}
        style={titleStyle}
      />
      {page.subtitle && (
        <input
          readOnly={readOnly}
          value={page.subtitle}
          onChange={(event) => onChange("subtitle", event.target.value)}
          className={`${editableClass} mt-4 font-sans text-sm`}
          style={{ color: page.accent }}
        />
      )}
      <textarea
        readOnly={readOnly}
        value={page.body}
        onChange={(event) => onChange("body", event.target.value)}
        rows={13}
        className={`${editableClass} mt-9 min-h-[360px] flex-1 resize-none font-sans`}
        style={bodyStyle}
      />
      <div
        className="mt-8 flex items-center justify-between border-t pt-4 font-sans text-[10px]"
        style={{ borderColor: `${page.bodyColor}35`, color: page.bodyColor }}
      >
        <span>{page.chapter}</span>
        <span>{String(pageNumber).padStart(2, "0")}</span>
      </div>
      <span className="sr-only">{totalPages} total pages</span>
    </div>
  );
}

function BookPagePrintContent({
  page,
  pageNumber,
  author,
}: {
  page: BookPage;
  pageNumber: number;
  author: string;
}) {
  const titleStyle = {
    color: page.titleColor,
    fontSize: `${page.titleSize}px`,
    lineHeight: 1.15,
    whiteSpace: "pre-wrap" as const,
  };

  const bodyStyle = {
    color: page.bodyColor,
    fontSize: `${page.bodySize}px`,
    lineHeight: 1.9,
    whiteSpace: "pre-wrap" as const,
  };

  if (page.type === "cover") {
    return (
      <div className="flex h-full flex-col items-center justify-center text-center">
        <div
          className="mb-12 h-1 w-16"
          style={{ background: page.accent }}
        />
        <h1 style={titleStyle}>{page.title}</h1>
        <p className="mt-8 text-base" style={{ color: page.bodyColor }}>
          {page.subtitle}
        </p>
        <div className="mt-16 h-px w-20" style={{ background: page.accent }} />
        <p className="mt-6 text-xs uppercase tracking-[0.25em]" style={{ color: page.accent }}>
          {author}
        </p>
      </div>
    );
  }

  if (page.type === "quote") {
    return (
      <div className="flex h-full flex-col items-center justify-center text-center">
        <div className="mb-8 text-7xl" style={{ color: page.accent }}>“</div>
        <h2 style={titleStyle}>{page.quote}</h2>
        <p className="mt-10 text-xs uppercase tracking-widest" style={{ color: page.bodyColor }}>
          {page.author}
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col justify-center">
      <p className="mb-6 text-xs uppercase tracking-[0.2em]" style={{ color: page.accent }}>
        {page.subtitle || page.chapter}
      </p>
      <h1 style={titleStyle}>{page.title}</h1>
      {page.type === "image" && page.imageUrl && (
        <img src={page.imageUrl} alt={page.title} className="my-8 max-h-[150mm] w-full object-cover" />
      )}
      {page.type !== "image" && (
        <div className="mt-8" style={bodyStyle}>
          {page.body}
        </div>
      )}
      <div className="mt-auto flex justify-between border-t pt-4 text-xs" style={{ borderColor: `${page.bodyColor}35`, color: page.bodyColor }}>
        <span>{page.chapter}</span>
        <span>{String(pageNumber).padStart(2, "0")}</span>
      </div>
    </div>
  );
}
