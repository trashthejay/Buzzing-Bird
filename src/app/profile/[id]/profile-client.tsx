"use client";

import { ArrowLeft, Ban, CheckCircle2, ExternalLink, Loader2, Lock, Send, Trash2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/lib/auth";
import { ProfileEditor } from "@/components/profile-editor";
import {
  blockUser,
  createConnection,
  getConnectionsForUser,
  getGreenrainProfile,
  getMentorProfile,
  getUser,
  removeUser
} from "@/lib/firestore";
import { contactMethodLabels, degreeLabels, helpTopicLabels, titleCase, visaStatusLabels } from "@/lib/labels";
import type {
  ApprovedProfile,
  ConnectionWithId,
  GreenrainProfileWithId,
  MentorProfileWithId,
  ProfileRole,
  UserRecord
} from "@/lib/types";

function profileHeading(profile: ApprovedProfile) {
  if (profile.role === "mentor") {
    return profile.jobTitle + " at " + profile.company;
  }

  return degreeLabels[profile.degree] + " in " + profile.major;
}

function roleFromSearchParam(value: string | null): ProfileRole | null {
  return value === "mentor" || value === "greenrain" ? value : null;
}

function profileIdFromPath(pathname: string, fallbackId: string) {
  if (fallbackId !== "__profile__") {
    return fallbackId;
  }

  const lastPathPart = pathname.split("/").filter(Boolean).pop();
  return lastPathPart ? decodeURIComponent(lastPathPart) : fallbackId;
}

export function ProfileClient({ id }: { id: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const profileId = profileIdFromPath(pathname, id);
  const requestedRole = roleFromSearchParam(searchParams.get("role"));
  const { firebaseUser, userRecord, loading, signInWithGoogle } = useAuth();
  const [profile, setProfile] = useState<ApprovedProfile | null>(null);
  const [connections, setConnections] = useState<ConnectionWithId[]>([]);
  const [connectedUser, setConnectedUser] = useState<UserRecord | null>(null);
  const [introMessage, setIntroMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [adminMessage, setAdminMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      if (loading) {
        return;
      }

      if (!firebaseUser || !userRecord || userRecord.role === "blocked") {
        setProfile(null);
        setBusy(false);
        return;
      }

      setBusy(true);
      setError("");
      setProfile(null);

      try {
        if (requestedRole !== "mentor") {
          const greenrain = await getGreenrainProfile(profileId).catch(() => null);

          if (!active) {
            return;
          }

          if (greenrain) {
            setProfile({ ...greenrain, id: profileId, role: "greenrain" } as GreenrainProfileWithId);
            return;
          }
        }

        if (requestedRole !== "greenrain") {
          const mentor = await getMentorProfile(profileId).catch(() => null);

          if (mentor && active) {
            setProfile({ ...mentor, id: profileId, role: "mentor" } as MentorProfileWithId);
          }
        }
      } catch (caughtError) {
        console.error(caughtError);
        if (active) {
          setError("This profile could not be loaded.");
        }
      } finally {
        if (active) {
          setBusy(false);
        }
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, [firebaseUser, loading, profileId, requestedRole, userRecord]);

  useEffect(() => {
    if (loading || !firebaseUser || !userRecord || userRecord.role === "pending" || userRecord.role === "blocked") {
      setConnections([]);
      setConnectedUser(null);
      return;
    }

    if (userRecord.role === "admin") {
      getUser(profileId)
        .then(setConnectedUser)
        .catch((caughtError) => {
          console.error(caughtError);
          setConnectedUser(null);
        });
      return;
    }

    getConnectionsForUser(firebaseUser.uid)
      .then(async (userConnections) => {
        setConnections(userConnections);

        const accepted = userConnections.find(
          (connection) =>
            connection.status === "accepted" &&
            (connection.greenrainId === profileId || connection.mentorId === profileId)
        );

        if (accepted) {
          const record = await getUser(profileId).catch(() => null);
          setConnectedUser(record);
        } else {
          setConnectedUser(null);
        }
      })
      .catch((caughtError) => {
        console.error(caughtError);
      });
  }, [firebaseUser, loading, profileId, userRecord]);

  const connection = useMemo(() => {
    return connections.find((item) => item.greenrainId === profileId || item.mentorId === profileId) ?? null;
  }, [connections, profileId]);

  const isOwnProfile = Boolean(firebaseUser && profile && firebaseUser.uid === profile.id);

  async function reloadProfileAfterEdit() {
    if (!profile) {
      return;
    }

    if (profile.role === "greenrain") {
      const nextProfile = await getGreenrainProfile(profile.id);
      if (nextProfile) {
        setProfile({ ...nextProfile, id: profile.id, role: "greenrain" } as GreenrainProfileWithId);
      }
    } else {
      const nextProfile = await getMentorProfile(profile.id);
      if (nextProfile) {
        setProfile({ ...nextProfile, id: profile.id, role: "mentor" } as MentorProfileWithId);
      }
    }
  }

  const canRequestConnection = useMemo(() => {
    if (!firebaseUser || !userRecord || !profile) {
      return false;
    }

    if (firebaseUser.uid === profile.id || userRecord.role !== "greenrain" && userRecord.role !== "mentor") {
      return false;
    }

    return userRecord.role !== profile.role && !connection;
  }, [connection, firebaseUser, profile, userRecord]);

  async function requestConnection() {
    if (!firebaseUser || !userRecord || !profile) {
      return;
    }

    setBusy(true);
    setError("");

    const greenrainId = userRecord.role === "greenrain" ? firebaseUser.uid : profile.id;
    const mentorId = userRecord.role === "mentor" ? firebaseUser.uid : profile.id;

    try {
      await createConnection({
        greenrainId,
        mentorId,
        initiatedBy: firebaseUser.uid,
        introMessage
      });

      const nextConnections = await getConnectionsForUser(firebaseUser.uid);
      setConnections(nextConnections);
      setIntroMessage("");
    } catch (caughtError) {
      console.error(caughtError);
      setError("The connection request could not be sent.");
    } finally {
      setBusy(false);
    }
  }

  async function blockProfileOwner() {
    if (!profile || userRecord?.role !== "admin") {
      return;
    }

    const confirmed = window.confirm("Block this account and hide its profile from the directory?");

    if (!confirmed) {
      return;
    }

    setBusy(true);
    setError("");
    setAdminMessage("");

    try {
      await blockUser(profile.id);
      setProfile({ ...profile, isPublic: false });
      setAdminMessage(profile.name + " was blocked and removed from public listings.");
    } catch (caughtError) {
      console.error(caughtError);
      setError("This account could not be blocked.");
    } finally {
      setBusy(false);
    }
  }

  async function removeProfileOwner() {
    if (!profile || userRecord?.role !== "admin") {
      return;
    }

    const confirmed = window.confirm("Remove this account, profile, and connections from Buzzing Bird?");

    if (!confirmed) {
      return;
    }

    setBusy(true);
    setError("");
    setAdminMessage("");

    try {
      await removeUser(profile.id);
      router.push("/dashboard");
    } catch (caughtError) {
      console.error(caughtError);
      setError("This account could not be removed.");
      setBusy(false);
    }
  }

  if (loading || busy) {
    return (
      <div className="page-shell flex items-center gap-2 text-stone-600">
        <Loader2 className="h-4 w-4 animate-spin text-forest" />
        Loading profile...
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="page-shell">
        <section className="max-w-xl rounded-lg border border-warm-line bg-white p-6 shadow-soft">
          <h1 className="section-title">Sign in to view profiles</h1>
          <p className="mt-3 text-sm leading-6 text-stone-600">
            Buzzing Bird profiles are visible only inside the approved church community.
          </p>
          <button className="btn-primary mt-5" type="button" onClick={signInWithGoogle}>
            Sign in with Google
          </button>
        </section>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="page-shell">
        <Link href="/" className="btn-secondary mb-5">
          <ArrowLeft className="h-4 w-4" />
          Back to directory
        </Link>
        <section className="rounded-lg border border-warm-line bg-white p-6 shadow-soft">
          <h1 className="section-title">Profile unavailable</h1>
          <p className="mt-3 text-sm leading-6 text-stone-600">
            {error || "This profile may be private, pending approval, or no longer available."}
          </p>
        </section>
      </div>
    );
  }

  return (
    <div className="page-shell">
      <Link href="/" className="btn-secondary mb-5">
        <ArrowLeft className="h-4 w-4" />
        Back to directory
      </Link>

      <section className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <article className="rounded-lg border border-warm-line bg-white p-6 shadow-soft">
          <p className="category-tag w-fit">{profile.role === "mentor" ? "Mentor" : "Greenrain member"}</p>
          <h1 className="mt-4 text-3xl font-bold text-warm-ink sm:text-4xl">{profile.name}</h1>
          <p className="mt-2 text-base font-medium text-stone-700">{profileHeading(profile)}</p>
          <p className="mt-5 text-sm leading-7 text-stone-600">{profile.bio}</p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {profile.role === "mentor" ? (
              <>
                <InfoBlock label="Industry" values={profile.industry} />
                <InfoBlock label="Expertise" values={profile.expertise} />
                <InfoBlock label="Can help with" values={profile.canHelp.map((topic) => helpTopicLabels[topic])} />
                <InfoBlock label="Experience" values={[profile.yearsExperience + " years"]} />
              </>
            ) : (
              <>
                <InfoBlock label="Career interests" values={profile.careerInterests} />
                <InfoBlock label="Help needed" values={profile.helpNeeded.map((topic) => helpTopicLabels[topic])} />
                <InfoBlock label="Visa status" values={[visaStatusLabels[profile.visaStatus]]} />
                <InfoBlock label="Keywords" values={profile.keywords.map(titleCase)} />
              </>
            )}
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            {profile.linkedinUrl ? (
              <a className="btn-secondary" href={profile.linkedinUrl} target="_blank" rel="noreferrer">
                LinkedIn
                <ExternalLink className="h-4 w-4" />
              </a>
            ) : null}
            {profile.role === "greenrain" && profile.resumeUrl ? (
              <a className="btn-secondary" href={profile.resumeUrl} target="_blank" rel="noreferrer">
                Resume
                <ExternalLink className="h-4 w-4" />
              </a>
            ) : null}
          </div>
        </article>

        <aside className="space-y-4">
          {isOwnProfile ? (
            <ProfileEditor uid={profile.id} role={profile.role} profile={profile} onSaved={reloadProfileAfterEdit} />
          ) : null}

          {userRecord?.role === "admin" ? (
            <section className="rounded-lg border border-warm-line bg-white p-5 shadow-soft">
              <h2 className="text-lg font-bold text-warm-ink">Admin actions</h2>
              <p className="mt-2 text-sm leading-6 text-stone-600">Block hides the profile and revokes directory access. Remove deletes app data for this account.</p>
              {adminMessage ? <div className="mt-4 rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-800">{adminMessage}</div> : null}
              {error ? <div className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div> : null}
              <div className="mt-4 grid gap-2">
                <button className="btn-danger justify-center" type="button" onClick={blockProfileOwner}>
                  <Ban className="h-4 w-4" />
                  Block
                </button>
                <button className="btn-danger justify-center" type="button" onClick={removeProfileOwner}>
                  <Trash2 className="h-4 w-4" />
                  Remove
                </button>
              </div>
            </section>
          ) : null}

          <section className="rounded-lg border border-warm-line bg-white p-5 shadow-soft">
            <h2 className="text-lg font-bold text-warm-ink">Connection</h2>
            {connection ? (
              <div className="mt-4 rounded-md border border-warm-line bg-stone-50 p-4">
                <p className="flex items-center gap-2 font-semibold text-warm-ink">
                  <CheckCircle2 className="h-4 w-4 text-forest" />
                  {connection.status}
                </p>
                <p className="mt-2 text-sm leading-6 text-stone-600">
                  {connection.status === "accepted"
                    ? "Contact preferences are available below."
                    : "You will see contact preferences after this request is accepted."}
                </p>
              </div>
            ) : canRequestConnection ? (
              <div className="mt-4 space-y-3">
                <label className="block">
                  <span className="field-label">Intro message</span>
                  <textarea
                    className="field-input min-h-28"
                    value={introMessage}
                    onChange={(event) => setIntroMessage(event.target.value)}
                    placeholder="Share why you would like to connect."
                  />
                </label>
                <button className="btn-primary w-full justify-center" type="button" onClick={requestConnection}>
                  <Send className="h-4 w-4" />
                  Request connection
                </button>
              </div>
            ) : (
              <div className="mt-4 rounded-md border border-warm-line bg-stone-50 p-4 text-sm leading-6 text-stone-600">
                <Lock className="mb-2 h-5 w-5 text-forest" />
                You can request connections only between Greenrain members and mentors.
              </div>
            )}
          </section>

          <section className="rounded-lg border border-warm-line bg-white p-5 shadow-soft">
            <h2 className="text-lg font-bold text-warm-ink">Contact preferences</h2>
            {connectedUser ? (
              <div className="mt-4 space-y-3">
                <div className="flex flex-wrap gap-2">
                  {connectedUser.preferredContact.map((method) => (
                    <span className="chip" key={method}>
                      {contactMethodLabels[method]}
                    </span>
                  ))}
                </div>
                <ContactLine label="Email" value={connectedUser.email} />
                <ContactLine label="Phone" value={connectedUser.phone} />
                {profile.linkedinUrl ? <ContactLine label="LinkedIn" value={profile.linkedinUrl} /> : null}
              </div>
            ) : (
              <p className="mt-3 text-sm leading-6 text-stone-600">
                Contact details are hidden until both people have an accepted connection.
              </p>
            )}
          </section>
        </aside>
      </section>
    </div>
  );
}

function InfoBlock({ label, values }: { label: string; values: string[] }) {
  const cleanValues = values.filter(Boolean);

  return (
    <div className="rounded-lg border border-warm-line bg-stone-50 p-4">
      <h2 className="text-sm font-bold uppercase tracking-wide text-stone-500">{label}</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {cleanValues.length ? (
          cleanValues.map((value) => (
            <span className="chip bg-white" key={value}>
              {value}
            </span>
          ))
        ) : (
          <span className="text-sm text-stone-500">Not listed yet</span>
        )}
      </div>
    </div>
  );
}

function ContactLine({ label, value }: { label: string; value?: string }) {
  if (!value) {
    return null;
  }

  return (
    <p className="text-sm leading-6 text-stone-700">
      <span className="font-semibold text-warm-ink">{label}:</span> {value}
    </p>
  );
}
