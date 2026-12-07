
"use client";

import { useEffect, useState } from "react";
import {
  Settings,
  User,
  Bell,
  Save,
  CheckCircle2,
  RotateCcw,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface UserSettings {
  name: string;
  email: string;
  role: string;
  emailNotifications: boolean;
  examNotifications: boolean;
  resultNotifications: boolean;
}

const defaultSettings: UserSettings = {
  name: "",
  email: "",
  role: "student",
  emailNotifications: true,
  examNotifications: true,
  resultNotifications: true,
};

export default function SettingsPage() {
  const [settings, setSettings] = useState<UserSettings>(defaultSettings);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadSettings() {
      try {
        const supabase = createClient();

        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError || !user) {
          throw new Error("Could not identify your signed-in account.");
        }

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("full_name, role")
          .eq("id", user.id)
          .single();

        if (profileError) {
          throw profileError;
        }

        let preferences = {};

        try {
          const stored = localStorage.getItem("examgenius-settings");
          if (stored) {
            preferences = JSON.parse(stored);
          }
        } catch {
          console.error("Could not load notification preferences.");
        }

        if (!active) return;

        setSettings({
          ...defaultSettings,
          ...preferences,
          name:
            profile.full_name ||
            user.user_metadata?.full_name ||
            "",
          email: user.email || "",
          role: profile.role || "student",
        });
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not load account settings."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadSettings();

    return () => {
      active = false;
    };
  }, []);

  function updateSetting<K extends keyof UserSettings>(
    key: K,
    value: UserSettings[K]
  ) {
    setSettings((previous) => ({
      ...previous,
      [key]: value,
    }));

    setSaved(false);
    setMessage("");
    setError("");
  }

  async function saveSettings() {
    setSaving(true);
    setSaved(false);
    setMessage("");
    setError("");

    try {
      const supabase = createClient();

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error("Please sign in again.");
      }

      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          full_name: settings.name.trim(),
        })
        .eq("id", user.id);

      if (updateError) {
        throw updateError;
      }

      const preferences = {
        emailNotifications: settings.emailNotifications,
        examNotifications: settings.examNotifications,
        resultNotifications: settings.resultNotifications,
      };

      localStorage.setItem(
        "examgenius-settings",
        JSON.stringify(preferences)
      );

      window.dispatchEvent(
        new Event("examgenius-settings-updated")
      );

      setSaved(true);
      setMessage("Your profile and preferences have been saved.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save settings."
      );
    } finally {
      setSaving(false);
    }
  }

  async function resetSettings() {
    setError("");
    setMessage("");
    setSaved(false);

    try {
      const supabase = createClient();

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error("Please sign in again.");
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("full_name, role")
        .eq("id", user.id)
        .single();

      if (profileError) throw profileError;

      localStorage.removeItem("examgenius-settings");

      setSettings({
        ...defaultSettings,
        name: profile.full_name || "",
        email: user.email || "",
        role: profile.role || "student",
      });

      window.dispatchEvent(
        new Event("examgenius-settings-updated")
      );

      setMessage("Notification preferences have been reset.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not reset settings."
      );
    }
  }

  const roleLabel =
    settings.role.charAt(0).toUpperCase() + settings.role.slice(1);

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <p className="text-sm text-slate-500">
          Loading your account settings...
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-7 pb-10">
      <div>
        <div className="mb-2 flex items-center gap-2 text-indigo-600">
          <Settings size={20} />
          <span className="text-sm font-semibold">Configuration</span>
        </div>

        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          Settings
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Manage your ExamGenius AI workspace preferences.
        </p>
      </div>

      {/* PROFILE SETTINGS */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-5">
          <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
            <User size={21} />
          </div>

          <div>
            <h3 className="font-semibold text-slate-900">
              Profile Information
            </h3>
            <p className="text-xs text-slate-500">
              Manage your account profile.
            </p>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Display Name
            </label>

            <input
              value={settings.name}
              onChange={(e) => updateSetting("name", e.target.value)}
              placeholder="Enter your name"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Email Address
            </label>

            <input
              type="email"
              value={settings.email}
              readOnly
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500"
            />

            <p className="mt-1 text-xs text-slate-400">
              Your registered account email.
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Account Role
            </label>

            <input
              value={roleLabel}
              disabled
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Workspace
            </label>

            <input
              value="ExamGenius AI"
              disabled
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500"
            />
          </div>
        </div>
      </section>

      {/* NOTIFICATION SETTINGS */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-5">
          <div className="rounded-xl bg-purple-50 p-3 text-purple-600">
            <Bell size={21} />
          </div>

          <div>
            <h3 className="font-semibold text-slate-900">
              Notification Preferences
            </h3>
            <p className="text-xs text-slate-500">
              Choose which notifications you want enabled.
            </p>
          </div>
        </div>

        <div className="space-y-5">
          {[
            {
              key: "emailNotifications" as const,
              title: "Email Notifications",
              description: "General workspace notification preference.",
            },
            {
              key: "examNotifications" as const,
              title: "Examination Updates",
              description: "Receive updates about examination activities.",
            },
            {
              key: "resultNotifications" as const,
              title: "Student Results",
              description: "Receive updates about student evaluation results.",
            },
          ].map((item) => (
            <div
              key={item.key}
              className="flex items-center justify-between gap-4"
            >
              <div>
                <p className="text-sm font-medium text-slate-800">
                  {item.title}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {item.description}
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={settings[item.key]}
                aria-label={item.title}
                onClick={() =>
                  updateSetting(item.key, !settings[item.key])
                }
                className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                  settings[item.key] ? "bg-indigo-600" : "bg-slate-300"
                }`}
              >
                <span
                  className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition ${
                    settings[item.key] ? "left-6" : "left-1"
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* STATUS */}
      {message && (
        <p className="rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">
          {message}
        </p>
      )}

      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {/* ACTIONS */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={resetSettings}
          disabled={saving}
          className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
        >
          <RotateCcw size={16} />
          Reset Preferences
        </button>

        <button
          onClick={saveSettings}
          disabled={saving}
          className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saved ? <CheckCircle2 size={17} /> : <Save size={17} />}
          {saving ? "Saving..." : saved ? "Settings Saved" : "Save Changes"}
        </button>
      </div>

      <p className="text-xs text-slate-400">
        Profile name is stored in Supabase. Notification preferences are
        currently stored in this browser.
      </p>
    </div>
  );
}
