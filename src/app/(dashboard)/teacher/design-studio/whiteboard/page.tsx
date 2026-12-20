
"use client";

import { useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Circle,
  Copy,
  Download,
  Grid2X2,
  Hand,
  HelpCircle,
  Layers,
  Minus,
  MousePointer2,
  Plus,
  Redo2,
  StickyNote,
  Square,
  Trash2,
  Type,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
  MoreHorizontal,
  Palette,
  MessageSquareText,
  Shapes,
  Maximize2,
} from "lucide-react";
import { Button } from "@/components/ui/button";

type ElementType = "note" | "text" | "rectangle" | "circle" | "connector";

type BoardElement = {
  id: string;
  type: ElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  text: string;
  color: string;
  textColor: string;
  fontSize: number;
  rotation: number;
};

type Tool = "select" | "hand" | "note" | "text" | "rectangle" | "circle" | "connector";

const BOARD_WIDTH = 1800;
const BOARD_HEIGHT = 1200;

const noteColors = [
  { name: "Yellow", value: "#FFF0A8" },
  { name: "Pink", value: "#FFD9E5" },
  { name: "Blue", value: "#D8EAFE" },
  { name: "Green", value: "#D8F2DF" },
  { name: "Purple", value: "#E9DDFB" },
  { name: "Orange", value: "#FFE2C7" },
];

const uid = () => `element-${Math.random().toString(36).slice(2, 10)}`;

const initialElements: BoardElement[] = [
  {
    id: "e-1",
    type: "note",
    x: 170,
    y: 150,
    width: 220,
    height: 180,
    text: "Define the problem\n\nWhat are we trying to solve?",
    color: "#FFF0A8",
    textColor: "#554A25",
    fontSize: 17,
    rotation: -2,
  },
  {
    id: "e-2",
    type: "note",
    x: 480,
    y: 150,
    width: 220,
    height: 180,
    text: "Research\n\nUnderstand the audience and their needs.",
    color: "#D8EAFE",
    textColor: "#294967",
    fontSize: 17,
    rotation: 1,
  },
  {
    id: "e-3",
    type: "note",
    x: 790,
    y: 150,
    width: 220,
    height: 180,
    text: "Explore ideas\n\nGenerate different solutions.",
    color: "#D8F2DF",
    textColor: "#315A3C",
    fontSize: 17,
    rotation: -1,
  },
  {
    id: "e-4",
    type: "note",
    x: 1100,
    y: 150,
    width: 220,
    height: 180,
    text: "Build & test\n\nCreate a simple prototype.",
    color: "#E9DDFB",
    textColor: "#56416D",
    fontSize: 17,
    rotation: 2,
  },
  {
    id: "e-5",
    type: "text",
    x: 170,
    y: 65,
    width: 600,
    height: 55,
    text: "THE DESIGN THINKING PROCESS",
    color: "transparent",
    textColor: "#263746",
    fontSize: 28,
    rotation: 0,
  },
  {
    id: "e-6",
    type: "text",
    x: 170,
    y: 380,
    width: 600,
    height: 70,
    text: "Key questions to explore",
    color: "transparent",
    textColor: "#263746",
    fontSize: 24,
    rotation: 0,
  },
  {
    id: "e-7",
    type: "note",
    x: 170,
    y: 490,
    width: 250,
    height: 160,
    text: "Who is the audience?\n\nIdentify the people this solution should help.",
    color: "#FFE2C7",
    textColor: "#68472D",
    fontSize: 16,
    rotation: 1,
  },
  {
    id: "e-8",
    type: "note",
    x: 470,
    y: 490,
    width: 250,
    height: 160,
    text: "What is the main challenge?\n\nUnderstand the root cause.",
    color: "#FFD9E5",
    textColor: "#704252",
    fontSize: 16,
    rotation: -1,
  },
  {
    id: "e-9",
    type: "note",
    x: 770,
    y: 490,
    width: 250,
    height: 160,
    text: "How will we measure success?\n\nChoose clear outcomes.",
    color: "#D8EAFE",
    textColor: "#294967",
    fontSize: 16,
    rotation: 1,
  },
];

export default function WhiteboardPage() {
  const [elements, setElements] = useState<BoardElement[]>(initialElements);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeTool, setActiveTool] = useState<Tool>("select");
  const [zoom, setZoom] = useState(75);
  const [showGrid, setShowGrid] = useState(true);
  const [boardTitle, setBoardTitle] = useState("Design Thinking Workshop");
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [showInspector, setShowInspector] = useState(true);
  const [showHelp, setShowHelp] = useState(false);
  const [savedLabel, setSavedLabel] = useState("Local workspace");
  const [history, setHistory] = useState<BoardElement[][]>([]);
  const [future, setFuture] = useState<BoardElement[][]>([]);
  const [dragging, setDragging] = useState<{
    id: string;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  const boardRef = useRef<HTMLDivElement>(null);

  const selectedElement = useMemo(
    () => elements.find((element) => element.id === selectedId) ?? null,
    [elements, selectedId]
  );

  function commit(next: BoardElement[]) {
    setHistory((current) => [...current.slice(-39), elements]);
    setFuture([]);
    setElements(next);
    setSavedLabel("Unsaved local changes");
  }

  function updateSelected<K extends keyof BoardElement>(
    key: K,
    value: BoardElement[K]
  ) {
    if (!selectedId) return;
    const next = elements.map((element) =>
      element.id === selectedId ? { ...element, [key]: value } : element
    );
    commit(next);
  }

  function updateElementDuringDrag(id: string, x: number, y: number) {
    setElements((current) =>
      current.map((element) =>
        element.id === id ? { ...element, x, y } : element
      )
    );
    setSavedLabel("Unsaved local changes");
  }

  function addElement(type: ElementType, x?: number, y?: number) {
    const defaults: Record<ElementType, Partial<BoardElement>> = {
      note: {
        width: 220,
        height: 180,
        text: "Write your thoughts here...",
        color: "#FFF0A8",
        textColor: "#554A25",
        fontSize: 17,
      },
      text: {
        width: 300,
        height: 70,
        text: "Add a heading",
        color: "transparent",
        textColor: "#263746",
        fontSize: 26,
      },
      rectangle: {
        width: 220,
        height: 140,
        text: "Add a label",
        color: "#D8EAFE",
        textColor: "#294967",
        fontSize: 16,
      },
      circle: {
        width: 170,
        height: 170,
        text: "Idea",
        color: "#D8F2DF",
        textColor: "#315A3C",
        fontSize: 17,
      },
      connector: {
        width: 180,
        height: 4,
        text: "",
        color: "#64748B",
        textColor: "#64748B",
        fontSize: 14,
      },
    };

    const base = defaults[type];
    const element: BoardElement = {
      id: uid(),
      type,
      x: x ?? 650,
      y: y ?? 450,
      width: base.width ?? 200,
      height: base.height ?? 100,
      text: base.text ?? "",
      color: base.color ?? "#FFF0A8",
      textColor: base.textColor ?? "#263746",
      fontSize: base.fontSize ?? 16,
      rotation: 0,
    };

    commit([...elements, element]);
    setSelectedId(element.id);
    setActiveTool("select");
  }

  function deleteSelected() {
    if (!selectedId) return;
    commit(elements.filter((element) => element.id !== selectedId));
    setSelectedId(null);
  }

  function duplicateSelected() {
    if (!selectedElement) return;
    const copy = {
      ...selectedElement,
      id: uid(),
      x: selectedElement.x + 35,
      y: selectedElement.y + 35,
    };
    commit([...elements, copy]);
    setSelectedId(copy.id);
  }

  function undo() {
    if (!history.length) return;
    const previous = history[history.length - 1];
    setFuture((current) => [...current, elements]);
    setHistory((current) => current.slice(0, -1));
    setElements(previous);
    setSelectedId(null);
    setSavedLabel("Unsaved local changes");
  }

  function redo() {
    if (!future.length) return;
    const next = future[future.length - 1];
    setHistory((current) => [...current, elements]);
    setFuture((current) => current.slice(0, -1));
    setElements(next);
    setSelectedId(null);
    setSavedLabel("Unsaved local changes");
  }

  function exportBoard() {
    const data = {
      title: boardTitle,
      width: BOARD_WIDTH,
      height: BOARD_HEIGHT,
      exportedAt: new Date().toISOString(),
      elements,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${boardTitle.trim().replace(/[^a-z0-9]+/gi, "-").toLowerCase() || "whiteboard"}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function getBoardPosition(event: React.PointerEvent) {
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return { x: 500, y: 400 };

    return {
      x: (event.clientX - rect.left) / (zoom / 100),
      y: (event.clientY - rect.top) / (zoom / 100),
    };
  }

  function handleBoardPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return;

    setSelectedId(null);

    if (activeTool === "note" || activeTool === "text") {
      const point = getBoardPosition(event);
      addElement(activeTool, point.x, point.y);
    } else if (activeTool === "rectangle" || activeTool === "circle" || activeTool === "connector") {
      const point = getBoardPosition(event);
      addElement(activeTool, point.x, point.y);
    }
  }

  function handleElementPointerDown(
    event: React.PointerEvent<HTMLDivElement>,
    element: BoardElement
  ) {
    event.stopPropagation();

    if (activeTool !== "select" && activeTool !== "hand") return;

    setSelectedId(element.id);

    if (activeTool === "hand") return;

    const point = getBoardPosition(event);
    setDragging({
      id: element.id,
      offsetX: point.x - element.x,
      offsetY: point.y - element.y,
    });

    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handleElementPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!dragging) return;
    const point = getBoardPosition(event);
    updateElementDuringDrag(
      dragging.id,
      Math.max(0, point.x - dragging.offsetX),
      Math.max(0, point.y - dragging.offsetY)
    );
  }

  function handleElementPointerUp() {
    if (dragging) {
      setHistory((current) => [...current.slice(-39), elements]);
      setFuture([]);
    }
    setDragging(null);
  }

  function changeZoom(amount: number) {
    setZoom((current) => Math.min(125, Math.max(30, current + amount)));
  }

  function resetBoard() {
    if (!window.confirm("Clear the entire board? This cannot be undone.")) return;
    commit([]);
    setSelectedId(null);
  }

  return (
    <div className="fixed inset-0 z-40 flex flex-col overflow-hidden bg-[#F4F6F8] text-slate-800">
      {/* Header */}
      <header className="z-30 flex h-[62px] shrink-0 items-center justify-between border-b border-slate-200 bg-white px-5">
        <div className="flex min-w-0 items-center gap-3">
          <button
            onClick={() => (window.location.href = "/teacher")}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100"
            title="Back to Design Studio"
          >
            <ArrowLeft size={18} />
          </button>

          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF2F2] text-[#236B68]">
            <Layers size={18} />
          </div>

          <div className="min-w-0">
            {isEditingTitle ? (
              <input
                autoFocus
                value={boardTitle}
                onChange={(event) => setBoardTitle(event.target.value)}
                onBlur={() => setIsEditingTitle(false)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") setIsEditingTitle(false);
                }}
                className="w-64 border-b border-[#75A9A5] bg-transparent text-sm font-semibold outline-none"
              />
            ) : (
              <button
                onClick={() => setIsEditingTitle(true)}
                className="max-w-[260px] truncate text-left text-sm font-semibold text-slate-800 hover:text-[#236B68]"
              >
                {boardTitle}
              </button>
            )}
            <p className="mt-0.5 text-[10px] text-slate-400">
              {savedLabel} · {elements.length} objects
            </p>
          </div>

          <div className="ml-5 hidden h-8 items-center rounded-lg border border-slate-200 px-3 md:flex">
            <span className="text-[11px] text-slate-400">Board</span>
            <span className="mx-2 text-slate-300">/</span>
            <span className="text-[11px] font-medium text-slate-600">
              Workshop canvas
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-1 rounded-lg border border-slate-200 p-1 sm:flex">
            <button
              onClick={undo}
              disabled={!history.length}
              className="flex h-7 w-7 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 disabled:opacity-30"
              title="Undo"
            >
              <Undo2 size={15} />
            </button>
            <button
              onClick={redo}
              disabled={!future.length}
              className="flex h-7 w-7 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 disabled:opacity-30"
              title="Redo"
            >
              <Redo2 size={15} />
            </button>
          </div>

          <button
            onClick={() => setShowHelp(!showHelp)}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
            title="Help"
          >
            <HelpCircle size={17} />
          </button>

          <Button
            variant="outline"
            size="sm"
            onClick={exportBoard}
            className="h-9 gap-2 border-slate-200 text-xs"
          >
            <Download size={14} />
            Export
          </Button>
        </div>
      </header>

      {/* Workspace */}
      <div className="relative flex min-h-0 flex-1">
        {/* Left tool rail */}
        <aside className="z-20 flex w-[68px] shrink-0 flex-col items-center border-r border-slate-200 bg-white py-4">
          <div className="mb-3 text-[9px] font-semibold uppercase tracking-[0.14em] text-slate-400">
            Tools
          </div>

          <div className="flex w-full flex-col items-center gap-1 px-2">
            {(
              [
                ["select", MousePointer2, "Select"],
                ["hand", Hand, "Hand tool"],
                ["note", StickyNote, "Sticky note"],
                ["text", Type, "Text"],
                ["rectangle", Square, "Rectangle"],
                ["circle", Circle, "Circle"],
                ["connector", ArrowRight, "Connector"],
              ] as const
            ).map(([tool, Icon, label]) => (
              <button
                key={tool}
                onClick={() => setActiveTool(tool)}
                title={label}
                className={`flex h-11 w-11 flex-col items-center justify-center rounded-xl transition ${
                  activeTool === tool
                    ? "bg-[#EAF2F2] text-[#236B68] ring-1 ring-[#CDE1DF]"
                    : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                }`}
              >
                <Icon size={18} />
              </button>
            ))}
          </div>

          <div className="my-4 h-px w-8 bg-slate-200" />

          <button
            onClick={() => setShowGrid(!showGrid)}
            title={showGrid ? "Hide grid" : "Show grid"}
            className={`flex h-11 w-11 items-center justify-center rounded-xl transition ${
              showGrid
                ? "bg-slate-100 text-slate-700"
                : "text-slate-400 hover:bg-slate-100"
            }`}
          >
            <Grid2X2 size={17} />
          </button>

          <div className="mt-auto flex flex-col items-center gap-2">
            <button
              onClick={resetBoard}
              title="Clear board"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 transition hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 size={17} />
            </button>
            <div className="h-8 w-8 rounded-full bg-gradient-to-br from-[#B7D7D3] to-[#4C817D] text-center text-xs font-semibold leading-8 text-white">
              M
            </div>
          </div>
        </aside>

        {/* Canvas area */}
        <main className="relative min-w-0 flex-1 overflow-hidden">
          {/* Floating tool hint */}
          <div className="absolute left-5 top-5 z-20 flex items-center gap-2 rounded-lg border border-slate-200 bg-white/95 px-3 py-2 shadow-sm backdrop-blur">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#EAF2F2] text-[#236B68]">
              {activeTool === "select" ? (
                <MousePointer2 size={13} />
              ) : activeTool === "hand" ? (
                <Hand size={13} />
              ) : activeTool === "note" ? (
                <StickyNote size={13} />
              ) : activeTool === "text" ? (
                <Type size={13} />
              ) : (
                <Shapes size={13} />
              )}
            </span>
            <span className="text-[11px] font-medium text-slate-600">
              {activeTool === "select"
                ? "Select and move objects"
                : activeTool === "hand"
                  ? "Hand tool"
                  : `Click canvas to add ${activeTool}`}
            </span>
          </div>

          {/* Board */}
          <div className="absolute inset-0 overflow-auto">
            <div
              ref={boardRef}
              onPointerDown={handleBoardPointerDown}
              className="relative m-12 select-none"
              style={{
                width: BOARD_WIDTH * (zoom / 100),
                height: BOARD_HEIGHT * (zoom / 100),
                backgroundColor: "#FFFFFF",
                backgroundImage: showGrid
                  ? "radial-gradient(#CBD2D9 0.8px, transparent 0.8px)"
                  : "none",
                backgroundSize: `${24 * (zoom / 100)}px ${24 * (zoom / 100)}px`,
                boxShadow: "0 4px 30px rgba(28, 42, 56, 0.09)",
                touchAction: "none",
              }}
            >
              <div
                className="absolute left-0 top-0 origin-top-left"
                style={{
                  width: BOARD_WIDTH,
                  height: BOARD_HEIGHT,
                  transform: `scale(${zoom / 100})`,
                }}
              >
                {elements.map((element) => (
                  <BoardObject
                    key={element.id}
                    element={element}
                    selected={selectedId === element.id}
                    onPointerDown={handleElementPointerDown}
                    onPointerMove={handleElementPointerMove}
                    onPointerUp={handleElementPointerUp}
                    onTextChange={(text) => {
                      setElements((current) =>
                        current.map((item) =>
                          item.id === element.id ? { ...item, text } : item
                        )
                      );
                      setSavedLabel("Unsaved local changes");
                    }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Bottom controls */}
          <div className="absolute bottom-5 left-5 z-20 flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
            <button
              onClick={() => changeZoom(-10)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              title="Zoom out"
            >
              <ZoomOut size={15} />
            </button>
            <button
              onClick={() => setZoom(75)}
              className="min-w-[48px] text-center text-[11px] font-semibold tabular-nums text-slate-600"
              title="Reset zoom"
            >
              {zoom}%
            </button>
            <button
              onClick={() => changeZoom(10)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              title="Zoom in"
            >
              <ZoomIn size={15} />
            </button>
            <div className="mx-1 h-5 w-px bg-slate-200" />
            <button
              onClick={() => setZoom(55)}
              className="rounded-lg px-2 text-[10px] font-medium text-slate-500 hover:bg-slate-100"
            >
              Fit
            </button>
          </div>

          {/* Selection toolbar */}
          {selectedElement && (
            <div className="absolute right-5 top-5 z-20 flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
              <button
                onClick={duplicateSelected}
                title="Duplicate"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <Copy size={15} />
              </button>
              <button
                onClick={deleteSelected}
                title="Delete"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 size={15} />
              </button>
              <button
                onClick={() => setShowInspector(!showInspector)}
                title="Toggle properties"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <MoreHorizontal size={16} />
              </button>
            </div>
          )}

          {/* Help popover */}
          {showHelp && (
            <div className="absolute left-5 top-[76px] z-30 w-[280px] rounded-xl border border-slate-200 bg-white p-4 shadow-xl">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-800">
                  Whiteboard shortcuts
                </p>
                <button
                  onClick={() => setShowHelp(false)}
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X size={15} />
                </button>
              </div>
              <div className="space-y-3 text-[11px] text-slate-500">
                <Shortcut label="Select tool" keys="V" />
                <Shortcut label="Hand tool" keys="H" />
                <Shortcut label="Delete selected object" keys="Delete" />
                <Shortcut label="Undo" keys="Ctrl / ⌘ + Z" />
                <p className="border-t border-slate-100 pt-3 leading-5">
                  Choose a tool, then click the canvas to add an object.
                  Select an object to edit its properties.
                </p>
              </div>
            </div>
          )}
        </main>

        {/* Right inspector */}
        {showInspector && (
          <aside className="z-20 flex w-[280px] shrink-0 flex-col border-l border-slate-200 bg-white">
            <div className="flex h-[54px] shrink-0 items-center justify-between border-b border-slate-100 px-4">
              <div className="flex items-center gap-2">
                <Palette size={16} className="text-slate-500" />
                <span className="text-xs font-semibold text-slate-800">
                  Properties
                </span>
              </div>
              <button
                onClick={() => setShowInspector(false)}
                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100"
                title="Close inspector"
              >
                <X size={15} />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              {selectedElement ? (
                <div className="space-y-5">
                  <section>
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="text-xs font-semibold text-slate-800">
                        Selected object
                      </h3>
                      <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] capitalize text-slate-500">
                        {selectedElement.type}
                      </span>
                    </div>

                    {selectedElement.type !== "connector" && (
                      <>
                        <label className="mb-1.5 block text-[11px] font-medium text-slate-500">
                          Text
                        </label>
                        <textarea
                          rows={4}
                          value={selectedElement.text}
                          onChange={(event) =>
                            updateSelected("text", event.target.value)
                          }
                          className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-xs leading-5 outline-none focus:border-[#75A9A5]"
                        />
                      </>
                    )}
                  </section>

                  <div className="h-px bg-slate-100" />

                  {selectedElement.type !== "text" &&
                    selectedElement.type !== "connector" && (
                      <section>
                        <h3 className="mb-3 text-xs font-semibold text-slate-800">
                          Fill color
                        </h3>
                        <div className="grid grid-cols-6 gap-2">
                          {noteColors.map((color) => (
                            <button
                              key={color.value}
                              onClick={() => updateSelected("color", color.value)}
                              title={color.name}
                              className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${
                                selectedElement.color === color.value
                                  ? "border-slate-700 ring-2 ring-slate-200"
                                  : "border-black/5 hover:scale-105"
                              }`}
                              style={{ background: color.value }}
                            >
                              {selectedElement.color === color.value && (
                                <Check size={13} className="text-slate-700" />
                              )}
                            </button>
                          ))}
                        </div>
                        <label className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
                          Custom color
                          <input
                            type="color"
                            value={selectedElement.color}
                            onChange={(event) =>
                              updateSelected("color", event.target.value)
                            }
                            className="h-8 w-10 cursor-pointer rounded border border-slate-200 bg-white p-1"
                          />
                        </label>
                      </section>
                    )}

                  <section>
                    <h3 className="mb-3 text-xs font-semibold text-slate-800">
                      Text style
                    </h3>
                    <label className="mb-2 flex items-center justify-between text-[11px] text-slate-500">
                      Font size
                      <span className="font-medium tabular-nums">
                        {selectedElement.fontSize}px
                      </span>
                    </label>
                    <input
                      type="range"
                      min="12"
                      max="36"
                      value={selectedElement.fontSize}
                      onChange={(event) =>
                        updateSelected("fontSize", Number(event.target.value))
                      }
                      className="w-full accent-[#397E79]"
                    />

                    <label className="mb-2 mt-4 flex items-center justify-between text-[11px] text-slate-500">
                      Text color
                      <input
                        type="color"
                        value={selectedElement.textColor}
                        onChange={(event) =>
                          updateSelected("textColor", event.target.value)
                        }
                        className="h-8 w-10 cursor-pointer rounded border border-slate-200 bg-white p-1"
                      />
                    </label>
                  </section>

                  <div className="h-px bg-slate-100" />

                  <section>
                    <h3 className="mb-3 text-xs font-semibold text-slate-800">
                      Position & size
                    </h3>
                    <div className="grid grid-cols-2 gap-2">
                      <NumberField
                        label="X position"
                        value={selectedElement.x}
                        onChange={(value) => updateSelected("x", value)}
                      />
                      <NumberField
                        label="Y position"
                        value={selectedElement.y}
                        onChange={(value) => updateSelected("y", value)}
                      />
                      <NumberField
                        label="Width"
                        value={selectedElement.width}
                        onChange={(value) =>
                          updateSelected("width", Math.max(30, value))
                        }
                      />
                      <NumberField
                        label="Height"
                        value={selectedElement.height}
                        onChange={(value) =>
                          updateSelected("height", Math.max(4, value))
                        }
                      />
                    </div>
                  </section>

                  <div className="h-px bg-slate-100" />

                  <div className="space-y-2">
                    <button
                      onClick={duplicateSelected}
                      className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
                    >
                      <Copy size={14} />
                      Duplicate object
                    </button>
                    <button
                      onClick={deleteSelected}
                      className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-red-100 text-xs font-medium text-red-600 transition hover:bg-red-50"
                    >
                      <Trash2 size={14} />
                      Delete object
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex h-full flex-col items-center justify-center px-3 text-center">
                  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F0F4F5] text-slate-400">
                    <MousePointer2 size={23} />
                  </div>
                  <h3 className="text-xs font-semibold text-slate-700">
                    Nothing selected
                  </h3>
                  <p className="mt-2 text-[11px] leading-5 text-slate-400">
                    Select an object on the board to edit its text, color,
                    position, and size.
                  </p>

                  <div className="mt-7 w-full rounded-xl border border-slate-200 p-3 text-left">
                    <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                      Quick add
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <QuickAdd
                        icon={<StickyNote size={15} />}
                        label="Sticky note"
                        onClick={() => addElement("note")}
                      />
                      <QuickAdd
                        icon={<Type size={15} />}
                        label="Text"
                        onClick={() => addElement("text")}
                      />
                      <QuickAdd
                        icon={<Square size={15} />}
                        label="Rectangle"
                        onClick={() => addElement("rectangle")}
                      />
                      <QuickAdd
                        icon={<Circle size={15} />}
                        label="Circle"
                        onClick={() => addElement("circle")}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-slate-100 p-3">
              <div className="flex items-center gap-2 text-[10px] text-slate-400">
                <MessageSquareText size={13} />
                Select an object to see its settings.
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}

function BoardObject({
  element,
  selected,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onTextChange,
}: {
  element: BoardElement;
  selected: boolean;
  onPointerDown: (
    event: React.PointerEvent<HTMLDivElement>,
    element: BoardElement
  ) => void;
  onPointerMove: (event: React.PointerEvent<HTMLDivElement>) => void;
  onPointerUp: () => void;
  onTextChange: (text: string) => void;
}) {
  const isConnector = element.type === "connector";
  const isText = element.type === "text";

  return (
    <div
      onPointerDown={(event) => onPointerDown(event, element)}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      className={`absolute group ${
        isConnector ? "cursor-move" : "cursor-grab active:cursor-grabbing"
      }`}
      style={{
        left: element.x,
        top: element.y,
        width: element.width,
        height: element.height,
        transform: `rotate(${element.rotation}deg)`,
        touchAction: "none",
        zIndex: selected ? 10 : 1,
      }}
    >
      {isConnector ? (
        <div
          className="absolute left-0 top-1/2 h-[3px] w-full -translate-y-1/2"
          style={{ background: element.color }}
        >
          <div
            className="absolute -right-0.5 -top-[5px] h-0 w-0"
            style={{
              borderTop: "6px solid transparent",
              borderBottom: "6px solid transparent",
              borderLeft: `9px solid ${element.color}`,
            }}
          />
        </div>
      ) : isText ? (
        <textarea
          value={element.text}
          onChange={(event) => onTextChange(event.target.value)}
          onPointerDown={(event) => {
            event.stopPropagation();
            onPointerDown(event as unknown as React.PointerEvent<HTMLDivElement>, element);
          }}
          className="h-full w-full resize-none overflow-hidden bg-transparent font-semibold leading-tight outline-none"
          style={{
            color: element.textColor,
            fontSize: element.fontSize,
            cursor: "text",
          }}
        />
      ) : (
        <div
          className={`relative flex h-full w-full items-center justify-center overflow-hidden p-4 ${
            element.type === "note"
              ? "rounded-sm shadow-[0_5px_14px_rgba(30,40,50,0.12)]"
              : element.type === "circle"
                ? "rounded-full"
                : "rounded-xl"
          }`}
          style={{
            background: element.color,
            color: element.textColor,
            border:
              element.type === "rectangle"
                ? `2px solid ${element.textColor}35`
                : "none",
          }}
        >
          <textarea
            value={element.text}
            onChange={(event) => onTextChange(event.target.value)}
            onPointerDown={(event) => event.stopPropagation()}
            className="h-full w-full resize-none overflow-hidden bg-transparent text-center leading-relaxed outline-none"
            style={{
              color: element.textColor,
              fontSize: element.fontSize,
              cursor: "text",
            }}
          />
          {element.type === "note" && (
            <div
              className="pointer-events-none absolute left-0 right-0 top-0 h-1"
              style={{ background: `${element.textColor}15` }}
            />
          )}
        </div>
      )}

      {selected && (
        <div className="pointer-events-none absolute -inset-1 rounded-md border-2 border-[#438C86]">
          {[
            "left-[-5px] top-[-5px]",
            "right-[-5px] top-[-5px]",
            "bottom-[-5px] left-[-5px]",
            "bottom-[-5px] right-[-5px]",
          ].map((position) => (
            <span
              key={position}
              className={`absolute h-2.5 w-2.5 rounded-sm border border-[#438C86] bg-white ${position}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function Shortcut({ label, keys }: { label: string; keys: string }) {
  return (
    <div className="flex items-center justify-between">
      <span>{label}</span>
      <kbd className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] text-slate-600">
        {keys}
      </kbd>
    </div>
  );
}

function NumberField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10px] text-slate-400">{label}</span>
      <input
        type="number"
        value={Math.round(value)}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-9 w-full rounded-lg border border-slate-200 px-2 text-xs outline-none focus:border-[#75A9A5]"
      />
    </label>
  );
}

function QuickAdd({
  icon,
  label,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex h-9 items-center gap-2 rounded-lg border border-slate-100 px-2 text-left text-[10px] font-medium text-slate-600 transition hover:border-[#CDE1DF] hover:bg-[#F4F9F8] hover:text-[#236B68]"
    >
      {icon}
      {label}
    </button>
  );
}
