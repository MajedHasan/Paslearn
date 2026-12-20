// @ts-nocheck
// @ts-ignore

import React from "react";
import {
  // ═══ Core ═══
  Layout,
  Users2,
  CalendarDays,
  Settings,
  Share2,
  Headphones,
  Megaphone,
  Globe,

  // ═══ Content ═══
  BookOpen,
  GraduationCap,
  MessageSquare,

  // ═══ Commerce ═══
  ShoppingBag,
  Receipt,
  TicketPercent,
  ShieldCheck,
  Package,

  // ═══ Billing & Plans ═══
  Crown,
  Puzzle,
  Sparkles,
  CreditCard,
  Activity,
  Wallet,

  // ═══ Website / builders ═══
  LayoutGrid,
  BookDashedIcon,
  PanelsTopLeft,
  Blocks,
  Inbox,
  Magnet,

  // ═══ Marketing ═══
  Mailbox,
  CloudLightning,

  // ═══ Support ═══
  ListChecksIcon,

  // ═══ Platform ops ═══
  Bot,
  Clock,

  // ═══ Extras from legacy ═══
  BookCopyIcon,
  BetweenHorizonalEndIcon,

  // ═══ Student sidebar icons ═══
  Home,
  PieChart,
  Award,
  BookMarked,
  Presentation,
  Folders,
  MessageCircleMore,
  UserRound,

  // ═══ Teacher sidebar icons ═══
  Palette,
  Frame,
  LibrarySquare,
  PenTool,
  Wand2,
  Laptop,
  Mails,
  BarChartBig,
  Mail,
  Cpu,
  Store,
  FileText,
  Rocket,
  UsersRound,
  Palette as PaletteIcon,
  TrendingUp,
  BookTextIcon,
  PresentationIcon,
  Filter,
  ContactRound,
} from "lucide-react";
import { SidebarItem } from "./types";

// ═══════════════════════════════════════════════════════════════
// ─── Admin Sidebar ─────────────────────────────────────────────
// Every existing item preserved. Every shipped module added.
// Backend-only endpoints are marked `coming_soon` until their UI
// is built.
// ═══════════════════════════════════════════════════════════════

export const AdminSidebarItems: SidebarItem[] = [
  {
    name: "Dashboard",
    url: "/",
    icon: Layout,
  },
  {
    name: "User Management",
    url: "/users",
    icon: Users2,
    subItems: [
      {
        name: "All Users",
        url: "/users",
        icon: Users2,
      },
      {
        name: "Bookings",
        url: "/bookings",
        icon: CalendarDays,
      },
    ],
  },
  {
    name: "Content",
    url: "/courses",
    icon: BookOpen,
    subItems: [
      {
        name: "Course Moderation",
        url: "/courses",
        icon: GraduationCap,
      },
      {
        name: "Review Moderation",
        url: "/review-moderation",
        icon: MessageSquare,
      },
    ],
  },
  {
    name: "Commerce",
    url: "/orders",
    icon: ShoppingBag,
    subItems: [
      {
        name: "Orders & Refunds",
        url: "/orders",
        icon: Receipt,
      },
      {
        name: "Coupons",
        url: "/coupons",
        icon: TicketPercent,
        status: "coming_soon",
      },
      {
        name: "Entitlements",
        url: "/entitlements",
        icon: ShieldCheck,
        status: "coming_soon",
      },
      {
        name: "Products",
        url: "/products",
        icon: Package,
        status: "coming_soon",
      },
    ],
  },
  {
    name: "Plans & Pricing",
    url: "/plans-pricing",
    icon: BetweenHorizonalEndIcon,
    subItems: [
      {
        name: "Plans",
        url: "/plans-pricing",
        icon: Crown,
      },
      {
        name: "Addons",
        url: "/plans-pricing/addons",
        icon: Puzzle,
      },
      {
        name: "Feature Registry",
        url: "/plans-pricing/features",
        icon: Sparkles,
      },
      {
        name: "Subscriptions",
        url: "/plans-pricing/subscriptions",
        icon: CreditCard,
      },
      {
        name: "Usage Meters",
        url: "/plans-pricing/usage",
        icon: Activity,
      },
      {
        name: "Teacher Payouts",
        url: "/teacher-payouts",
        icon: Wallet,
      },
    ],
  },
  {
    name: "Revenue",
    url: "/revenue",
    icon: TrendingUp,   // import from lucide-react
  },
  {
    name: "Website",
    url: "/website",
    icon: Globe,
    subItems: [
      {
        name: "Theme Builder",
        url: "/theme-builder",
        icon: LayoutGrid,
      },
      {
        name: "Landing Page Builder",
        url: "/landing-page",
        icon: BookDashedIcon,
      },
      {
        name: "Sales Page Builder",
        url: "/sales-page",
        icon: PanelsTopLeft,
      },
      {
        name: "Form Builder",
        url: "/forms",
        icon: Blocks,
      },
      {
        name: "Form Submission",
        url: "/submissions",
        icon: Inbox,
      },
      {
        name: "Lead Magnet Builder",
        url: "/lead-magnet",
        icon: Magnet,
      },
      {
        name: "Experience Builder",
        url: "/experiences",
        icon: Wand2,
      },
    ],
  },
  {
    name: "Marketing",
    url: "/marketing",
    icon: Megaphone,
    subItems: [
      {
        name: "Email Marketing",
        url: "/email-marketing",
        icon: Mailbox,
      },
      {
        name: "Automation",
        url: "/automation",
        icon: CloudLightning,
      },
    ],
  },
  {
    name: "Support",
    url: "/support",
    icon: Headphones,
    subItems: [
      {
        name: "Support",
        url: "/support",
        icon: Headphones,
      },
      {
        name: "Features Request",
        url: "/features-request",
        icon: ListChecksIcon,
      },
    ],
  },
  {
    name: "Affiliate",
    url: "/affiliate",
    icon: Share2,
    status: "coming_soon",
  },
  {
    name: "Blogs",
    url: "/blogs",
    icon: BookCopyIcon,
  },
  {
    name: "Platform",
    url: "/settings",
    icon: Settings,
    subItems: [
      {
        name: "AI Jobs",
        url: "/course-ai",
        icon: Bot,
        status: "coming_soon",
      },
      {
        name: "Cron Jobs",
        url: "/cron",
        icon: Clock,
        status: "coming_soon",
      },
      {
        name: "Settings",
        url: "/settings",
        icon: Settings,
      },
    ],
  },
];

// ═══════════════════════════════════════════════════════════════
// ─── Student Sidebar (unchanged) ───────────────────────────────
// ═══════════════════════════════════════════════════════════════

export const StudentSidebarItems: SidebarItem[] = [
  {
    name: "Dashboard",
    url: "/",
    icon: Home,
  },
  {
    name: "Learning",
    url: "/learning",
    icon: BookOpen,
    subItems: [
      {
        name: "Courses",
        url: "/courses",
        icon: BookOpen,
        status: "beta",
      },
      {
        name: "Certificates",
        url: "/certificates",
        icon: Award,
        status: "beta",
        minPlan: "free",
      },
      {
        name: "My Reviews",
        url: "/reviews",
        icon: MessageSquare,
        status: "beta",
      },
      {
        name: "Bookmarks",
        url: "/bookmarks",
        icon: BookMarked,
        status: "coming_soon",
      },
    ],
  },
  {
    name: "Services",
    url: "/services",
    icon: Presentation,
    subItems: [
      {
        name: "Online Coaching",
        url: "/online-coaching",
        icon: Presentation,
        status: "coming_soon",
      },
      {
        name: "Digital Files",
        url: "/digital-files",
        icon: Folders,
      },
      {
        name: "Bookings",
        url: "/bookings",
        icon: CalendarDays,
        status: "coming_soon",
      },
    ],
  },
  {
    name: "Orders",
    url: "/orders",
    icon: CalendarDays,
    status: "beta",
  },
  {
    name: "Affiliate",
    url: "/affiliate",
    icon: PieChart,
  },
  {
    name: "Messages",
    url: "/messages",
    icon: MessageCircleMore,
  },
  {
    name: "Profile",
    url: "/profile",
    icon: UserRound,
  },
  {
    name: "Settings",
    url: "/settings",
    icon: Settings,
  },
  {
    name: "Help Center",
    url: "/help-center",
    icon: Headphones,
    status: "coming_soon",
  },
];

export const StudentSidebarItems2: SidebarItem[] = [
  {
    name: "Messages",
    url: "/messages",
    icon: MessageCircleMore,
  },
  {
    name: "Settings",
    url: "/settings",
    icon: Settings,
  },
];

// ═══════════════════════════════════════════════════════════════
// ─── Teacher Sidebar (unchanged) ───────────────────────────────
// ═══════════════════════════════════════════════════════════════

export const TeacherSidebarItems: SidebarItem[] = [
  {
    name: "Dashboard",
    url: "/",
    icon: Home,
    minPlan: "free_trial",
  },
  {
    name: "Affiliate",
    url: "/affiliate",
    icon: Share2,
    minPlan: "free_trial",
  },
  {
    name: "Courses",
    url: "/courses",
    icon: BookOpen,
    minPlan: "free_trial",
    status: "beta",
  },
  {
    name: "Online Coaching",
    url: "/online-coaching",
    icon: Presentation,
    minPlan: "free_trial",
    status: "beta",
  },
  {
    name: "Digital Files",
    url: "/digital-files",
    icon: Folders,
    minPlan: "free_trial",
    status: "beta",
  },
  {
    name: "Online Chat",
    url: "/online-chat",
    icon: MessageCircleMore,
    minPlan: "free_trial",
    status: "beta",
  },
  {
    name: "Design Studio",
    url: "/design-studio",
    icon: Palette,
    minPlan: "free_trial",
    subItems: [
      {
        name: "Logo Maker",
        url: "/design-studio/logo-maker",
        icon: Frame,
        minPlan: "free_trial",
        status: "beta",
      },
      {
        name: "Creative Library",
        url: "/design-studio/creative-library",
        icon: LibrarySquare,
        minPlan: "free_trial",
        status: "beta",
      },
      {
        name: "Whiteboard",
        url: "/design-studio/whiteboard",
        icon: PenTool,
        minPlan: "free_trial",
        status: "beta",
      },
      {
        name: "E-Book Builder (AI & Manual)",
        url: "/design-studio/ebook",
        icon: BookTextIcon,
        minPlan: "free_trial",
        status: "beta",
      },
      {
        name: "Presentation Design",
        url: "/design-studio/presentation",
        icon: PresentationIcon,
        minPlan: "free_trial",
        status: "beta",
      },
    ],
  },
  {
    name: "Website",
    url: "/website",
    icon: Globe,
    minPlan: "pro",
    subItems: [
      {
        name: "Themes",
        url: "/website/themes",
        icon: PaletteIcon,
        minPlan: "pro",
        status: "coming_soon",
      },
      {
        name: "Landing Pages",
        url: "/website/landing-pages",
        icon: Layout,
        minPlan: "pro",
      },
      {
        name: "Form Builder",
        url: "/website/form-builder",
        icon: Blocks,
        minPlan: "pro",
      },
      {
        name: "Experience Builder",
        url: "/website/experience-builder",
        icon: Wand2,
        minPlan: "pro",
        status: "beta",
      },
      {
        name: "Sales Page Builder",
        url: "/website/sales-page-builder",
        icon: PanelsTopLeft,
        minPlan: "pro",
        status: "coming_soon",
      },
      {
        name: "Funnel Builder",
        url: "/website/funnel",
        icon: Filter,
        minPlan: "free_trial",
        status: "beta",
      },
    ],
  },
  {
    name: "Mobile App",
    url: "/mobile-app",
    icon: Laptop,
    minPlan: "business",
    status: "coming_soon",
    subItems: [
      {
        name: "App Builder",
        url: "/mobile-app/app-builder",
        icon: LayoutGrid,
        minPlan: "business",
        status: "coming_soon",
      },
      {
        name: "Push Notifications",
        url: "/mobile-app/push-notifications",
        icon: Mails,
        minPlan: "business",
        status: "coming_soon",
      },
      {
        name: "App Analytics",
        url: "/mobile-app/app-analytics",
        icon: BarChartBig,
        minPlan: "business",
        status: "coming_soon",
      },
    ],
  },
  {
    name: "Marketing",
    url: "/marketing",
    icon: Megaphone,
    minPlan: "business",
    subItems: [
      {
        name: "CRM / Lead Manager",
        url: "/marketing/crm",
        icon: ContactRound,
        minPlan: "free_trial",
        status: "beta",
      },
      {
        name: "Email Marketing",
        url: "/marketing/email-marketing",
        icon: Mail,
        minPlan: "business",
      },
      {
        name: "AI & Automation",
        url: "/marketing/ai-automation",
        icon: Cpu,
        minPlan: "business",
        status: "beta",
      },
      {
        name: "Coupons/Discounts",
        url: "/marketing/coupons-discounts",
        icon: TicketPercent,
        minPlan: "free_trial",
        status: "beta",
      },
      {
        name: "Marketing Strategy",
        url: "/marketing/marketing-strategy",
        icon: Store,
        minPlan: "business",
      },
      {
        name: "Ad Copy Library",
        url: "/marketing/ad-copy-library",
        icon: FileText,
        minPlan: "business",
        status: "coming_soon",
      },
      {
        name: "Lead Magnet",
        url: "/marketing/lead-magnet",
        icon: Magnet,
        minPlan: "business",
      },
      {
        name: "Ads",
        url: "/marketing/ads",
        icon: Rocket,
        minPlan: "free_trial",
        status: "beta",
      },
    ],
  },
  {
    name: "Student Management",
    url: "/student",
    icon: UsersRound,
    minPlan: "free_trial",
  },
  {
    name: "Earnings",
    url: "/earnings",
    icon: Wallet,
    minPlan: "free_trial",
    status: "beta",
  },
  {
    name: "Billing & Payments",
    url: "/billing-payments",
    icon: Wallet,
    minPlan: "free_trial",
    status: "beta",
  },
  {
    name: "Settings",
    url: "/settings",
    icon: Settings,
    minPlan: "free_trial",
  },
];