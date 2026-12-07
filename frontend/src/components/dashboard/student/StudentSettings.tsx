"use client";

import { useState, useEffect } from "react";
import { Settings, Lock, Bell, Phone, Save, CheckCircle2, AlertCircle, ShieldCheck, KeyRound } from "lucide-react";
import { api } from "@/lib/api";

export default function StudentSettings() {
  const [phone, setPhone] = useState("");
  const [emergencyContact, setEmergencyContact] = useState("");
  const [address, setAddress] = useState("");
  const [contactSaving, setContactSaving] = useState(false);
  const [contactSavedMsg, setContactSavedMsg] = useState<string | null>(null);
  const [contactError, setContactError] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwSaving, setPwSaving] = useState(false);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);
  const [pwError, setPwError] = useState<string | null>(null);

  const [emailAlerts, setEmailAlerts] = useState(true);
  const [assignmentAlerts, setAssignmentAlerts] = useState(true);
  const [classAlerts, setClassAlerts] = useState(true);
  const [prefsSaved, setPrefsSaved] = useState(false);

  useEffect(() => {
    api
      .getStudentProfile()
      .then((p) => {
        if (p) {
          setPhone(p.phone || "");
          setEmergencyContact(p.emergencyContact || "");
          setAddress(p.address || "");
        }
      })
      .catch(() => {});

    try {
      const savedPrefs = localStorage.getItem("scholaris_student_notif_prefs");
      if (savedPrefs) {
        const parsed = JSON.parse(savedPrefs);
        setEmailAlerts(parsed.emailAlerts ?? true);
        setAssignmentAlerts(parsed.assignmentAlerts ?? true);
        setClassAlerts(parsed.classAlerts ?? true);
      }
    } catch {}
  }, []);

  const handleSaveContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactError(null);
    setContactSavedMsg(null);
    setContactSaving(true);
    try {
      await api.updateStudentProfile({ phone, emergencyContact, address });
      setContactSavedMsg("Contact details updated in database.");
      setTimeout(() => setContactSavedMsg(null), 3500);
    } catch (err: any) {
      setContactError(err.message || "Failed to update contact details.");
    } finally {
      setContactSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    setPwSuccess(null);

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
      setPwSuccess("Password updated successfully! Use your new password next time you sign in.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => setPwSuccess(null), 5000);
    } catch (err: any) {
      setPwError(err.message || "Could not change password.");
    } finally {
      setPwSaving(false);
    }
  };

  const handleSavePrefs = () => {
    try {
      localStorage.setItem(
        "scholaris_student_notif_prefs",
        JSON.stringify({ emailAlerts, assignmentAlerts, classAlerts })
      );
    } catch {}
    setPrefsSaved(true);
    setTimeout(() => setPrefsSaved(false), 2500);
  };

  return (
    <div className="w-full mx-auto space-y-6 pb-12 animate-in fade-in duration-300">
      <div className="pb-4 border-b border-slate-200">
        <h1 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Settings className="w-5 h-5 text-brand-dark" />
          Account Security & Preferences
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Update your portal password, emergency contact numbers, and academic notification preferences
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Password Change Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <KeyRound className="w-4 h-4 text-brand-dark" />
            <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Change Account Password</h2>
          </div>

          {pwError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{pwError}</span>
            </div>
          )}
          {pwSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{pwSuccess}</span>
            </div>
          )}

          <form onSubmit={handleChangePassword} className="space-y-3.5 text-xs">
            <div className="space-y-1">
              <label className="block font-bold text-slate-700">Current Password</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                className="w-full px-3.5 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-dark/20 focus:border-brand-dark"
              />
            </div>

            <div className="space-y-1">
              <label className="block font-bold text-slate-700">New Password (min 6 characters)</label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Create strong new password"
                className="w-full px-3.5 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-dark/20 focus:border-brand-dark"
              />
            </div>

            <div className="space-y-1">
              <label className="block font-bold text-slate-700">Confirm New Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full px-3.5 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-dark/20 focus:border-brand-dark"
              />
            </div>

            <button
              type="submit"
              disabled={pwSaving}
              className="w-full py-2.5 bg-brand-dark hover:bg-slate-800 text-white rounded-xl font-bold flex items-center justify-center gap-1.5 shadow-xs disabled:opacity-60 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{pwSaving ? "Updating Password..." : "Update Password"}</span>
            </button>
          </form>
        </div>

        {/* Contact Info Update Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Phone className="w-4 h-4 text-brand-dark" />
            <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Update Contact Information</h2>
          </div>

          {contactError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{contactError}</span>
            </div>
          )}
          {contactSavedMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{contactSavedMsg}</span>
            </div>
          )}

          <form onSubmit={handleSaveContact} className="space-y-3.5 text-xs">
            <div className="space-y-1">
              <label className="block font-bold text-slate-700">Mobile Phone Number</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 01711000000"
                className="w-full px-3.5 py-2 border border-slate-200 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-brand-dark/20 focus:border-brand-dark"
              />
            </div>

            <div className="space-y-1">
              <label className="block font-bold text-slate-700">Emergency Guardian Phone</label>
              <input
                type="text"
                value={emergencyContact}
                onChange={(e) => setEmergencyContact(e.target.value)}
                placeholder="e.g. 01819000000"
                className="w-full px-3.5 py-2 border border-slate-200 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-brand-dark/20 focus:border-brand-dark"
              />
            </div>

            <div className="space-y-1">
              <label className="block font-bold text-slate-700">Present Residential Address</label>
              <textarea
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Enter residential address..."
                className="w-full px-3.5 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-dark/20 focus:border-brand-dark"
              />
            </div>

            <button
              type="submit"
              disabled={contactSaving}
              className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-bold flex items-center justify-center gap-1.5 shadow-xs disabled:opacity-60 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{contactSaving ? "Saving..." : "Save Contact Particulars"}</span>
            </button>
          </form>
        </div>
      </div>

      {/* Notification Preferences */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-brand-dark" />
            <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Academic Notification Preferences</h2>
          </div>
          <button
            type="button"
            onClick={handleSavePrefs}
            className="px-3.5 py-1.5 bg-brand-dark hover:bg-slate-800 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            {prefsSaved ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Save className="w-3.5 h-3.5" />}
            <span>{prefsSaved ? "Preferences Saved" : "Save Preferences"}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <label className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
            <div>
              <p className="font-bold text-slate-900">Notice & Result Emails</p>
              <p className="text-[11px] text-slate-500 mt-0.5">Notify when grades or notices publish</p>
            </div>
            <input
              type="checkbox"
              checked={emailAlerts}
              onChange={(e) => setEmailAlerts(e.target.checked)}
              className="w-4 h-4"
            />
          </label>

          <label className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
            <div>
              <p className="font-bold text-slate-900">Assignment Deadlines</p>
              <p className="text-[11px] text-slate-500 mt-0.5">Reminders 24h before submission due date</p>
            </div>
            <input
              type="checkbox"
              checked={assignmentAlerts}
              onChange={(e) => setAssignmentAlerts(e.target.checked)}
              className="w-4 h-4"
            />
          </label>

          <label className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
            <div>
              <p className="font-bold text-slate-900">Class Schedule Changes</p>
              <p className="text-[11px] text-slate-500 mt-0.5">Alerts on reschedules or slot updates</p>
            </div>
            <input
              type="checkbox"
              checked={classAlerts}
              onChange={(e) => setClassAlerts(e.target.checked)}
              className="w-4 h-4"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
