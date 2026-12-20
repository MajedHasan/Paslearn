
"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Activity,
  ArrowDown,
  ArrowUp,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Filter,
  GraduationCap,
  LayoutGrid,
  List,
  Mail,
  MoreHorizontal,
  Phone,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Target,
  Trash2,
  User,
  Users,
  X,
} from "lucide-react";

type LeadStatus =
  | "New"
  | "Contacted"
  | "Qualified"
  | "Proposal"
  | "Won"
  | "Lost";

type LeadSource =
  | "Website"
  | "Facebook"
  | "Instagram"
  | "Referral"
  | "Webinar"
  | "Other";

type ActivityItem = {
  id: string;
  type: "note" | "email" | "call" | "status";
  title: string;
  description: string;
  date: string;
};

type Lead = {
  id: string;
  name: string;
  email: string;
  phone: string;
  course: string;
  source: LeadSource;
  status: LeadStatus;
  value: number;
  owner: string;
  createdAt: string;
  followUp: string;
  notes: string;
  activities: ActivityItem[];
};

const statuses: LeadStatus[] = [
  "New",
  "Contacted",
  "Qualified",
  "Proposal",
  "Won",
  "Lost",
];

const statusStyles: Record<LeadStatus, string> = {
  New: "bg-sky-50 text-sky-700 border-sky-100",
  Contacted: "bg-violet-50 text-violet-700 border-violet-100",
  Qualified: "bg-amber-50 text-amber-700 border-amber-100",
  Proposal: "bg-orange-50 text-orange-700 border-orange-100",
  Won: "bg-emerald-50 text-emerald-700 border-emerald-100",
  Lost: "bg-rose-50 text-rose-700 border-rose-100",
};

const sourceStyles: Record<LeadSource, string> = {
  Website: "bg-blue-50 text-blue-700",
  Facebook: "bg-indigo-50 text-indigo-700",
  Instagram: "bg-pink-50 text-pink-700",
  Referral: "bg-emerald-50 text-emerald-700",
  Webinar: "bg-amber-50 text-amber-700",
  Other: "bg-slate-100 text-slate-600",
};

const initialLeads: Lead[] = [
  {
    id: "LD-1048",
    name: "Olivia Martin",
    email: "olivia.martin@example.com",
    phone: "+1 415 555 0134",
    course: "IELTS Preparation",
    source: "Website",
    status: "New",
    value: 249,
    owner: "Sarah",
    createdAt: "2026-11-17",
    followUp: "2026-11-19",
    notes: "Interested in the next IELTS batch. Prefers evening classes.",
    activities: [
      {
        id: "a1",
        type: "note",
        title: "Lead created",
        description: "Submitted the website inquiry form.",
        date: "Nov 17, 2026",
      },
    ],
  },
  {
    id: "LD-1047",
    name: "Noah Williams",
    email: "noah.w@example.com",
    phone: "+1 212 555 0187",
    course: "Spoken English",
    source: "Facebook",
    status: "Contacted",
    value: 179,
    owner: "James",
    createdAt: "2026-11-16",
    followUp: "2026-11-18",
    notes: "Asked for course details and class schedule.",
    activities: [
      {
        id: "a2",
        type: "email",
        title: "Course details sent",
        description: "Sent the course brochure and schedule.",
        date: "Nov 17, 2026",
      },
      {
        id: "a3",
        type: "note",
        title: "Lead created",
        description: "Facebook lead form submission.",
        date: "Nov 16, 2026",
      },
    ],
  },
  {
    id: "LD-1046",
    name: "Emma Johnson",
    email: "emma.j@example.com",
    phone: "+1 646 555 0112",
    course: "Business English",
    source: "Referral",
    status: "Qualified",
    value: 399,
    owner: "Sarah",
    createdAt: "2026-11-15",
    followUp: "2026-11-20",
    notes: "Needs English training for professional presentations.",
    activities: [
      {
        id: "a4",
        type: "call",
        title: "Discovery call completed",
        description: "Discussed goals, availability, and course requirements.",
        date: "Nov 17, 2026",
      },
    ],
  },
  {
    id: "LD-1045",
    name: "Liam Brown",
    email: "liam.brown@example.com",
    phone: "+1 312 555 0168",
    course: "IELTS Preparation",
    source: "Instagram",
    status: "Proposal",
    value: 299,
    owner: "James",
    createdAt: "2026-11-14",
    followUp: "2026-11-18",
    notes: "Proposal sent. Waiting for confirmation.",
    activities: [
      {
        id: "a5",
        type: "email",
        title: "Enrollment proposal sent",
        description: "Shared pricing and enrollment details.",
        date: "Nov 17, 2026",
      },
    ],
  },
  {
    id: "LD-1044",
    name: "Sophia Davis",
    email: "sophia.d@example.com",
    phone: "+1 202 555 0191",
    course: "Spoken English",
    source: "Webinar",
    status: "Won",
    value: 179,
    owner: "Sarah",
    createdAt: "2026-11-12",
    followUp: "",
    notes: "Successfully enrolled in the November batch.",
    activities: [
      {
        id: "a6",
        type: "status",
        title: "Enrollment confirmed",
        description: "Lead converted to a student.",
        date: "Nov 17, 2026",
      },
    ],
  },
  {
    id: "LD-1043",
    name: "Ethan Wilson",
    email: "ethan.w@example.com",
    phone: "+1 305 555 0142",
    course: "Academic Writing",
    source: "Website",
    status: "New",
    value: 219,
    owner: "James",
    createdAt: "2026-11-12",
    followUp: "2026-11-19",
    notes: "",
    activities: [],
  },
  {
    id: "LD-1042",
    name: "Ava Thompson",
    email: "ava.t@example.com",
    phone: "+1 617 555 0155",
    course: "Business English",
    source: "Referral",
    status: "Lost",
    value: 399,
    owner: "Sarah",
    createdAt: "2026-11-10",
    followUp: "",
    notes: "Schedule did not match her availability.",
    activities: [],
  },
  {
    id: "LD-1041",
    name: "Lucas Anderson",
    email: "lucas.a@example.com",
    phone: "+1 718 555 0126",
    course: "IELTS Preparation",
    source: "Facebook",
    status: "Contacted",
    value: 249,
    owner: "James",
    createdAt: "2026-11-09",
    followUp: "2026-11-18",
    notes: "Requested a callback after 5 PM.",
    activities: [],
  },
];

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);

const formatDate = (date: string) => {
  if (!date) return "Not scheduled";
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function Avatar({
  name,
  size = "md",
}: {
  name: string;
  size?: "sm" | "md" | "lg";
}) {
  const sizes = {
    sm: "h-7 w-7 text-[10px]",
    md: "h-9 w-9 text-xs",
    lg: "h-12 w-12 text-sm",
  };

  return (
    <div
      className={`${sizes[size]} flex shrink-0 items-center justify-center rounded-full bg-violet-100 font-semibold text-violet-700`}
    >
      {initials(name)}
    </div>
  );
}

function StatusBadge({ status }: { status: LeadStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold ${statusStyles[status]}`}
    >
      {status}
    </span>
  );
}

function SourceBadge({ source }: { source: LeadSource }) {
  return (
    <span
      className={`inline-flex rounded-md px-2 py-1 text-[10px] font-semibold ${sourceStyles[source]}`}
    >
      {source}
    </span>
  );
}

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

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-2 focus:ring-violet-100";

export default function CRMPage() {
  const [leads, setLeads] = useState<Lead[]>(initialLeads);
  const [activeView, setActiveView] = useState<"board" | "list">("board");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sourceFilter, setSourceFilter] = useState("All");
  const [ownerFilter, setOwnerFilter] = useState("All");
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [draggedLeadId, setDraggedLeadId] = useState<string | null>(null);
  const [activityText, setActivityText] = useState("");
  const [toast, setToast] = useState("");

  const [newLead, setNewLead] = useState({
    name: "",
    email: "",
    phone: "",
    course: "",
    source: "Website" as LeadSource,
    owner: "Sarah",
    value: "249",
    followUp: "",
  });

  const selectedLead =
    leads.find((lead) => lead.id === selectedLeadId) ?? null;

  const filteredLeads = useMemo(() => {
    const query = search.toLowerCase().trim();

    return leads.filter((lead) => {
      const matchesSearch =
        !query ||
        [
          lead.name,
          lead.email,
          lead.phone,
          lead.course,
          lead.id,
        ].some((value) => value.toLowerCase().includes(query));

      const matchesStatus =
        statusFilter === "All" || lead.status === statusFilter;

      const matchesSource =
        sourceFilter === "All" || lead.source === sourceFilter;

      const matchesOwner =
        ownerFilter === "All" || lead.owner === ownerFilter;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesSource &&
        matchesOwner
      );
    });
  }, [leads, search, statusFilter, sourceFilter, ownerFilter]);

  const activeLeads = leads.filter(
    (lead) => !["Won", "Lost"].includes(lead.status)
  );

  const wonLeads = leads.filter((lead) => lead.status === "Won");

  const pipelineValue = activeLeads.reduce(
    (total, lead) => total + lead.value,
    0
  );

  const wonValue = wonLeads.reduce(
    (total, lead) => total + lead.value,
    0
  );

  const overdueCount = leads.filter((lead) => {
    if (!lead.followUp || ["Won", "Lost"].includes(lead.status)) {
      return false;
    }
    return lead.followUp < new Date().toISOString().slice(0, 10);
  }).length;

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2600);
  };

  const updateLead = (id: string, updates: Partial<Lead>) => {
    setLeads((current) =>
      current.map((lead) =>
        lead.id === id ? { ...lead, ...updates } : lead
      )
    );
  };

  const changeStatus = (id: string, status: LeadStatus) => {
    const lead = leads.find((item) => item.id === id);
    if (!lead || lead.status === status) return;

    updateLead(id, {
      status,
      activities: [
        {
          id: crypto.randomUUID(),
          type: "status",
          title: `Moved to ${status}`,
          description: `Lead status changed from ${lead.status} to ${status}.`,
          date: new Date().toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          }),
        },
        ...lead.activities,
      ],
    });

    showToast(`${lead.name} moved to ${status}`);
  };

  const addLead = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!newLead.name.trim() || !newLead.email.trim()) return;

    const lead: Lead = {
      id: `LD-${Math.floor(1000 + Math.random() * 9000)}`,
      name: newLead.name.trim(),
      email: newLead.email.trim(),
      phone: newLead.phone.trim(),
      course: newLead.course.trim() || "Not specified",
      source: newLead.source,
      status: "New",
      value: Math.max(0, Number(newLead.value) || 0),
      owner: newLead.owner,
      createdAt: new Date().toISOString().slice(0, 10),
      followUp: newLead.followUp,
      notes: "",
      activities: [
        {
          id: crypto.randomUUID(),
          type: "note",
          title: "Lead created",
          description: "Lead manually added to the CRM.",
          date: new Date().toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          }),
        },
      ],
    };

    setLeads((current) => [lead, ...current]);
    setShowAddModal(false);
    setNewLead({
      name: "",
      email: "",
      phone: "",
      course: "",
      source: "Website",
      owner: "Sarah",
      value: "249",
      followUp: "",
    });
    setSelectedLeadId(lead.id);
    showToast("Lead added successfully");
  };

  const addActivity = () => {
    if (!selectedLead || !activityText.trim()) return;

    const activity: ActivityItem = {
      id: crypto.randomUUID(),
      type: "note",
      title: "Note added",
      description: activityText.trim(),
      date: new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
    };

    updateLead(selectedLead.id, {
      activities: [activity, ...selectedLead.activities],
    });

    setActivityText("");
    showToast("Note added");
  };

  const deleteLead = (id: string) => {
    const lead = leads.find((item) => item.id === id);
    if (!lead) return;

    if (!window.confirm(`Delete ${lead.name} from your CRM?`)) return;

    setLeads((current) => current.filter((item) => item.id !== id));
    setSelectedLeadId(null);
    showToast("Lead deleted");
  };

  const exportCSV = () => {
    const headers = [
      "Lead ID",
      "Name",
      "Email",
      "Phone",
      "Course",
      "Source",
      "Status",
      "Value",
      "Owner",
      "Created",
      "Follow Up",
    ];

    const rows = filteredLeads.map((lead) => [
      lead.id,
      lead.name,
      lead.email,
      lead.phone,
      lead.course,
      lead.source,
      lead.status,
      lead.value,
      lead.owner,
      lead.createdAt,
      lead.followUp,
    ]);

    const escapeCSV = (value: string | number) =>
      `"${String(value).replace(/"/g, '""')}"`;

    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCSV).join(","))
      .join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "paslearn-leads.csv";
    anchor.click();
    URL.revokeObjectURL(url);

    showToast("CSV exported");
  };

  const resetFilters = () => {
    setStatusFilter("All");
    setSourceFilter("All");
    setOwnerFilter("All");
    setSearch("");
  };

  const renderLeadCard = (lead: Lead) => (
    <div
      key={lead.id}
      draggable
      onDragStart={() => setDraggedLeadId(lead.id)}
      onDragEnd={() => setDraggedLeadId(null)}
      onClick={() => setSelectedLeadId(lead.id)}
      className={`group cursor-pointer rounded-xl border border-slate-200 bg-white p-3.5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-violet-200 hover:shadow-md ${
        draggedLeadId === lead.id ? "opacity-40" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <Avatar name={lead.name} size="sm" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-800">
              {lead.name}
            </p>
            <p className="truncate text-[11px] text-slate-400">
              {lead.id}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            setSelectedLeadId(lead.id);
          }}
          className="rounded-md p-1 text-slate-400 opacity-0 transition hover:bg-slate-100 hover:text-slate-700 group-hover:opacity-100"
          aria-label={`Open ${lead.name}`}
        >
          <MoreHorizontal size={17} />
        </button>
      </div>

      <div className="mt-3 space-y-1.5">
        <p className="truncate text-xs text-slate-600">{lead.email}</p>
        <p className="truncate text-xs text-slate-500">{lead.course}</p>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <SourceBadge source={lead.source} />
        <span className="text-sm font-bold text-slate-800">
          {formatCurrency(lead.value)}
        </span>
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
        <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
          <Avatar name={lead.owner} size="sm" />
          <span>{lead.owner}</span>
        </div>

        {lead.followUp ? (
          <span className="flex items-center gap-1 text-[10px] text-slate-500">
            <Calendar size={11} />
            {formatDate(lead.followUp)}
          </span>
        ) : (
          <span className="text-[10px] text-slate-400">
            No follow-up
          </span>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f7f8fc] text-slate-900">
      <div className="mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
        {/* Header */}
        <div className="mb-7 flex flex-col justify-between gap-5 xl:flex-row xl:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-violet-600">
              <GraduationCap size={15} />
              PASLEARN / MARKETING
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              CRM & Lead Manager
            </h1>

            <p className="mt-1.5 text-sm text-slate-500">
              Manage inquiries, track enrollment opportunities, and stay on top of follow-ups.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              onClick={exportCSV}
              className="h-10 gap-2 border-slate-200 bg-white text-slate-700"
            >
              <Download size={15} />
              Export CSV
            </Button>

            <Button
              onClick={() => setShowAddModal(true)}
              className="h-10 gap-2 bg-violet-600 px-4 text-white hover:bg-violet-700"
            >
              <Plus size={16} />
              Add lead
            </Button>
          </div>
        </div>

        {/* KPI cards */}
        <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">
                Total leads
              </span>
              <div className="rounded-lg bg-violet-50 p-2 text-violet-600">
                <Users size={17} />
              </div>
            </div>
            <div className="mt-3 flex items-end justify-between">
              <p className="text-2xl font-bold">{leads.length}</p>
              <span className="text-[11px] text-slate-400">
                All pipeline stages
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">
                Active pipeline
              </span>
              <div className="rounded-lg bg-sky-50 p-2 text-sky-600">
                <Target size={17} />
              </div>
            </div>
            <div className="mt-3 flex items-end justify-between">
              <p className="text-2xl font-bold">
                {formatCurrency(pipelineValue)}
              </p>
              <span className="text-[11px] text-slate-400">
                {activeLeads.length} active leads
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">
                Enrolled students
              </span>
              <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
                <Check size={17} />
              </div>
            </div>
            <div className="mt-3 flex items-end justify-between">
              <p className="text-2xl font-bold">{wonLeads.length}</p>
              <span className="text-[11px] text-slate-400">
                {formatCurrency(wonValue)} value
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">
                Overdue follow-ups
              </span>
              <div className="rounded-lg bg-rose-50 p-2 text-rose-600">
                <Clock size={17} />
              </div>
            </div>
            <div className="mt-3 flex items-end justify-between">
              <p className="text-2xl font-bold">{overdueCount}</p>
              <span className="text-[11px] text-slate-400">
                Need attention
              </span>
            </div>
          </div>
        </div>

        {/* Pipeline toolbar */}
        <div className="mb-4 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-lg bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setActiveView("board")}
                  className={`flex items-center gap-2 rounded-md px-3 py-2 text-xs font-semibold transition ${
                    activeView === "board"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <LayoutGrid size={14} />
                  Board
                </button>

                <button
                  type="button"
                  onClick={() => setActiveView("list")}
                  className={`flex items-center gap-2 rounded-md px-3 py-2 text-xs font-semibold transition ${
                    activeView === "list"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <List size={14} />
                  List
                </button>
              </div>

              <div className="relative min-w-[220px] flex-1 sm:flex-none">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search leads..."
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-xs outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-2 focus:ring-violet-100 sm:w-64"
                />
              </div>

              <button
                type="button"
                onClick={() => setShowFilters((value) => !value)}
                className={`flex h-10 items-center gap-2 rounded-lg border px-3 text-xs font-semibold transition ${
                  showFilters
                    ? "border-violet-200 bg-violet-50 text-violet-700"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <SlidersHorizontal size={14} />
                Filters
                <ChevronDown
                  size={13}
                  className={`transition ${showFilters ? "rotate-180" : ""}`}
                />
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-slate-800">
                {filteredLeads.length}
              </span>
              leads shown
              <span className="mx-1 h-4 border-l border-slate-200" />
              <span>Sorted by recent activity</span>
            </div>
          </div>

          {showFilters && (
            <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3">
              <Field label="Pipeline status">
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  className={inputClass}
                >
                  <option value="All">All statuses</option>
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Lead source">
                <select
                  value={sourceFilter}
                  onChange={(event) => setSourceFilter(event.target.value)}
                  className={inputClass}
                >
                  <option value="All">All sources</option>
                  {(
                    [
                      "Website",
                      "Facebook",
                      "Instagram",
                      "Referral",
                      "Webinar",
                      "Other",
                    ] as LeadSource[]
                  ).map((source) => (
                    <option key={source} value={source}>
                      {source}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Lead owner">
                <select
                  value={ownerFilter}
                  onChange={(event) => setOwnerFilter(event.target.value)}
                  className={inputClass}
                >
                  <option value="All">All owners</option>
                  <option value="Sarah">Sarah</option>
                  <option value="James">James</option>
                </select>
              </Field>

              <div className="sm:col-span-3">
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-semibold text-violet-600 hover:text-violet-800"
                >
                  Clear all filters
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Board */}
        {activeView === "board" ? (
          <div className="overflow-x-auto pb-4">
            <div className="grid min-w-[1050px] grid-cols-6 gap-3">
              {statuses.map((status) => {
                const columnLeads = filteredLeads.filter(
                  (lead) => lead.status === status
                );

                const columnValue = columnLeads.reduce(
                  (total, lead) => total + lead.value,
                  0
                );

                return (
                  <div
                    key={status}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={() => {
                      if (draggedLeadId) {
                        changeStatus(draggedLeadId, status);
                        setDraggedLeadId(null);
                      }
                    }}
                    className="flex min-h-[500px] flex-col rounded-xl bg-[#eef0f6] p-2.5"
                  >
                    <div className="mb-3 flex items-center justify-between px-1 pt-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            status === "New"
                              ? "bg-sky-500"
                              : status === "Contacted"
                                ? "bg-violet-500"
                                : status === "Qualified"
                                  ? "bg-amber-500"
                                  : status === "Proposal"
                                    ? "bg-orange-500"
                                    : status === "Won"
                                      ? "bg-emerald-500"
                                      : "bg-rose-500"
                          }`}
                        />
                        <h3 className="text-xs font-bold text-slate-800">
                          {status}
                        </h3>
                        <span className="rounded-full bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
                          {columnLeads.length}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setNewLead((current) => ({
                            ...current,
                            name: "",
                          }));
                          setShowAddModal(true);
                        }}
                        className="rounded-md p-1 text-slate-400 transition hover:bg-white hover:text-slate-700"
                        aria-label={`Add lead to ${status}`}
                      >
                        <Plus size={15} />
                      </button>
                    </div>

                    <div className="mb-3 px-1 text-[10px] font-medium text-slate-400">
                      {formatCurrency(columnValue)} potential value
                    </div>

                    <div className="flex flex-1 flex-col gap-2.5">
                      {columnLeads.map(renderLeadCard)}

                      {columnLeads.length === 0 && (
                        <div className="flex min-h-28 flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 px-3 text-center">
                          <p className="text-[11px] font-medium text-slate-400">
                            No leads here
                          </p>
                          <p className="mt-1 text-[10px] text-slate-400">
                            Drag a lead into this stage
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* List view */
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/80">
                    {[
                      "Lead",
                      "Course",
                      "Source",
                      "Status",
                      "Value",
                      "Owner",
                      "Follow-up",
                      "",
                    ].map((heading) => (
                      <th
                        key={heading}
                        className="px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-400"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {filteredLeads.map((lead) => (
                    <tr
                      key={lead.id}
                      onClick={() => setSelectedLeadId(lead.id)}
                      className="cursor-pointer border-b border-slate-100 transition hover:bg-violet-50/40"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={lead.name} size="sm" />
                          <div>
                            <p className="text-xs font-semibold text-slate-800">
                              {lead.name}
                            </p>
                            <p className="mt-0.5 text-[10px] text-slate-400">
                              {lead.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {lead.course}
                      </td>
                      <td className="px-4 py-3">
                        <SourceBadge source={lead.source} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={lead.status} />
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-slate-800">
                        {formatCurrency(lead.value)}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {lead.owner}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {formatDate(lead.followUp)}
                      </td>
                      <td className="px-4 py-3">
                        <ChevronRight
                          size={15}
                          className="text-slate-300"
                        />
                      </td>
                    </tr>
                  ))}

                  {filteredLeads.length === 0 && (
                    <tr>
                      <td
                        colSpan={8}
                        className="px-4 py-16 text-center text-sm text-slate-400"
                      >
                        No leads match your filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="mt-5 flex flex-col justify-between gap-2 text-[11px] text-slate-400 sm:flex-row sm:items-center">
          <p>
            Showing {filteredLeads.length} of {leads.length} leads
          </p>
          <p className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Demo workspace · Changes are stored in current page state only
          </p>
        </div>
      </div>

      {/* Lead details drawer */}
      {selectedLead && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            aria-label="Close lead details"
            onClick={() => setSelectedLeadId(null)}
            className="absolute inset-0 bg-slate-950/30 backdrop-blur-[2px]"
          />

          <aside className="relative z-10 flex h-full w-full max-w-[560px] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Lead details
                </p>
                <p className="mt-0.5 text-sm font-semibold text-slate-800">
                  {selectedLead.id}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => deleteLead(selectedLead.id)}
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                  aria-label="Delete lead"
                >
                  <Trash2 size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedLeadId(null)}
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                  aria-label="Close"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-5">
              {/* Profile */}
              <div className="flex items-start gap-3">
                <Avatar name={selectedLead.name} size="lg" />
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg font-bold text-slate-900">
                    {selectedLead.name}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {selectedLead.course}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <StatusBadge status={selectedLead.status} />
                    <SourceBadge source={selectedLead.source} />
                  </div>
                </div>
              </div>

              {/* Contact actions */}
              <div className="grid grid-cols-2 gap-2">
                <a
                  href={`mailto:${selectedLead.email}`}
                  className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <Mail size={14} />
                  Email
                </a>
                <a
                  href={`tel:${selectedLead.phone}`}
                  className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <Phone size={14} />
                  Call
                </a>
              </div>

              {/* Editable details */}
              <section>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-800">
                    Lead information
                  </h3>
                  <span className="text-[10px] text-slate-400">
                    Editable fields
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label="Full name">
                    <input
                      className={inputClass}
                      value={selectedLead.name}
                      onChange={(event) =>
                        updateLead(selectedLead.id, {
                          name: event.target.value,
                        })
                      }
                    />
                  </Field>

                  <Field label="Email address">
                    <input
                      className={inputClass}
                      type="email"
                      value={selectedLead.email}
                      onChange={(event) =>
                        updateLead(selectedLead.id, {
                          email: event.target.value,
                        })
                      }
                    />
                  </Field>

                  <Field label="Phone number">
                    <input
                      className={inputClass}
                      value={selectedLead.phone}
                      onChange={(event) =>
                        updateLead(selectedLead.id, {
                          phone: event.target.value,
                        })
                      }
                    />
                  </Field>

                  <Field label="Course interest">
                    <input
                      className={inputClass}
                      value={selectedLead.course}
                      onChange={(event) =>
                        updateLead(selectedLead.id, {
                          course: event.target.value,
                        })
                      }
                    />
                  </Field>

                  <Field label="Lead status">
                    <select
                      className={inputClass}
                      value={selectedLead.status}
                      onChange={(event) =>
                        changeStatus(
                          selectedLead.id,
                          event.target.value as LeadStatus
                        )
                      }
                    >
                      {statuses.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </Field>

                  <Field label="Lead source">
                    <select
                      className={inputClass}
                      value={selectedLead.source}
                      onChange={(event) =>
                        updateLead(selectedLead.id, {
                          source: event.target.value as LeadSource,
                        })
                      }
                    >
                      {(
                        [
                          "Website",
                          "Facebook",
                          "Instagram",
                          "Referral",
                          "Webinar",
                          "Other",
                        ] as LeadSource[]
                      ).map((source) => (
                        <option key={source} value={source}>
                          {source}
                        </option>
                      ))}
                    </select>
                  </Field>

                  <Field label="Potential value ($)">
                    <input
                      className={inputClass}
                      type="number"
                      min="0"
                      value={selectedLead.value}
                      onChange={(event) =>
                        updateLead(selectedLead.id, {
                          value: Math.max(0, Number(event.target.value) || 0),
                        })
                      }
                    />
                  </Field>

                  <Field label="Assigned owner">
                    <select
                      className={inputClass}
                      value={selectedLead.owner}
                      onChange={(event) =>
                        updateLead(selectedLead.id, {
                          owner: event.target.value,
                        })
                      }
                    >
                      <option value="Sarah">Sarah</option>
                      <option value="James">James</option>
                    </select>
                  </Field>

                  <Field label="Next follow-up">
                    <input
                      className={inputClass}
                      type="date"
                      value={selectedLead.followUp}
                      onChange={(event) =>
                        updateLead(selectedLead.id, {
                          followUp: event.target.value,
                        })
                      }
                    />
                  </Field>

                  <Field label="Created date">
                    <input
                      className={`${inputClass} bg-slate-50 text-slate-500`}
                      value={formatDate(selectedLead.createdAt)}
                      readOnly
                    />
                  </Field>
                </div>
              </section>

              {/* Notes */}
              <section>
                <h3 className="mb-3 text-xs font-bold text-slate-800">
                  Internal notes
                </h3>
                <textarea
                  rows={3}
                  value={selectedLead.notes}
                  onChange={(event) =>
                    updateLead(selectedLead.id, {
                      notes: event.target.value,
                    })
                  }
                  placeholder="Add useful information about this lead..."
                  className={`${inputClass} resize-none`}
                />
              </section>

              {/* Activity */}
              <section>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-800">
                    Activity timeline
                  </h3>
                  <span className="text-[10px] text-slate-400">
                    {selectedLead.activities.length} activities
                  </span>
                </div>

                <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <textarea
                    rows={2}
                    value={activityText}
                    onChange={(event) => setActivityText(event.target.value)}
                    placeholder="Write a call summary, update, or note..."
                    className="w-full resize-none bg-transparent text-xs outline-none placeholder:text-slate-400"
                  />
                  <div className="mt-2 flex justify-end">
                    <Button
                      size="sm"
                      disabled={!activityText.trim()}
                      onClick={addActivity}
                      className="h-8 bg-violet-600 text-xs hover:bg-violet-700"
                    >
                      Add note
                    </Button>
                  </div>
                </div>

                {selectedLead.activities.length > 0 ? (
                  <div className="space-y-4">
                    {selectedLead.activities.map((activity, index) => (
                      <div key={activity.id} className="relative flex gap-3">
                        <div className="relative flex flex-col items-center">
                          <div className="z-10 flex h-8 w-8 items-center justify-center rounded-full border border-violet-100 bg-violet-50 text-violet-600">
                            {activity.type === "email" ? (
                              <Mail size={14} />
                            ) : activity.type === "call" ? (
                              <Phone size={14} />
                            ) : activity.type === "status" ? (
                              <Check size={14} />
                            ) : (
                              <Activity size={14} />
                            )}
                          </div>
                          {index !== selectedLead.activities.length - 1 && (
                            <div className="absolute top-8 h-full w-px bg-slate-200" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1 pb-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-slate-800">
                              {activity.title}
                            </p>
                            <span className="text-[10px] text-slate-400">
                              {activity.date}
                            </span>
                          </div>
                          <p className="mt-1 text-xs leading-5 text-slate-500">
                            {activity.description}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-lg border border-dashed border-slate-200 py-6 text-center text-xs text-slate-400">
                    No activity recorded yet.
                  </p>
                )}
              </section>
            </div>

            <div className="border-t border-slate-100 bg-white px-5 py-3">
              <p className="text-[10px] text-slate-400">
                Changes update this demo workspace immediately. Connect your API to persist them.
              </p>
            </div>
          </aside>
        </div>
      )}

      {/* Add lead modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-[540px] overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Add new lead
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Create a contact and add them to your pipeline.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={addLead} className="space-y-4 p-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Full name *">
                  <input
                    required
                    autoFocus
                    className={inputClass}
                    placeholder="e.g. Alex Morgan"
                    value={newLead.name}
                    onChange={(event) =>
                      setNewLead((current) => ({
                        ...current,
                        name: event.target.value,
                      }))
                    }
                  />
                </Field>

                <Field label="Email address *">
                  <input
                    required
                    type="email"
                    className={inputClass}
                    placeholder="alex@example.com"
                    value={newLead.email}
                    onChange={(event) =>
                      setNewLead((current) => ({
                        ...current,
                        email: event.target.value,
                      }))
                    }
                  />
                </Field>

                <Field label="Phone number">
                  <input
                    className={inputClass}
                    placeholder="+1 555 000 0000"
                    value={newLead.phone}
                    onChange={(event) =>
                      setNewLead((current) => ({
                        ...current,
                        phone: event.target.value,
                      }))
                    }
                  />
                </Field>

                <Field label="Course interest">
                  <input
                    className={inputClass}
                    placeholder="e.g. IELTS Preparation"
                    value={newLead.course}
                    onChange={(event) =>
                      setNewLead((current) => ({
                        ...current,
                        course: event.target.value,
                      }))
                    }
                  />
                </Field>

                <Field label="Lead source">
                  <select
                    className={inputClass}
                    value={newLead.source}
                    onChange={(event) =>
                      setNewLead((current) => ({
                        ...current,
                        source: event.target.value as LeadSource,
                      }))
                    }
                  >
                    {(
                      [
                        "Website",
                        "Facebook",
                        "Instagram",
                        "Referral",
                        "Webinar",
                        "Other",
                      ] as LeadSource[]
                    ).map((source) => (
                      <option key={source} value={source}>
                        {source}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="Assigned owner">
                  <select
                    className={inputClass}
                    value={newLead.owner}
                    onChange={(event) =>
                      setNewLead((current) => ({
                        ...current,
                        owner: event.target.value,
                      }))
                    }
                  >
                    <option value="Sarah">Sarah</option>
                    <option value="James">James</option>
                  </select>
                </Field>

                <Field label="Potential value ($)">
                  <input
                    type="number"
                    min="0"
                    className={inputClass}
                    value={newLead.value}
                    onChange={(event) =>
                      setNewLead((current) => ({
                        ...current,
                        value: event.target.value,
                      }))
                    }
                  />
                </Field>

                <Field label="Next follow-up">
                  <input
                    type="date"
                    className={inputClass}
                    value={newLead.followUp}
                    onChange={(event) =>
                      setNewLead((current) => ({
                        ...current,
                        followUp: event.target.value,
                      }))
                    }
                  />
                </Field>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowAddModal(false)}
                  className="border-slate-200"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="gap-2 bg-violet-600 text-white hover:bg-violet-700"
                >
                  <Plus size={15} />
                  Create lead
                </Button>
              </div>
            </form>
          </div>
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
