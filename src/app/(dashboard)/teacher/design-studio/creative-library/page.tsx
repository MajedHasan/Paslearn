
"use client";

import { useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Archive,
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Copy,
  File,
  FileImage,
  FileText,
  FileVideo,
  Folder,
  FolderOpen,
  FolderPlus,
  Grid2X2,
  Heart,
  Image as ImageIcon,
  LayoutGrid,
  List,
  MoreHorizontal,
  Music2,
  Plus,
  Presentation,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";

type AssetType =
  | "image"
  | "document"
  | "presentation"
  | "video"
  | "audio"
  | "template";

type Asset = {
  id: string;
  name: string;
  type: AssetType;
  folderId: string;
  size: number;
  createdAt: string;
  updatedAt: string;
  favorite: boolean;
  tags: string[];
  description: string;
  preview?: string;
  fileUrl?: string;
  file?: File;
};

type LibraryFolder = {
  id: string;
  name: string;
  color: string;
};

type FilterType = "all" | AssetType | "favorites" | "recent";

const initialFolders: LibraryFolder[] = [
  { id: "all", name: "All resources", color: "#8B5CF6" },
  { id: "lessons", name: "Lesson materials", color: "#0EA5E9" },
  { id: "worksheets", name: "Worksheets", color: "#F59E0B" },
  { id: "presentations", name: "Presentations", color: "#EC4899" },
  { id: "branding", name: "Brand & design", color: "#10B981" },
];

const initialAssets: Asset[] = [
  {
    id: "asset-1",
    name: "Introduction to Mathematics",
    type: "presentation",
    folderId: "presentations",
    size: 4200000,
    createdAt: "2026-11-12",
    updatedAt: "2026-11-17",
    favorite: true,
    tags: ["Mathematics", "Lesson", "Slides"],
    description: "A lesson presentation covering fundamental mathematics concepts.",
  },
  {
    id: "asset-2",
    name: "Algebra Practice Worksheet",
    type: "document",
    folderId: "worksheets",
    size: 850000,
    createdAt: "2026-11-10",
    updatedAt: "2026-11-15",
    favorite: true,
    tags: ["Algebra", "Practice", "Worksheet"],
    description: "Practice exercises for introductory algebra.",
  },
  {
    id: "asset-3",
    name: "Classroom Learning Poster",
    type: "image",
    folderId: "branding",
    size: 2100000,
    createdAt: "2026-11-08",
    updatedAt: "2026-11-08",
    favorite: false,
    tags: ["Classroom", "Poster", "Design"],
    description: "A colorful classroom poster for learning environments.",
    preview:
      "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=900&auto=format&fit=crop&q=85",
  },
  {
    id: "asset-4",
    name: "Science Experiment Guide",
    type: "document",
    folderId: "lessons",
    size: 1250000,
    createdAt: "2026-11-07",
    updatedAt: "2026-11-16",
    favorite: false,
    tags: ["Science", "Experiments", "Guide"],
    description: "A step-by-step classroom science experiment guide.",
  },
  {
    id: "asset-5",
    name: "Online Teaching Template",
    type: "template",
    folderId: "branding",
    size: 560000,
    createdAt: "2026-11-05",
    updatedAt: "2026-11-05",
    favorite: true,
    tags: ["Template", "Online", "Teaching"],
    description: "Reusable template for online teaching sessions.",
  },
  {
    id: "asset-6",
    name: "Photosynthesis Explained",
    type: "video",
    folderId: "lessons",
    size: 18400000,
    createdAt: "2026-11-03",
    updatedAt: "2026-11-14",
    favorite: false,
    tags: ["Biology", "Video", "Science"],
    description: "A visual explanation of the photosynthesis process.",
  },
  {
    id: "asset-7",
    name: "English Grammar Slides",
    type: "presentation",
    folderId: "presentations",
    size: 3500000,
    createdAt: "2026-10-29",
    updatedAt: "2026-11-01",
    favorite: false,
    tags: ["English", "Grammar", "Slides"],
    description: "Grammar rules and examples for English learners.",
  },
  {
    id: "asset-8",
    name: "Reading Comprehension",
    type: "document",
    folderId: "worksheets",
    size: 690000,
    createdAt: "2026-10-25",
    updatedAt: "2026-10-25",
    favorite: false,
    tags: ["Reading", "English", "Worksheet"],
    description: "Reading passages and comprehension questions.",
  },
  {
    id: "asset-9",
    name: "Classroom Background",
    type: "image",
    folderId: "branding",
    size: 3100000,
    createdAt: "2026-10-22",
    updatedAt: "2026-10-22",
    favorite: false,
    tags: ["Background", "Classroom"],
    description: "Background image for online classroom presentations.",
    preview:
      "https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=900&auto=format&fit=crop&q=85",
  },
  {
    id: "asset-10",
    name: "Lesson Introduction Audio",
    type: "audio",
    folderId: "lessons",
    size: 4200000,
    createdAt: "2026-10-20",
    updatedAt: "2026-10-20",
    favorite: false,
    tags: ["Audio", "Lesson"],
    description: "Audio introduction for a classroom lesson.",
  },
];

const typeMeta: Record<
  AssetType,
  { label: string; color: string; bg: string }
> = {
  image: {
    label: "Image",
    color: "text-pink-700",
    bg: "bg-pink-50",
  },
  document: {
    label: "Document",
    color: "text-blue-700",
    bg: "bg-blue-50",
  },
  presentation: {
    label: "Presentation",
    color: "text-orange-700",
    bg: "bg-orange-50",
  },
  video: {
    label: "Video",
    color: "text-rose-700",
    bg: "bg-rose-50",
  },
  audio: {
    label: "Audio",
    color: "text-emerald-700",
    bg: "bg-emerald-50",
  },
  template: {
    label: "Template",
    color: "text-violet-700",
    bg: "bg-violet-50",
  },
};

const formatBytes = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const formatDate = (date: string) =>
  new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

const iconForType = (type: AssetType) => {
  switch (type) {
    case "image":
      return ImageIcon;
    case "document":
      return FileText;
    case "presentation":
      return Presentation;
    case "video":
      return FileVideo;
    case "audio":
      return Music2;
    case "template":
      return LayoutGrid;
  }
};

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-2 focus:ring-violet-100";

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold text-slate-600">{label}</span>
      {children}
    </label>
  );
}

function TypeBadge({ type }: { type: AssetType }) {
  const meta = typeMeta[type];

  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-1 text-[10px] font-semibold ${meta.bg} ${meta.color}`}
    >
      {meta.label}
    </span>
  );
}

function AssetIcon({ type }: { type: AssetType }) {
  const Icon = iconForType(type);
  const meta = typeMeta[type];

  return (
    <div
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${meta.bg} ${meta.color}`}
    >
      <Icon size={20} strokeWidth={1.8} />
    </div>
  );
}

export default function CreativeLibraryPage() {
  const [assets, setAssets] = useState<Asset[]>(initialAssets);
  const [folders, setFolders] = useState<LibraryFolder[]>(initialFolders);
  const [activeFolder, setActiveFolder] = useState("all");
  const [activeFilter, setActiveFilter] = useState<FilterType>("all");
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [sortBy, setSortBy] = useState<"recent" | "name" | "size">("recent");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [newFolderColor, setNewFolderColor] = useState("#8B5CF6");
  const [toast, setToast] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [uploadFolder, setUploadFolder] = useState("lessons");
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [uploadTags, setUploadTags] = useState("");
  const [editingAsset, setEditingAsset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedAsset =
    assets.find((asset) => asset.id === selectedAssetId) ?? null;

  const filteredAssets = useMemo(() => {
    const query = search.trim().toLowerCase();

    let result = assets.filter((asset) => {
      const matchesFolder =
        activeFolder === "all" || asset.folderId === activeFolder;

      const matchesFilter =
        activeFilter === "all"
          ? true
          : activeFilter === "favorites"
            ? asset.favorite
            : activeFilter === "recent"
              ? true
              : asset.type === activeFilter;

      const matchesType =
        typeFilter === "all" || asset.type === typeFilter;

      const matchesSearch =
        !query ||
        [
          asset.name,
          asset.description,
          ...asset.tags,
          typeMeta[asset.type].label,
        ].some((value) => value.toLowerCase().includes(query));

      return (
        matchesFolder &&
        matchesFilter &&
        matchesType &&
        matchesSearch
      );
    });

    if (activeFilter === "recent") {
      result = result.filter((asset) => {
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - 30);
        return new Date(`${asset.updatedAt}T00:00:00`) >= cutoff;
      });
    }

    if (sortBy === "name") {
      result.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === "size") {
      result.sort((a, b) => b.size - a.size);
    } else {
      result.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    }

    return result;
  }, [assets, activeFolder, activeFilter, search, sortBy, typeFilter]);

  const totalStorage = assets.reduce(
    (total, asset) => total + asset.size,
    0
  );

  const favoriteCount = assets.filter((asset) => asset.favorite).length;

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2500);
  };

  const toggleFavorite = (id: string) => {
    setAssets((current) =>
      current.map((asset) =>
        asset.id === id
          ? { ...asset, favorite: !asset.favorite }
          : asset
      )
    );
  };

  const toggleSelected = (id: string) => {
    setSelectedIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  };

  const selectAllVisible = () => {
    const visibleIds = filteredAssets.map((asset) => asset.id);
    const allSelected = visibleIds.every((id) =>
      selectedIds.includes(id)
    );

    setSelectedIds((current) =>
      allSelected
        ? current.filter((id) => !visibleIds.includes(id))
        : [...new Set([...current, ...visibleIds])]
    );
  };

  const deleteAssets = (ids: string[]) => {
    if (!ids.length) return;

    const confirmed = window.confirm(
      `Delete ${ids.length} selected resource${ids.length > 1 ? "s" : ""}?`
    );

    if (!confirmed) return;

    setAssets((current) =>
      current.filter((asset) => !ids.includes(asset.id))
    );
    setSelectedIds([]);
    setSelectedAssetId(null);
    showToast("Resources deleted");
  };

  const createFolder = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const name = newFolderName.trim();
    if (!name) return;

    if (
      folders.some(
        (folder) => folder.name.toLowerCase() === name.toLowerCase()
      )
    ) {
      showToast("A folder with this name already exists");
      return;
    }

    const folder: LibraryFolder = {
      id: crypto.randomUUID(),
      name,
      color: newFolderColor,
    };

    setFolders((current) => [...current, folder]);
    setActiveFolder(folder.id);
    setNewFolderName("");
    setNewFolderColor("#8B5CF6");
    setShowFolderModal(false);
    showToast("Folder created");
  };

  const uploadSelectedFiles = () => {
    if (!uploadFiles.length) {
      showToast("Choose at least one file");
      return;
    }

    const tags = uploadTags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    const newAssets: Asset[] = uploadFiles.map((file) => {
      const extension = file.name.split(".").pop()?.toLowerCase() ?? "";

      let type: AssetType = "document";

      if (file.type.startsWith("image/")) type = "image";
      else if (file.type.startsWith("video/")) type = "video";
      else if (file.type.startsWith("audio/")) type = "audio";
      else if (
        ["ppt", "pptx", "key"].includes(extension) ||
        file.type.includes("presentation")
      ) {
        type = "presentation";
      } else if (["pdf", "doc", "docx", "txt", "rtf"].includes(extension)) {
        type = "document";
      }

      const fileUrl = URL.createObjectURL(file);

      return {
        id: crypto.randomUUID(),
        name: file.name,
        type,
        folderId: uploadFolder,
        size: file.size,
        createdAt: new Date().toISOString().slice(0, 10),
        updatedAt: new Date().toISOString().slice(0, 10),
        favorite: false,
        tags,
        description: `Uploaded file: ${file.name}`,
        preview: type === "image" ? fileUrl : undefined,
        fileUrl,
        file,
      };
    });

    setAssets((current) => [...newAssets, ...current]);
    setUploadFiles([]);
    setUploadTags("");
    setShowUploadModal(false);
    setActiveFolder(uploadFolder);
    setActiveFilter("all");
    setTypeFilter("all");
    setSelectedIds([]);
    showToast(`${newAssets.length} file${newAssets.length > 1 ? "s" : ""} uploaded`);
  };

  const downloadAsset = (asset: Asset) => {
    if (!asset.fileUrl) {
      showToast("This sample resource has no downloadable file attached");
      return;
    }

    const anchor = document.createElement("a");
    anchor.href = asset.fileUrl;
    anchor.download = asset.name;
    anchor.click();
  };

  const downloadSelected = () => {
    const selected = assets.filter((asset) =>
      selectedIds.includes(asset.id)
    );

    const downloadable = selected.filter((asset) => asset.fileUrl);

    if (!downloadable.length) {
      showToast("No selected resources have downloadable files");
      return;
    }

    downloadable.forEach((asset) => downloadAsset(asset));
    showToast(`${downloadable.length} download${downloadable.length > 1 ? "s" : ""} started`);
  };

  const moveSelectedToFolder = (folderId: string) => {
    if (!selectedIds.length) return;

    setAssets((current) =>
      current.map((asset) =>
        selectedIds.includes(asset.id)
          ? { ...asset, folderId, updatedAt: new Date().toISOString().slice(0, 10) }
          : asset
      )
    );

    setSelectedIds([]);
    showToast("Resources moved");
  };

  const updateSelectedAsset = (updates: Partial<Asset>) => {
    if (!selectedAsset) return;

    setAssets((current) =>
      current.map((asset) =>
        asset.id === selectedAsset.id
          ? {
              ...asset,
              ...updates,
              updatedAt: new Date().toISOString().slice(0, 10),
            }
          : asset
      )
    );
  };

  const folderAssets = (folderId: string) =>
    assets.filter((asset) => asset.folderId === folderId);

  const activeFolderName =
    folders.find((folder) => folder.id === activeFolder)?.name ??
    "All resources";

  const resetFilters = () => {
    setActiveFilter("all");
    setTypeFilter("all");
    setSearch("");
    setSortBy("recent");
  };

  const renderAssetCard = (asset: Asset) => {
    const Icon = iconForType(asset.type);

    return (
      <article
        key={asset.id}
        className={`group overflow-hidden rounded-2xl border bg-white transition hover:-translate-y-0.5 hover:shadow-md ${
          selectedIds.includes(asset.id)
            ? "border-violet-400 ring-2 ring-violet-100"
            : "border-slate-200"
        }`}
      >
        <div className="relative">
          <button
            type="button"
            onClick={() => setSelectedAssetId(asset.id)}
            className="block w-full text-left"
          >
            <div className="flex h-40 items-center justify-center overflow-hidden bg-slate-100">
              {asset.preview && asset.type === "image" ? (
                <img
                  src={asset.preview}
                  alt={asset.name}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
              ) : (
                <div
                  className={`flex h-16 w-16 items-center justify-center rounded-2xl ${typeMeta[asset.type].bg} ${typeMeta[asset.type].color}`}
                >
                  <Icon size={30} strokeWidth={1.5} />
                </div>
              )}
            </div>
          </button>

          <div className="absolute left-3 top-3">
            <input
              type="checkbox"
              checked={selectedIds.includes(asset.id)}
              onChange={() => toggleSelected(asset.id)}
              onClick={(event) => event.stopPropagation()}
              aria-label={`Select ${asset.name}`}
              className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-violet-600"
            />
          </div>

          <button
            type="button"
            onClick={() => toggleFavorite(asset.id)}
            className="absolute right-3 top-3 rounded-full bg-white/90 p-2 text-slate-400 shadow-sm backdrop-blur transition hover:text-rose-500"
            aria-label={
              asset.favorite ? "Remove favorite" : "Add favorite"
            }
          >
            <Heart
              size={15}
              className={asset.favorite ? "fill-rose-500 text-rose-500" : ""}
            />
          </button>
        </div>

        <div className="p-3.5">
          <button
            type="button"
            onClick={() => setSelectedAssetId(asset.id)}
            className="block w-full text-left"
          >
            <p className="truncate text-sm font-semibold text-slate-800">
              {asset.name}
            </p>
          </button>

          <div className="mt-2 flex items-center justify-between gap-2">
            <TypeBadge type={asset.type} />
            <span className="text-[10px] text-slate-400">
              {formatBytes(asset.size)}
            </span>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
            <span className="text-[10px] text-slate-400">
              {formatDate(asset.updatedAt)}
            </span>
            <button
              type="button"
              onClick={() => downloadAsset(asset)}
              className="rounded-md p-1.5 text-slate-400 transition hover:bg-violet-50 hover:text-violet-600"
              aria-label={`Download ${asset.name}`}
            >
              <ArrowDownToLine size={15} />
            </button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="min-h-screen bg-[#f7f8fc] text-slate-900">
      <div className="mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
        {/* Header */}
        <div className="mb-7 flex flex-col justify-between gap-5 xl:flex-row xl:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-violet-600">
              <Sparkles size={15} />
              PASLEARN / DESIGN STUDIO
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Creative Library
            </h1>

            <p className="mt-1.5 text-sm text-slate-500">
              Store, organize, and reuse your teaching resources in one place.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              onClick={() => setShowFolderModal(true)}
              className="h-10 gap-2 border-slate-200 bg-white text-slate-700"
            >
              <FolderPlus size={15} />
              New folder
            </Button>

            <Button
              onClick={() => setShowUploadModal(true)}
              className="h-10 gap-2 bg-violet-600 px-4 text-white hover:bg-violet-700"
            >
              <Upload size={15} />
              Upload resources
            </Button>
          </div>
        </div>

        {/* Summary */}
        <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">
                Total resources
              </span>
              <div className="rounded-lg bg-violet-50 p-2 text-violet-600">
                <Archive size={17} />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold">{assets.length}</p>
            <p className="mt-1 text-[10px] text-slate-400">
              Across your library
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">
                Folders
              </span>
              <div className="rounded-lg bg-sky-50 p-2 text-sky-600">
                <Folder size={17} />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold">{folders.length - 1}</p>
            <p className="mt-1 text-[10px] text-slate-400">
              Custom collections
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">
                Favorites
              </span>
              <div className="rounded-lg bg-rose-50 p-2 text-rose-600">
                <Heart size={17} />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold">{favoriteCount}</p>
            <p className="mt-1 text-[10px] text-slate-400">
              Your saved resources
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">
                Library storage
              </span>
              <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
                <File size={17} />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold">
              {formatBytes(totalStorage)}
            </p>
            <p className="mt-1 text-[10px] text-slate-400">
              Current demo library total
            </p>
          </div>
        </div>

        {/* Main library layout */}
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[245px_minmax(0,1fr)]">
          {/* Sidebar */}
          <aside className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
            <div className="px-2 pb-3 pt-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Library
              </p>
            </div>

            <div className="space-y-1">
              <button
                type="button"
                onClick={() => {
                  setActiveFolder("all");
                  setActiveFilter("all");
                }}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-xs font-semibold transition ${
                  activeFolder === "all" && activeFilter === "all"
                    ? "bg-violet-50 text-violet-700"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <FolderOpen size={16} />
                  All resources
                </span>
                <span className="text-[10px] text-slate-400">
                  {assets.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveFolder("all");
                  setActiveFilter("favorites");
                }}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-xs font-semibold transition ${
                  activeFilter === "favorites"
                    ? "bg-violet-50 text-violet-700"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Heart size={16} />
                  Favorites
                </span>
                <span className="text-[10px] text-slate-400">
                  {favoriteCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveFolder("all");
                  setActiveFilter("recent");
                }}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-xs font-semibold transition ${
                  activeFilter === "recent"
                    ? "bg-violet-50 text-violet-700"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Clock3 size={16} />
                  Recently updated
                </span>
              </button>
            </div>

            <div className="mb-2 mt-6 flex items-center justify-between px-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Folders
              </p>
              <button
                type="button"
                onClick={() => setShowFolderModal(true)}
                className="rounded-md p-1 text-slate-400 transition hover:bg-violet-50 hover:text-violet-600"
                aria-label="Create folder"
              >
                <Plus size={14} />
              </button>
            </div>

            <div className="space-y-1">
              {folders
                .filter((folder) => folder.id !== "all")
                .map((folder) => (
                  <button
                    key={folder.id}
                    type="button"
                    onClick={() => {
                      setActiveFolder(folder.id);
                      setActiveFilter("all");
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-xs transition ${
                      activeFolder === folder.id && activeFilter === "all"
                        ? "bg-violet-50 font-semibold text-violet-700"
                        : "text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: folder.color }}
                      />
                      <span className="truncate">{folder.name}</span>
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {folderAssets(folder.id).length}
                    </span>
                  </button>
                ))}
            </div>

            <div className="mt-6 rounded-xl bg-slate-50 p-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold text-slate-500">
                  STORAGE USED
                </span>
                <span className="text-[10px] font-bold text-slate-700">
                  {formatBytes(totalStorage)}
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-violet-500"
                  style={{
                    width: `${Math.min(100, (totalStorage / (1024 * 1024 * 1024)) * 100)}%`,
                  }}
                />
              </div>
              <p className="mt-2 text-[10px] text-slate-400">
                Demo storage estimate. Connect backend storage for real quotas.
              </p>
            </div>
          </aside>

          {/* Asset content */}
          <section className="min-w-0 rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-4 sm:p-5">
              <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900">
                      {activeFilter === "favorites"
                        ? "Favorite resources"
                        : activeFilter === "recent"
                          ? "Recently updated"
                          : activeFolderName}
                    </h2>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                      {filteredAssets.length}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    Browse and manage your teaching resources.
                  </p>
                </div>

                <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1">
                  <button
                    type="button"
                    onClick={() => setView("grid")}
                    className={`rounded-md p-2 transition ${
                      view === "grid"
                        ? "bg-violet-50 text-violet-700"
                        : "text-slate-400 hover:bg-slate-50"
                    }`}
                    aria-label="Grid view"
                  >
                    <Grid2X2 size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setView("list")}
                    className={`rounded-md p-2 transition ${
                      view === "list"
                        ? "bg-violet-50 text-violet-700"
                        : "text-slate-400 hover:bg-slate-50"
                    }`}
                    aria-label="List view"
                  >
                    <List size={15} />
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
                <div className="relative min-w-0 flex-1">
                  <Search
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search resources, tags, or descriptions..."
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-xs outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowFilters((value) => !value)}
                    className={`flex h-10 items-center gap-2 rounded-lg border px-3 text-xs font-semibold transition ${
                      showFilters
                        ? "border-violet-200 bg-violet-50 text-violet-700"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <SlidersHorizontal size={14} />
                    Filter
                    <ChevronDown size={13} />
                  </button>

                  <select
                    value={sortBy}
                    onChange={(event) =>
                      setSortBy(
                        event.target.value as "recent" | "name" | "size"
                      )
                    }
                    className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 outline-none focus:border-violet-400"
                    aria-label="Sort resources"
                  >
                    <option value="recent">Recently updated</option>
                    <option value="name">Name A–Z</option>
                    <option value="size">Largest first</option>
                  </select>
                </div>
              </div>

              {showFilters && (
                <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-slate-100 pt-4">
                  <div className="min-w-[180px] flex-1">
                    <Field label="Resource type">
                      <select
                        value={typeFilter}
                        onChange={(event) => setTypeFilter(event.target.value)}
                        className={inputClass}
                      >
                        <option value="all">All types</option>
                        {Object.entries(typeMeta).map(([type, meta]) => (
                          <option key={type} value={type}>
                            {meta.label}
                          </option>
                        ))}
                      </select>
                    </Field>
                  </div>

                  <button
                    type="button"
                    onClick={resetFilters}
                    className="h-10 px-3 text-xs font-semibold text-violet-600 hover:text-violet-800"
                  >
                    Reset filters
                  </button>
                </div>
              )}
            </div>

            {/* Bulk action bar */}
            {selectedIds.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-violet-100 bg-violet-50/70 px-4 py-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-violet-800">
                  <Check size={15} />
                  {selectedIds.length} selected
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="ml-1 text-[10px] font-medium text-violet-600 underline"
                  >
                    Clear
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    defaultValue=""
                    onChange={(event) => {
                      if (event.target.value) {
                        moveSelectedToFolder(event.target.value);
                        event.target.value = "";
                      }
                    }}
                    className="h-8 rounded-lg border border-violet-200 bg-white px-2 text-[11px] font-semibold text-violet-700 outline-none"
                    aria-label="Move selected resources"
                  >
                    <option value="" disabled>
                      Move to folder...
                    </option>
                    {folders
                      .filter((folder) => folder.id !== "all")
                      .map((folder) => (
                        <option key={folder.id} value={folder.id}>
                          {folder.name}
                        </option>
                      ))}
                  </select>

                  <button
                    type="button"
                    onClick={downloadSelected}
                    className="flex h-8 items-center gap-1.5 rounded-lg border border-violet-200 bg-white px-2.5 text-[11px] font-semibold text-violet-700 hover:bg-violet-50"
                  >
                    <ArrowDownToLine size={13} />
                    Download
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteAssets(selectedIds)}
                    className="flex h-8 items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-2.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 size={13} />
                    Delete
                  </button>
                </div>
              </div>
            )}

            <div className="border-b border-slate-100 px-4 py-2.5 sm:px-5">
              <label className="flex cursor-pointer items-center gap-2 text-[11px] font-medium text-slate-500">
                <input
                  type="checkbox"
                  checked={
                    filteredAssets.length > 0 &&
                    filteredAssets.every((asset) =>
                      selectedIds.includes(asset.id)
                    )
                  }
                  onChange={selectAllVisible}
                  className="h-3.5 w-3.5 accent-violet-600"
                />
                Select all visible resources
              </label>
            </div>

            <div className="p-4 sm:p-5">
              {filteredAssets.length === 0 ? (
                <div className="flex min-h-[300px] flex-col items-center justify-center text-center">
                  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                    <Archive size={24} />
                  </div>
                  <h3 className="text-sm font-bold text-slate-700">
                    No resources found
                  </h3>
                  <p className="mt-1 max-w-xs text-xs leading-5 text-slate-400">
                    Try another search or upload a resource to this collection.
                  </p>
                  <Button
                    onClick={() => setShowUploadModal(true)}
                    className="mt-4 h-9 gap-2 bg-violet-600 text-xs hover:bg-violet-700"
                  >
                    <Upload size={14} />
                    Upload resource
                  </Button>
                </div>
              ) : view === "grid" ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                  {filteredAssets.map(renderAssetCard)}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-left">
                    <thead>
                      <tr className="border-b border-slate-100">
                        {[
                          "Resource",
                          "Type",
                          "Folder",
                          "Size",
                          "Updated",
                          "",
                        ].map((heading) => (
                          <th
                            key={heading}
                            className="px-3 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-400"
                          >
                            {heading}
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      {filteredAssets.map((asset) => {
                        const folder = folders.find(
                          (item) => item.id === asset.folderId
                        );

                        return (
                          <tr
                            key={asset.id}
                            className={`border-b border-slate-100 transition hover:bg-slate-50 ${
                              selectedIds.includes(asset.id)
                                ? "bg-violet-50/50"
                                : ""
                            }`}
                          >
                            <td className="px-3 py-3">
                              <div className="flex items-center gap-3">
                                <input
                                  type="checkbox"
                                  checked={selectedIds.includes(asset.id)}
                                  onChange={() => toggleSelected(asset.id)}
                                  className="h-3.5 w-3.5 accent-violet-600"
                                  aria-label={`Select ${asset.name}`}
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSelectedAssetId(asset.id)
                                  }
                                  className="flex min-w-0 items-center gap-2.5 text-left"
                                >
                                  <AssetIcon type={asset.type} />
                                  <span className="min-w-0">
                                    <span className="block truncate text-xs font-semibold text-slate-800">
                                      {asset.name}
                                    </span>
                                    <span className="mt-1 block truncate text-[10px] text-slate-400">
                                      {asset.description}
                                    </span>
                                  </span>
                                </button>
                              </div>
                            </td>

                            <td className="px-3 py-3">
                              <TypeBadge type={asset.type} />
                            </td>

                            <td className="px-3 py-3 text-xs text-slate-500">
                              {folder?.name ?? "Unsorted"}
                            </td>

                            <td className="px-3 py-3 text-xs text-slate-500">
                              {formatBytes(asset.size)}
                            </td>

                            <td className="px-3 py-3 text-xs text-slate-500">
                              {formatDate(asset.updatedAt)}
                            </td>

                            <td className="px-3 py-3">
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    toggleFavorite(asset.id)
                                  }
                                  className="rounded-md p-1.5 text-slate-400 hover:text-rose-500"
                                  aria-label="Toggle favorite"
                                >
                                  <Heart
                                    size={14}
                                    className={
                                      asset.favorite
                                        ? "fill-rose-500 text-rose-500"
                                        : ""
                                    }
                                  />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => downloadAsset(asset)}
                                  className="rounded-md p-1.5 text-slate-400 hover:bg-violet-50 hover:text-violet-600"
                                  aria-label="Download resource"
                                >
                                  <ArrowDownToLine size={14} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 text-[10px] text-slate-400 sm:px-5">
              <span>
                Showing {filteredAssets.length} of {assets.length} resources
              </span>
              <span>Demo library · Local page state</span>
            </div>
          </section>
        </div>
      </div>

      {/* Upload modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-[520px] overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Upload resources
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Add files to your creative library.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
                aria-label="Close upload modal"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center transition hover:border-violet-300 hover:bg-violet-50/40"
              >
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-violet-100 text-violet-600">
                  <Upload size={21} />
                </div>
                <p className="text-sm font-semibold text-slate-800">
                  Choose files to upload
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  Images, documents, presentations, audio, and video
                </p>
                <span className="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-600">
                  Browse files
                </span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={(event) =>
                  setUploadFiles(Array.from(event.target.files ?? []))
                }
              />

              {uploadFiles.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-700">
                    Selected files ({uploadFiles.length})
                  </p>
                  <div className="max-h-32 space-y-2 overflow-y-auto">
                    {uploadFiles.map((file, index) => (
                      <div
                        key={`${file.name}-${index}`}
                        className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2"
                      >
                        <span className="truncate text-xs text-slate-700">
                          {file.name}
                        </span>
                        <span className="shrink-0 text-[10px] text-slate-400">
                          {formatBytes(file.size)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <Field label="Save in folder">
                <select
                  value={uploadFolder}
                  onChange={(event) => setUploadFolder(event.target.value)}
                  className={inputClass}
                >
                  {folders
                    .filter((folder) => folder.id !== "all")
                    .map((folder) => (
                      <option key={folder.id} value={folder.id}>
                        {folder.name}
                      </option>
                    ))}
                </select>
              </Field>

              <Field label="Tags (comma separated)">
                <input
                  value={uploadTags}
                  onChange={(event) => setUploadTags(event.target.value)}
                  className={inputClass}
                  placeholder="e.g. Mathematics, Lesson, Grade 5"
                />
              </Field>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowUploadModal(false);
                    setUploadFiles([]);
                  }}
                  className="border-slate-200"
                >
                  Cancel
                </Button>
                <Button
                  onClick={uploadSelectedFiles}
                  disabled={uploadFiles.length === 0}
                  className="gap-2 bg-violet-600 hover:bg-violet-700"
                >
                  <Upload size={14} />
                  Upload {uploadFiles.length || ""}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create folder modal */}
      {showFolderModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm">
          <form
            onSubmit={createFolder}
            className="w-full max-w-[420px] rounded-2xl bg-white p-5 shadow-2xl"
          >
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Create folder
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Organize resources into a collection.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowFolderModal(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
                aria-label="Close folder modal"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4">
              <Field label="Folder name">
                <input
                  autoFocus
                  required
                  value={newFolderName}
                  onChange={(event) => setNewFolderName(event.target.value)}
                  className={inputClass}
                  placeholder="e.g. Grade 5 Materials"
                />
              </Field>

              <Field label="Folder color">
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    "#8B5CF6",
                    "#0EA5E9",
                    "#F59E0B",
                    "#EC4899",
                    "#10B981",
                    "#64748B",
                  ].map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setNewFolderColor(color)}
                      className={`flex h-8 w-8 items-center justify-center rounded-full ${
                        newFolderColor === color
                          ? "ring-2 ring-slate-400 ring-offset-2"
                          : ""
                      }`}
                      style={{ backgroundColor: color }}
                      aria-label={`Choose folder color ${color}`}
                    >
                      {newFolderColor === color && (
                        <Check size={14} className="text-white" />
                      )}
                    </button>
                  ))}
                </div>
              </Field>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowFolderModal(false)}
                  className="border-slate-200"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="gap-2 bg-violet-600 hover:bg-violet-700"
                >
                  <FolderPlus size={14} />
                  Create folder
                </Button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Asset details drawer */}
      {selectedAsset && (
        <div className="fixed inset-0 z-[60] flex justify-end">
          <button
            type="button"
            aria-label="Close asset details"
            onClick={() => {
              setSelectedAssetId(null);
              setEditingAsset(false);
            }}
            className="absolute inset-0 bg-slate-950/30 backdrop-blur-[2px]"
          />

          <aside className="relative z-10 flex h-full w-full max-w-[480px] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Resource details
                </p>
                <p className="mt-0.5 text-sm font-semibold text-slate-800">
                  {selectedAsset.name}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedAssetId(null);
                  setEditingAsset(false);
                }}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
                aria-label="Close details"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              <div className="flex h-52 items-center justify-center overflow-hidden rounded-xl bg-slate-100">
                {selectedAsset.preview &&
                selectedAsset.type === "image" ? (
                  <img
                    src={selectedAsset.preview}
                    alt={selectedAsset.name}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <div
                    className={`flex h-20 w-20 items-center justify-center rounded-2xl ${typeMeta[selectedAsset.type].bg} ${typeMeta[selectedAsset.type].color}`}
                  >
                    {(() => {
                      const Icon = iconForType(selectedAsset.type);
                      return <Icon size={36} />;
                    })()}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between">
                <TypeBadge type={selectedAsset.type} />
                <span className="text-xs text-slate-400">
                  {formatBytes(selectedAsset.size)}
                </span>
              </div>

              <div className="space-y-3">
                <Field label="Resource name">
                  <input
                    className={inputClass}
                    readOnly={!editingAsset}
                    value={selectedAsset.name}
                    onChange={(event) =>
                      updateSelectedAsset({ name: event.target.value })
                    }
                  />
                </Field>

                <Field label="Description">
                  <textarea
                    rows={3}
                    readOnly={!editingAsset}
                    className={`${inputClass} resize-none`}
                    value={selectedAsset.description}
                    onChange={(event) =>
                      updateSelectedAsset({
                        description: event.target.value,
                      })
                    }
                  />
                </Field>

                <Field label="Folder">
                  <select
                    className={inputClass}
                    disabled={!editingAsset}
                    value={selectedAsset.folderId}
                    onChange={(event) =>
                      updateSelectedAsset({
                        folderId: event.target.value,
                      })
                    }
                  >
                    {folders
                      .filter((folder) => folder.id !== "all")
                      .map((folder) => (
                        <option key={folder.id} value={folder.id}>
                          {folder.name}
                        </option>
                      ))}
                  </select>
                </Field>

                <Field label="Tags">
                  <input
                    className={inputClass}
                    readOnly={!editingAsset}
                    value={selectedAsset.tags.join(", ")}
                    onChange={(event) =>
                      updateSelectedAsset({
                        tags: event.target.value
                          .split(",")
                          .map((tag) => tag.trim())
                          .filter(Boolean),
                      })
                    }
                  />
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 p-3">
                <div>
                  <p className="text-[10px] text-slate-400">Created</p>
                  <p className="mt-1 text-xs font-semibold text-slate-700">
                    {formatDate(selectedAsset.createdAt)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-400">Last updated</p>
                  <p className="mt-1 text-xs font-semibold text-slate-700">
                    {formatDate(selectedAsset.updatedAt)}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-2 border-t border-slate-100 p-5">
              {editingAsset ? (
                <Button
                  onClick={() => {
                    setEditingAsset(false);
                    showToast("Resource details updated");
                  }}
                  className="w-full gap-2 bg-violet-600 hover:bg-violet-700"
                >
                  <Check size={15} />
                  Done editing
                </Button>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => setEditingAsset(true)}
                  className="w-full border-slate-200"
                >
                  Edit resource details
                </Button>
              )}

              <Button
                onClick={() => downloadAsset(selectedAsset)}
                className="w-full gap-2 bg-violet-600 hover:bg-violet-700"
              >
                <ArrowDownToLine size={15} />
                Download resource
              </Button>

              <button
                type="button"
                onClick={() => toggleFavorite(selectedAsset.id)}
                className="flex w-full items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                <Heart
                  size={14}
                  className={
                    selectedAsset.favorite
                      ? "fill-rose-500 text-rose-500"
                      : ""
                  }
                />
                {selectedAsset.favorite
                  ? "Remove from favorites"
                  : "Add to favorites"}
              </button>

              <button
                type="button"
                onClick={() => deleteAssets([selectedAsset.id])}
                className="flex w-full items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
              >
                <Trash2 size={14} />
                Delete resource
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-[80] flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-xs font-medium text-white shadow-xl">
          <Check size={15} className="text-emerald-400" />
          {toast}
        </div>
      )}
    </div>
  );
}
