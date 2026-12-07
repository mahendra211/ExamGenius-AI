
"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import AppSidebar from "@/components/layout/app-sidebar";
import AppHeader from "@/components/layout/app-header";
import { createClient } from "@/lib/supabase/client";

type UserRole = "student" | "teacher" | "admin";

const pageRoutes: Record<string, string> = {
  Dashboard: "/",
  "Study Materials": "/teacher/materials",
  "Question Bank": "/teacher/questions",
  "AI Exam Generator": "/teacher/generate",
  "Multiple Exam Sets": "/teacher/exam-sets",
  Examinations: "/teacher/examinations",
  Evaluation: "/teacher/evaluation",
  Analytics: "/teacher/analytics",
  "Student Performance": "/student/performance",
  Settings: "/settings",
};

function DashboardContent({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const pathname = usePathname();
  const router = useRouter();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [selectedPage, setSelectedPage] = useState("Dashboard");
  const [role, setRole] = useState<UserRole>("student");

  useEffect(() => {
    async function loadUserRole() {
      const supabase = createClient();

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        router.replace("/login");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (profileError) {
        console.error("Could not load user role:", profileError.message);
        return;
      }

      if (
        profile?.role === "admin" ||
        profile?.role === "teacher" ||
        profile?.role === "student"
      ) {
        setRole(profile.role);
      }
    }

    loadUserRole();
  }, [router]);

  const activePage =
    pathname === "/settings"
      ? "Settings"
      : pathname === "/teacher/materials"
        ? "Study Materials"
        : pathname === "/teacher/questions"
          ? "Question Bank"
          : pathname === "/teacher/generate"
            ? "AI Exam Generator"
            : pathname === "/teacher/exam-sets"
              ? "Multiple Exam Sets"
              : pathname === "/teacher/examinations" ||
                  pathname.startsWith("/teacher/examinations/")
                ? "Examinations"
                : pathname === "/teacher/evaluation"
                  ? "Evaluation"
                  : pathname === "/teacher/analytics"
                    ? "Analytics"
                    : pathname === "/student/performance"
                      ? "Student Performance"
                      : pathname === "/"
                        ? "Dashboard"
                        : selectedPage;

  function handleNavigation(page: string) {
    const route = pageRoutes[page];

    if (route) {
      setSelectedPage(page);
      router.push(route);
    }

    setMobileOpen(false);
  }

  return (
    <div className="min-h-screen bg-[#f7f8fc] text-slate-900">
      <AppSidebar
        activePage={activePage}
        onNavigate={handleNavigation}
        isOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        role={role}
      />

      <main className="min-h-screen lg:pl-[270px]">
        <AppHeader
          title={activePage}
          description={`ExamGenius AI / ${role.toUpperCase()} Workspace`}
          onMenuClick={() => setMobileOpen(true)}
        />
        {children}
      </main>
    </div>
  );
}

export default function DashboardShell({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f7f8fc]">
          <p className="text-slate-500">Loading ExamGenius AI...</p>
        </div>
      }
    >
      <DashboardContent>{children}</DashboardContent>
    </Suspense>
  );
}
