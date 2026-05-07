"use client";

import { Eye, EyeOff, Loader2, MessageCircle, PencilLine } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminApprovalQueue } from "@/components/admin-approval-queue";
import { ProfileEditor } from "@/components/profile-editor";
import { StatusBanner } from "@/components/status-banner";
import { useAuth } from "@/lib/auth";
import {
  getConnectionsForUser,
  getGreenrainProfile,
  getMentorProfile,
  getUser,
  updateConnectionStatus,
  updateGreenrainProfile,
  updateMentorProfile
} from "@/lib/firestore";
import { contactMethodLabels, helpTopicLabels } from "@/lib/labels";
import type { ConnectionStatus, ConnectionWithId, GreenrainProfile, MentorProfile, UserRecord } from "@/lib/types";

export default function DashboardPage() {
  const { firebaseUser, userRecord, loading, signInWithGoogle, refreshUserRecord } = useAuth();
  const [greenrainProfile, setGreenrainProfile] = useState<GreenrainProfile | null>(null);
  const [mentorProfile, setMentorProfile] = useState<MentorProfile | null>(null);
  const [connections, setConnections] = useState<ConnectionWithId[]>([]);
  const [connectedUsers, setConnectedUsers] = useState<Record<string, UserRecord>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    if (!firebaseUser) {
      return;
    }

    setBusy(true);
    setError("");

    try {
      const [greenrain, mentor] = await Promise.all([
        getGreenrainProfile(firebaseUser.uid).catch(() => null),
        getMentorProfile(firebaseUser.uid).catch(() => null)
      ]);

      setGreenrainProfile(greenrain);
      setMentorProfile(mentor);

      if (userRecord?.role && userRecord.role !== "pending" && userRecord.role !== "admin") {
        const userConnections = await getConnectionsForUser(firebaseUser.uid);
        setConnections(userConnections);

        const acceptedPartners = userConnections.filter((connection) => connection.status === "accepted");
        const partnerRecords = await Promise.all(
          acceptedPartners.map(async (connection) => {
            const otherUid = connection.greenrainId === firebaseUser.uid ? connection.mentorId : connection.greenrainId;
            const partner = await getUser(otherUid).catch(() => null);
            return partner ? ([otherUid, partner] as const) : null;
          })
        );

        setConnectedUsers(
          Object.fromEntries(partnerRecords.filter((record): record is readonly [string, UserRecord] => Boolean(record)))
        );
      }
    } catch (caughtError) {
      console.error(caughtError);
      setError("Dashboard data could not load yet.");
    } finally {
      setBusy(false);
    }
  }, [firebaseUser, userRecord?.role]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const activeProfile = useMemo(() => {
    if (userRecord?.role === "greenrain") {
      return greenrainProfile;
    }

    if (userRecord?.role === "mentor") {
      return mentorProfile;
    }

    return greenrainProfile ?? mentorProfile;
  }, [greenrainProfile, mentorProfile, userRecord?.role]);

  const isAdmin = userRecord?.role === "admin";
  const editableProfile = greenrainProfile ?? mentorProfile;
  const editableProfileRole = greenrainProfile ? "greenrain" : mentorProfile ? "mentor" : null;

  async function toggleProfileVisibility() {
    if (!firebaseUser || !userRecord || !activeProfile) {
      return;
    }

    setBusy(true);
    const nextVisibility = !activeProfile.isPublic;

    try {
      if (userRecord.role === "greenrain") {
        await updateGreenrainProfile(firebaseUser.uid, { isPublic: nextVisibility });
      } else if (userRecord.role === "mentor") {
        await updateMentorProfile(firebaseUser.uid, { isPublic: nextVisibility });
      }

      await loadDashboard();
      await refreshUserRecord();
    } catch (caughtError) {
      console.error(caughtError);
      setError("Visibility could not be updated.");
    } finally {
      setBusy(false);
    }
  }

  async function respondToConnection(connectionId: string, status: ConnectionStatus) {
    setBusy(true);
    setError("");

    try {
      await updateConnectionStatus(connectionId, status);
      await loadDashboard();
    } catch (caughtError) {
      console.error(caughtError);
      setError("Connection status could not be updated.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <div className="page-shell text-stone-600">Loading dashboard...</div>;
  }

  if (!firebaseUser) {
    return (
      <div className="page-shell">
        <section className="max-w-xl rounded-lg border border-warm-line bg-white p-6 shadow-soft">
          <h1 className="section-title">Your dashboard</h1>
          <p className="mt-3 text-sm leading-6 text-stone-600">Sign in to manage your profile and requests.</p>
          <button className="btn-primary mt-5" type="button" onClick={signInWithGoogle}>
            Sign in with Google
          </button>
        </section>
      </div>
    );
  }

  if (userRecord?.role === "blocked") {
    return (
      <div className="page-shell">
        <div className="mb-6">
          <p className="category-tag mb-4 w-fit">My space</p>
          <h1 className="section-title">Dashboard</h1>
        </div>

        <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
          <StatusBanner role={userRecord.role} />
          <section className="rounded-lg border border-warm-line bg-white p-5 shadow-soft">
            <h2 className="text-lg font-bold text-warm-ink">Account restricted</h2>
            <p className="mt-2 text-sm leading-6 text-stone-600">This account cannot access the directory or publish a profile.</p>
          </section>
        </div>
      </div>
    );
  }

  if (isAdmin) {
    return (
      <div className="page-shell">
        <div className="mb-6">
          <p className="category-tag mb-4 w-fit">Church admin</p>
          <h1 className="section-title">Admin dashboard</h1>
        </div>

        <div className="space-y-5">
          {userRecord ? <StatusBanner role={userRecord.role} /> : null}
          <AdminApprovalQueue />
        </div>
      </div>
    );
  }

  return (
    <div className="page-shell">
      <div className="mb-6">
        <p className="category-tag mb-4 w-fit">My space</p>
        <h1 className="section-title">Dashboard</h1>
      </div>

      <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
        <aside className="space-y-4">
          {userRecord ? <StatusBanner role={userRecord.role} /> : null}

          <section className="rounded-lg border border-warm-line bg-white p-5 shadow-soft">
            <h2 className="text-lg font-bold text-warm-ink">Profile</h2>
            {activeProfile ? (
              <div className="mt-4 space-y-4">
                <div>
                  <p className="text-xl font-bold text-warm-ink">{activeProfile.name}</p>
                  <p className="mt-1 text-sm leading-6 text-stone-600">{activeProfile.bio}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {("helpNeeded" in activeProfile ? activeProfile.helpNeeded : activeProfile.canHelp).map((topic) => (
                    <span className="chip" key={topic}>
                      {helpTopicLabels[topic]}
                    </span>
                  ))}
                </div>
                <button
                  className="btn-secondary w-full justify-center"
                  type="button"
                  disabled={busy || userRecord?.role !== "greenrain" && userRecord?.role !== "mentor"}
                  onClick={toggleProfileVisibility}
                >
                  {activeProfile.isPublic ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  {activeProfile.isPublic ? "Make private" : "Make public"}
                </button>
              </div>
            ) : (
              <div className="mt-4 rounded-md border border-dashed border-warm-line bg-stone-50 p-4">
                <p className="text-sm leading-6 text-stone-600">Create your profile before admin approval.</p>
                <Link href="/onboarding" className="btn-primary mt-4">
                  <PencilLine className="h-4 w-4" />
                  Start onboarding
                </Link>
              </div>
            )}
          </section>

          {firebaseUser && editableProfile && editableProfileRole ? (
            <ProfileEditor uid={firebaseUser.uid} role={editableProfileRole} profile={editableProfile} onSaved={loadDashboard} />
          ) : null}
        </aside>

        <section className="rounded-lg border border-warm-line bg-white p-5 shadow-soft">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-warm-ink">Connections</h2>
              <p className="mt-1 text-sm text-stone-600">Accepted connections can see preferred contact methods.</p>
            </div>
            {busy ? <Loader2 className="h-5 w-5 animate-spin text-forest" /> : null}
          </div>

          {error ? <div className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div> : null}

          <div className="mt-5 space-y-3">
            {connections.length ? (
              connections.map((connection) => {
                const otherUid = connection.greenrainId === firebaseUser.uid ? connection.mentorId : connection.greenrainId;
                const partner = connectedUsers[otherUid];
                const canRespond = connection.status === "requested" && connection.initiatedBy !== firebaseUser.uid;

                return (
                  <article className="rounded-lg border border-warm-line p-4" key={connection.id}>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="font-semibold text-warm-ink">
                          {partner?.displayName ?? "Connection with " + otherUid.slice(0, 8) + "..."}
                        </p>
                        <p className="mt-1 text-sm text-stone-600">Status: {connection.status}</p>
                        {connection.introMessage ? (
                          <p className="mt-2 text-sm leading-6 text-stone-600">{connection.introMessage}</p>
                        ) : null}
                        {partner && connection.status === "accepted" ? (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {partner.preferredContact.map((method) => (
                              <span className="chip" key={method}>
                                {contactMethodLabels[method]}
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </div>
                      {canRespond ? (
                        <div className="flex gap-2">
                          <button
                            className="btn-primary"
                            type="button"
                            disabled={busy}
                            onClick={() => respondToConnection(connection.id, "accepted")}
                          >
                            Accept
                          </button>
                          <button
                            className="btn-secondary"
                            type="button"
                            disabled={busy}
                            onClick={() => respondToConnection(connection.id, "declined")}
                          >
                            Decline
                          </button>
                        </div>
                      ) : (
                        <MessageCircle className="h-5 w-5 text-forest" />
                      )}
                    </div>
                  </article>
                );
              })
            ) : (
              <div className="rounded-lg border border-dashed border-warm-line bg-stone-50 p-8 text-center">
                <h3 className="font-semibold text-warm-ink">No connections yet</h3>
                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-stone-600">
                  Browse the directory and request a connection when you find a good fit.
                </p>
                <Link href="/" className="btn-secondary mt-4">
                  Browse directory
                </Link>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
