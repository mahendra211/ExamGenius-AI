
"use client";

import {
  Activity,
  BookOpen,
  BrainCircuit,
  ClipboardCheck,
  FileQuestion,
  Files,
  GraduationCap,
  LayoutDashboard,
  Layers,
  Settings,
  ChartNoAxesCombined,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react";

type UserRole = "student" | "teacher" | "admin";

interface AppSidebarProps {
  activePage: string;
  onNavigate: (page: string) => void;
  isOpen?: boolean;
  onClose?: () => void;
  role: UserRole;
}

const teacherItems = [
  { name: "Study Materials", icon: Files },
  { name: "Question Bank", icon: FileQuestion },
  { name: "AI Exam Generator", icon: BrainCircuit },
  { name: "Multiple Exam Sets", icon: Layers },
  { name: "Examinations", icon: ClipboardCheck },
  { name: "Evaluation", icon: ShieldCheck },
  { name: "Analytics", icon: Activity },
];

export default function AppSidebar({
  activePage,
  onNavigate,
  isOpen = false,
  onClose,
  role,
}: AppSidebarProps) {
  const navigation =
    role === "admin"
      ? [
          {
            title: "ADMIN WORKSPACE",
            items: [
              { name: "Dashboard", icon: LayoutDashboard },
              ...teacherItems,
            ],
          },
          {
            title: "STUDENT",
            items: [
              {
                name: "Student Performance",
                icon: ChartNoAxesCombined,
              },
            ],
          },
          {
            title: "GENERAL",
            items: [{ name: "Settings", icon: Settings }],
          },
        ]
      : role === "teacher"
        ? [
            {
              title: "TEACHER WORKSPACE",
              items: [
                { name: "Dashboard", icon: LayoutDashboard },
                ...teacherItems,
              ],
            },
            {
              title: "GENERAL",
              items: [{ name: "Settings", icon: Settings }],
            },
          ]
        : [
            {
              title: "STUDENT WORKSPACE",
              items: [
                { name: "Dashboard", icon: LayoutDashboard },
                {
                  name: "Student Performance",
                  icon: ChartNoAxesCombined,
                },
              ],
            },
            {
              title: "GENERAL",
              items: [{ name: "Settings", icon: Settings }],
            },
          ];

  return (
    <>
      {isOpen && (
        <button
          aria-label="Close sidebar overlay"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[270px] flex-col border-r border-white/10 bg-[#111827] text-white transition-transform duration-300 lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-[76px] items-center justify-between border-b border-white/10 px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500">
              <GraduationCap size={23} />
            </div>

            <div>
              <h1 className="text-lg font-bold tracking-tight">
                ExamGenius <span className="text-indigo-400">AI</span>
              </h1>
              <p className="text-[10px] tracking-[2px] text-slate-400">
                INTELLIGENT EXAM PLATFORM
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-white/10 lg:hidden"
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        <div className="mx-4 mt-6 rounded-xl border border-indigo-400/20 bg-indigo-500/10 p-4">
          <div className="mb-2 flex items-center gap-2 text-indigo-300">
            <Sparkles size={16} />
            <span className="text-xs font-semibold">AI WORKSPACE</span>
          </div>
          <p className="text-xs leading-relaxed text-slate-300">
            Your intelligent examination workspace is ready.
          </p>
        </div>

        <nav className="flex-1 space-y-7 overflow-y-auto px-4 py-7">
          {navigation.map((group) => (
            <div key={group.title}>
              <p className="mb-3 px-3 text-[10px] font-bold tracking-[2px] text-slate-500">
                {group.title}
              </p>

              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activePage === item.name;

                  return (
                    <button
                      key={item.name}
                      onClick={() => {
                        onNavigate(item.name);
                        onClose?.();
                      }}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition-all ${
                        isActive
                          ? "bg-indigo-500 text-white shadow-lg shadow-indigo-500/20"
                          : "text-slate-400 hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      <Icon size={18} />
                      <span className="font-medium">{item.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-300">
              <BookOpen size={18} />
            </div>

            <div>
              <p className="text-xs font-semibold">
                {role === "admin"
                  ? "Administrator"
                  : role === "teacher"
                    ? "Teacher Workspace"
                    : "Student Workspace"}
              </p>
              <p className="text-[10px] text-slate-400">
                {role.toUpperCase()} ACCOUNT
              </p>
            </div>

            <Users size={16} className="ml-auto text-slate-500" />
          </div>
        </div>
      </aside>
    </>
  );
}
