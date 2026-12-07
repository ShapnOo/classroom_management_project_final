"use client";

import { useState, useEffect } from "react";
import { Bell, Lock, Save, CheckCircle2, AlertCircle, KeyRound } from "lucide-react";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/ui/PageHeader";

export default function TeacherSettingsPage() {
  const [emailNotifs, setEmailNotifs] = useState(true);
  const [classAlerts, setClassAlerts] = useState(true);
  const [gradeAlerts, setGradeAlerts] = useState(true);
  const [prefsSaving, setPrefsSaving] = useState(false);
  const [prefsSavedMsg, setPrefsSavedMsg] = useState<string | null>(null);
  const [prefsError, setPrefsError] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwSaving, setPwSaving] = useState(false);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);
  const [pwError, setPwError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getTeacherProfile()
      .then((profile) => {
        if (profile?.notificationPrefs) {
          setEmailNotifs(profile.notificationPrefs.emailNotifs ?? true);
          setClassAlerts(profile.notificationPrefs.classAlerts ?? true);
          setGradeAlerts(profile.notificationPrefs.gradeAlerts ?? true);
        }
      })
      .catch(() => {});
  }, []);

  const handleSavePrefs = async () => {
    setPrefsSaving(true);
    setPrefsSavedMsg(null);
    setPrefsError(null);
    try {
      await api.updateTeacherSettings({ emailNotifs, classAlerts, gradeAlerts });
      setPrefsSavedMsg("Notification preferences saved to database.");
      setTimeout(() => setPrefsSavedMsg(null), 3000);
    } catch (err: any) {
      setPrefsError(err?.message || "Failed to save notification preferences.");
    } finally {
      setPrefsSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    setPwSuccess(null);

    if (!currentPassword) {
      setPwError("Please enter your current password.");
      return;
    }
    if (newPassword.trim().length < 6) {
      setPwError("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError("New password and confirm password do not match.");
      return;
    }

    setPwSaving(true);
    try {
      await api.changePassword(currentPassword, newPassword);
      setPwSuccess("Password updated successfully! Use your new password on next sign-in.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => setPwSuccess(null), 5000);
    } catch (err: any) {
      setPwError(err?.message || "Failed to update password.");
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-300 pb-10">
      <PageHeader
        title="Teacher Settings"
        description="Manage your notification preferences and faculty account password."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-4xl">
        {/* Notification Settings */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-5">
          <div>
            <h3 className="text-xs font-semibold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Bell className="w-4 h-4 text-brand-dark" />
              Notification Preferences
            </h3>
            <div className="mt-4 space-y-3">
              <label className="flex items-center justify-between p-3 rounded-lg border border-slate-100 hover:bg-slate-50 cursor-pointer transition-colors">
                <div>
                  <p className="text-[12px] font-medium text-slate-900">Email Notifications</p>
                  <p className="text-[10px] text-slate-500">
                    Receive email summaries for new class submissions and announcements.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={emailNotifs}
                  onChange={(e) => setEmailNotifs(e.target.checked)}
                  className="w-4 h-4 rounded text-brand-dark focus:ring-brand-dark"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-lg border border-slate-100 hover:bg-slate-50 cursor-pointer transition-colors">
                <div>
                  <p className="text-[12px] font-medium text-slate-900">Class Routine Reminders</p>
                  <p className="text-[10px] text-slate-500">
                    Get alerted 15 minutes before your scheduled live classes.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={classAlerts}
                  onChange={(e) => setClassAlerts(e.target.checked)}
                  className="w-4 h-4 rounded text-brand-dark focus:ring-brand-dark"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-lg border border-slate-100 hover:bg-slate-50 cursor-pointer transition-colors">
                <div>
                  <p className="text-[12px] font-medium text-slate-900">Evaluation Alerts</p>
                  <p className="text-[10px] text-slate-500">
                    Notify when students submit pending assignments or class tests.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={gradeAlerts}
                  onChange={(e) => setGradeAlerts(e.target.checked)}
                  className="w-4 h-4 rounded text-brand-dark focus:ring-brand-dark"
                />
              </label>
            </div>
          </div>

          {prefsSavedMsg && (
            <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {prefsSavedMsg}
            </div>
          )}
          {prefsError && (
            <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[11px] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {prefsError}
            </div>
          )}

          <div className="pt-3 border-t border-slate-100 flex justify-end">
            <button
              type="button"
              onClick={handleSavePrefs}
              disabled={prefsSaving}
              className="flex items-center gap-1.5 px-4 py-2 bg-brand-dark text-white rounded-lg text-xs font-semibold hover:bg-slate-800 transition-all shadow-xs disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {prefsSaving ? "Saving..." : "Save Preferences"}
            </button>
          </div>
        </div>

        {/* Password & Security */}
        <form onSubmit={handleChangePassword} className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h3 className="text-xs font-semibold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
            <Lock className="w-4 h-4 text-brand-dark" />
            Change Account Password
          </h3>

          {pwSuccess && (
            <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {pwSuccess}
            </div>
          )}
          {pwError && (
            <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[11px] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {pwError}
            </div>
          )}

          <div className="space-y-3 text-xs">
            <div>
              <label className="block text-[11px] font-medium text-slate-700 mb-1">
                Current Password
              </label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                placeholder="Enter current password"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-brand-dark"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-700 mb-1">
                New Password
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={6}
                placeholder="Minimum 6 characters"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-brand-dark"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-700 mb-1">
                Confirm New Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={6}
                placeholder="Re-enter new password"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-brand-dark"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              disabled={pwSaving}
              className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-semibold hover:bg-slate-800 transition-all shadow-xs disabled:opacity-60"
            >
              <KeyRound className="w-4 h-4" />
              {pwSaving ? "Updating..." : "Update Password"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
