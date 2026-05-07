"use client";

import { Check, Loader2, ShieldAlert, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { deleteDoc, doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { useAuth } from "@/lib/auth";
import { db } from "@/lib/firebase";
import { getGreenrainProfile, getMentorProfile, getPendingUsers } from "@/lib/firestore";
import { emailTemplateIds, sendBuzzingBirdEmail } from "@/lib/email";
import type { GreenrainProfile, MentorProfile, ProfileRole, UserRecord } from "@/lib/types";

interface PendingUser extends UserRecord {
  id: string;
  greenrainProfile: GreenrainProfile | null;
  mentorProfile: MentorProfile | null;
}

interface AdminApprovalQueueProps {
  showAccessDenied?: boolean;
}

export function AdminApprovalQueue({ showAccessDenied = false }: AdminApprovalQueueProps) {
  const { firebaseUser, userRecord, loading } = useAuth();
  const [pendingUsers, setPendingUsers] = useState<PendingUser[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadPendingUsers = useCallback(async () => {
    if (!firebaseUser || userRecord?.role !== "admin") {
      return;
    }

    setBusy(true);
    setError("");

    try {
      const users = await getPendingUsers();
      const withProfiles = await Promise.all(
        users.map(async (pendingUser) => {
          const [greenrainProfile, mentorProfile] = await Promise.all([
            getGreenrainProfile(pendingUser.id).catch(() => null),
            getMentorProfile(pendingUser.id).catch(() => null)
          ]);

          return { ...pendingUser, greenrainProfile, mentorProfile };
        })
      );

      setPendingUsers(withProfiles);
    } catch (caughtError) {
      console.error(caughtError);
      setError("Pending users could not be loaded. Check that your account role is admin.");
    } finally {
      setBusy(false);
    }
  }, [firebaseUser, userRecord?.role]);

  useEffect(() => {
    loadPendingUsers();
  }, [loadPendingUsers]);

  async function approveUser(uid: string, role: ProfileRole, email: string, displayName: string) {
    if (!firebaseUser) {
      return;
    }

    setBusy(true);
    setMessage("");
    setError("");

    try {
      await updateDoc(doc(db, "users", uid), {
        role,
        approvedAt: serverTimestamp(),
        approvedBy: firebaseUser.uid,
        updatedAt: serverTimestamp()
      });

      const profileCollection = role === "greenrain" ? "greenrain_profiles" : "mentor_profiles";
      await updateDoc(doc(db, profileCollection, uid), {
        isPublic: true,
        updatedAt: serverTimestamp()
      });

      await sendBuzzingBirdEmail(emailTemplateIds.approval, {
        to_email: email,
        to_name: displayName,
        role
      });

      setMessage((displayName || "User") + " was approved as " + role + ".");
      await loadPendingUsers();
    } catch (caughtError) {
      console.error(caughtError);
      setError("Approval could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  async function rejectUser(uid: string, email: string, displayName: string) {
    const confirmed = window.confirm("Reject this signup and remove its draft profile?");

    if (!confirmed) {
      return;
    }

    setBusy(true);
    setMessage("");
    setError("");

    try {
      await Promise.all([
        deleteDoc(doc(db, "greenrain_profiles", uid)).catch(() => undefined),
        deleteDoc(doc(db, "mentor_profiles", uid)).catch(() => undefined),
        deleteDoc(doc(db, "users", uid))
      ]);

      await sendBuzzingBirdEmail(emailTemplateIds.rejection, {
        to_email: email,
        to_name: displayName
      });

      setMessage((displayName || "User") + " was rejected and removed from the queue.");
      await loadPendingUsers();
    } catch (caughtError) {
      console.error(caughtError);
      setError("Rejection could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <div className="text-stone-600">Checking admin access...</div>;
  }

  if (!firebaseUser || userRecord?.role !== "admin") {
    if (!showAccessDenied) {
      return null;
    }

    return (
      <section className="max-w-xl rounded-lg border border-warm-line bg-white p-6 shadow-soft">
        <ShieldAlert className="h-9 w-9 text-forest" />
        <h1 className="mt-4 section-title">Admin access required</h1>
        <p className="mt-3 text-sm leading-6 text-stone-600">Only church admins can approve Buzzing Bird signups.</p>
      </section>
    );
  }

  return (
    <>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="category-tag mb-4 w-fit">Church admin</p>
          <h2 className="section-title">Approval queue</h2>
          <p className="mt-2 text-sm text-stone-600">Review pending students and mentors before their profiles go live.</p>
        </div>
        <button className="btn-secondary" type="button" disabled={busy} onClick={loadPendingUsers}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Refresh
        </button>
      </div>

      {message ? <div className="mb-4 rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-800">{message}</div> : null}
      {error ? <div className="mb-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div> : null}

      {pendingUsers.length ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {pendingUsers.map((pendingUser) => (
            <article className="idea-card" key={pendingUser.id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="category-tag w-fit">
                    {pendingUser.greenrainProfile ? "Greenrain student" : pendingUser.mentorProfile ? "Mentor draft" : "No profile"}
                  </p>
                  <h3 className="mt-4 text-xl font-bold text-warm-ink">{pendingUser.displayName || pendingUser.email}</h3>
                  <p className="mt-1 text-sm text-stone-600">{pendingUser.email}</p>
                </div>
              </div>

              <div className="mt-4 rounded-md border border-warm-line bg-stone-50 p-4 text-sm leading-6 text-stone-600">
                {pendingUser.greenrainProfile ? (
                  <>
                    <p className="font-semibold text-warm-ink">
                      {pendingUser.greenrainProfile.major} at {pendingUser.greenrainProfile.university}
                    </p>
                    <p className="mt-2">{pendingUser.greenrainProfile.bio}</p>
                  </>
                ) : pendingUser.mentorProfile ? (
                  <>
                    <p className="font-semibold text-warm-ink">
                      {pendingUser.mentorProfile.jobTitle} at {pendingUser.mentorProfile.company}
                    </p>
                    <p className="mt-2">{pendingUser.mentorProfile.bio}</p>
                  </>
                ) : (
                  <p>This user has not completed onboarding yet.</p>
                )}
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                <button
                  className="btn-primary"
                  type="button"
                  disabled={busy || !pendingUser.greenrainProfile}
                  onClick={() => approveUser(pendingUser.id, "greenrain", pendingUser.email, pendingUser.displayName)}
                >
                  <Check className="h-4 w-4" />
                  Approve Student
                </button>
                <button
                  className="btn-primary"
                  type="button"
                  disabled={busy || !pendingUser.mentorProfile}
                  onClick={() => approveUser(pendingUser.id, "mentor", pendingUser.email, pendingUser.displayName)}
                >
                  <Check className="h-4 w-4" />
                  Approve Mentor
                </button>
                <button
                  className="btn-danger"
                  type="button"
                  disabled={busy}
                  onClick={() => rejectUser(pendingUser.id, pendingUser.email, pendingUser.displayName)}
                >
                  <Trash2 className="h-4 w-4" />
                  Reject
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <section className="rounded-lg border border-dashed border-warm-line bg-white p-8 text-center shadow-soft">
          <h2 className="text-lg font-bold text-warm-ink">No pending users</h2>
          <p className="mt-2 text-sm text-stone-600">New signups will appear here after onboarding.</p>
        </section>
      )}
    </>
  );
}
