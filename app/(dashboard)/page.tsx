
"use client";

import { useRouter } from "next/navigation";
import {
  BookOpen,
  Library,
  Sparkles,
  ClipboardList,
  BrainCircuit,
  Users,
  TrendingUp,
  MoreHorizontal,
  ArrowUpRight,
  FileText,
} from "lucide-react";

import InsightCard from "@/components/insight-card";
import SplineScene from "@/components/spline-scene";

const stats = [
  { label: "Study Materials", value: "12", change: "+3 this month", icon: BookOpen, color: "blue" },
  { label: "Questions Generated", value: "248", change: "+42 this month", icon: BrainCircuit, color: "violet" },
  { label: "Examinations", value: "08", change: "3 upcoming", icon: ClipboardList, color: "amber" },
  { label: "Total Students", value: "156", change: "+12 this month", icon: Users, color: "emerald" },
];

const activities = [
  { title: "Database Management System", subtitle: "50-mark examination", status: "Published", date: "Today", color: "emerald" },
  { title: "Computer Networks", subtitle: "Question bank updated", status: "Draft", date: "Yesterday", color: "amber" },
  { title: "Numerical Methods", subtitle: "AI evaluation completed", status: "Completed", date: "2 days ago", color: "blue" },
];

const quickActions = [
  { title: "Upload Study Material", description: "Import PDF and DOCX learning resources.", icon: FileText, route: "/teacher/materials", color: "blue" },
  { title: "Generate Examination", description: "Create structured exams with AI assistance.", icon: Sparkles, route: "/teacher/generate", color: "violet" },
  { title: "Manage Question Bank", description: "Organize and review your question collection.", icon: Library, route: "/teacher/questions", color: "emerald" },
];

export default function Home() {
  const router = useRouter();

  return (
    <div className="mx-auto max-w-[1500px] space-y-7 p-5 md:p-8">

      {/* WELCOME SECTION */}
      <section className="relative overflow-hidden rounded-[24px] bg-[#171c3b] p-7 text-white shadow-xl shadow-indigo-950/5 md:p-9">
        <div className="absolute -right-16 -top-28 h-80 w-80 rounded-full bg-indigo-500/20 blur-[80px]" />
        <div className="absolute -bottom-32 right-48 h-64 w-64 rounded-full bg-blue-500/20 blur-[80px]" />

        <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-indigo-300/20 bg-indigo-400/10 px-3 py-1.5 text-[10px] font-semibold tracking-wide text-indigo-200">
              <Sparkles size={12} />
              INTELLIGENT EXAMINATION PLATFORM
            </div>

            <h2 className="text-3xl font-bold leading-tight tracking-tight md:text-[38px]">
              Welcome to your
              <br />
              <span className="bg-gradient-to-r from-indigo-300 to-blue-300 bg-clip-text text-transparent">
                intelligent workspace.
              </span>
            </h2>

            <p className="mt-4 max-w-md text-sm leading-6 text-slate-300">
              Create smarter examinations, evaluate learning outcomes,
              and discover insights with AI-powered assistance.
            </p>

            <button
              onClick={() => router.push("/teacher/generate")}
              className="mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-xs font-bold text-indigo-950 shadow-lg transition hover:-translate-y-0.5 hover:bg-indigo-50"
            >
              <Sparkles size={15} />
              Explore AI Generator
              <ArrowUpRight size={15} />
            </button>
          </div>

          {/* INTERACTIVE SPLINE 3D SCENE */}
          <div className="h-56 w-full shrink-0 md:h-72 md:w-[360px]">
            <SplineScene
              scene="https://prod.spline.design/p6XxmjuJQFJVuWKh/scene.splinecode"
              className="h-full w-full"
            />
          </div>
        </div>
      </section>

      {/* STATISTICS */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold">Platform Overview</h3>
            <p className="mt-1 text-xs text-slate-400">Your workspace at a glance</p>
          </div>
          <span className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[10px] font-medium text-slate-500">
            Demo data
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;
            const iconColors: Record<string, string> = {
              blue: "bg-blue-50 text-blue-600",
              violet: "bg-violet-50 text-violet-600",
              amber: "bg-amber-50 text-amber-600",
              emerald: "bg-emerald-50 text-emerald-600",
            };

            return (
              <div key={stat.label} className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-slate-200/50">
                <div className="flex items-center justify-between">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${iconColors[stat.color]}`}>
                    <Icon size={20} />
                  </div>
                  <button aria-label={`More about ${stat.label}`} className="text-slate-300 transition hover:text-slate-600">
                    <MoreHorizontal size={20} />
                  </button>
                </div>
                <p className="mt-5 text-[12px] font-medium text-slate-500">{stat.label}</p>
                <div className="mt-1 flex items-end justify-between gap-2">
                  <p className="text-[30px] font-bold tracking-tight">{stat.value}</p>
                  <span className="mb-1 flex items-center gap-1 text-[10px] font-medium text-emerald-600">
                    <TrendingUp size={12} />
                    {stat.change}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* AI INSIGHT */}
      <section>
        <InsightCard
          title="Dashboard Insight"
          insight="Your workspace has 12 study materials and 248 generated questions in this demo overview. Organizing questions by topic and difficulty can help create better-balanced examinations."
          suggestion="Review your question bank and identify topics that need more questions."
        />
      </section>

      {/* QUICK ACTIONS */}
      <section>
        <div className="mb-4">
          <h3 className="text-base font-bold">Quick Actions</h3>
          <p className="mt-1 text-xs text-slate-400">Get started with your examination workflow</p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {quickActions.map((action) => {
            const Icon = action.icon;
            const colors: Record<string, string> = {
              blue: "bg-blue-50 text-blue-600",
              violet: "bg-violet-50 text-violet-600",
              emerald: "bg-emerald-50 text-emerald-600",
            };

            return (
              <button
                key={action.title}
                onClick={() => router.push(action.route)}
                className="group rounded-2xl border border-slate-200/80 bg-white p-5 text-left shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg"
              >
                <div className="flex items-center justify-between">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${colors[action.color]}`}>
                    <Icon size={20} />
                  </div>
                  <ArrowUpRight size={18} className="text-slate-300 transition group-hover:text-indigo-600" />
                </div>
                <h4 className="mt-5 text-sm font-bold">{action.title}</h4>
                <p className="mt-2 text-xs leading-5 text-slate-400">{action.description}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* RECENT ACTIVITY */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 p-5">
          <div>
            <h3 className="text-sm font-bold">Recent Activity</h3>
            <p className="mt-1 text-[11px] text-slate-400">Latest workspace updates</p>
          </div>
          <button className="text-xs font-semibold text-indigo-600 hover:text-indigo-800">
            View all
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {activities.map((activity) => (
            <div key={activity.title} className="flex flex-col justify-between gap-3 px-5 py-4 transition hover:bg-slate-50/70 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                  <FileText size={18} />
                </div>
                <div>
                  <p className="text-xs font-semibold">{activity.title}</p>
                  <p className="mt-1 text-[10px] text-slate-400">{activity.subtitle}</p>
                </div>
              </div>

              <div className="flex items-center gap-4 pl-[52px] sm:pl-0">
                <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                  activity.color === "emerald"
                    ? "bg-emerald-50 text-emerald-700"
                    : activity.color === "amber"
                    ? "bg-amber-50 text-amber-700"
                    : "bg-blue-50 text-blue-700"
                }`}>
                  {activity.status}
                </span>
                <span className="text-[10px] text-slate-400">{activity.date}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FOOTER */}
      <footer className="flex flex-col items-center justify-between gap-2 border-t border-slate-200 py-5 text-[10px] text-slate-400 sm:flex-row">
        <p>© 2026 ExamGenius AI. All rights reserved.</p>
        <p>Built for smarter learning and assessment.</p>
      </footer>
    </div>
  );
}
