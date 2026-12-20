// src/app/(dashboard)/teacher/layout.tsx
"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import TeacherSidebar from "@/components/global/sidebar/teacher-sidebar";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useAppDispatch, useAppSelector } from "@/hooks/useRedux";
import { Button } from "@/components/ui/button";
import {
  BarChart, Bell, CalendarDays, Settings, Loader2, UserRound,
  ArrowRight, PanelLeftClose, PanelLeftOpen,
} from "lucide-react";
import Link from "next/link";
import api from "@/lib/api";
import { fetchTeacherProfile } from "@/store/slices/teacherSlice";

// ⭐ Routes that bypass the payment gate
const GATE_EXCEPTIONS = [
  "/teacher/subscription",
  "/teacher/billing-payments",
  "/onboarding/complete-payment",
];

const TeacherLayout = ({ children }: { children: React.ReactNode }) => {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const pathname = usePathname();
  const user = useAppSelector((state) => state.user.currentUser);
  const { profile: teacherProfile, loading } = useAppSelector(
    (state) => state.teacher
  );

  const [collapsed, setCollapsed] = useState(false);
  const [greetings, setGreetings] = useState<string>("");
  const [gateChecked, setGateChecked] = useState(false);

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreetings("Good Morning");
    else if (hour < 18) setGreetings("Good Afternoon");
    else setGreetings("Good Evening");
    dispatch(fetchTeacherProfile());
  }, [dispatch]);

  // ⭐ Payment gate — runs on every route change inside /teacher/*
  useEffect(() => {
    if (!teacherProfile) return;

    const bypass = GATE_EXCEPTIONS.some(
      (p) => pathname === p || pathname.startsWith(p + "/")
    );
    if (bypass) {
      setGateChecked(true);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const res = await api.get("/subscriptions/active");
        if (cancelled) return;
        const sub = res.data.data;
        // Block when: no subscription, or subscription exists but is pending payment
        if (!sub || sub.status === "pending") {
          router.replace("/onboarding/complete-payment");
          return;
        }
        setGateChecked(true);
      } catch {
        // Network hiccup — don't block the teacher from their dashboard
        if (!cancelled) setGateChecked(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [teacherProfile, pathname, router]);

  // ── Loading (profile loading OR gate not yet checked) ──
  if (loading || (teacherProfile && !gateChecked)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F0F2F5]">
        <div className="flex flex-col items-center gap-3">
          <div className="relative">
            <div className="absolute inset-0 animate-ping rounded-full bg-[#0177fb]/30" />
            <div className="relative flex h-14 w-14 items-center justify-center rounded-full bg-[#0177fb]/10">
              <Loader2 className="h-7 w-7 animate-spin text-[#0177fb]" />
            </div>
          </div>
          <p className="text-sm font-medium text-slate-500">
            Loading your workspace…
          </p>
        </div>
      </div>
    );
  }

  // ── No teacher profile — prompt to become a teacher ──
  if (!teacherProfile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F0F2F5] px-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0177fb] to-[#0156c7] text-white shadow-lg shadow-[#0177fb]/30">
            <UserRound className="h-8 w-8" />
          </div>
          <h1 className="mt-5 text-2xl font-black tracking-tight text-slate-900">
            Become a teacher
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Sign up as a teacher to start creating courses and earning on Paslearn.
          </p>
          <Button
            className="mt-6 h-11 w-full rounded-xl bg-gradient-to-r from-[#0177fb] to-[#0156c7] font-bold text-white shadow-md shadow-[#0177fb]/25"
            onClick={() => router.push("/")}
          >
            Go to homepage <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <main className="w-full min-h-screen h-full bg-[#F0F2F5] flex">
      {/* Sidebar for desktop */}
      <div className="sticky top-0 h-screen shrink-0 bg-white border-r border-r-[#E4E7EC] overflow-hidden hidden xl:block">
        <TeacherSidebar collapsed={collapsed} />
      </div>

      <div className="flex-1 flex flex-col max-h-screen h-full">
        {/* Top bar */}
        <div className="border-b border-b-[#E4E7EC] py-3 flex items-center justify-between gap-5 px-3 bg-white/50 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            {/* Sidebar toggle (desktop only) */}
            <Button
              variant="ghost"
              size="icon"
              className="hidden xl:inline-flex"
              onClick={() => setCollapsed(!collapsed)}
            >
              {collapsed ? (
                <PanelLeftOpen className="h-5 w-5" />
              ) : (
                <PanelLeftClose className="h-5 w-5" />
              )}
            </Button>

            {/* Mobile sheet */}
            <Sheet>
              <SheetTrigger>
                <BarChart className="xl:hidden block" />
              </SheetTrigger>
              <SheetContent side={"left"} className="overflow-y-auto">
                <TeacherSidebar collapsed={false} />
              </SheetContent>
            </Sheet>

            <div>
              <h2 className="font-bold text-xl">{greetings}</h2>
              <p className="text-xs">
                {(teacherProfile as any)?.fullName || user?.name || "Teacher"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/teacher/notification">
              <Bell className="text-[#8B8C8C]" />
            </Link>
            <Link href="/teacher/settings">
              <Settings className="text-[#8B8C8C]" />
            </Link>
            <div className="pl-4">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-sm">Today,</span>
                <CalendarDays size={20} />
              </div>
              <div className="text-xs font-bold">
                {new Date().toDateString()}
              </div>
            </div>
          </div>
        </div>

        {/* Page content */}
        <div className="flex-1 max-h-full overflow-y-auto px-5 py-2">
          {children}
        </div>
      </div>
    </main>
  );
};

export default TeacherLayout;