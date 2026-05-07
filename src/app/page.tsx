"use client";

import { LogIn, Search, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ProfileCard } from "@/components/profile-card";
import { StatusBanner } from "@/components/status-banner";
import { useAuth } from "@/lib/auth";
import { getAllApprovedProfiles } from "@/lib/firestore";
import type { ApprovedProfile, ProfileRole } from "@/lib/types";

const emptyProfiles: Record<ProfileRole, ApprovedProfile[]> = {
  mentor: [],
  greenrain: []
};

const directoryRoles: ProfileRole[] = ["mentor", "greenrain"];

export default function DirectoryPage() {
  const { firebaseUser, userRecord, loading } = useAuth();
  const [activeRole, setActiveRole] = useState<ProfileRole>("mentor");
  const [search, setSearch] = useState("");
  const [profilesByRole, setProfilesByRole] = useState<Record<ProfileRole, ApprovedProfile[]>>(emptyProfiles);
  const [loadingProfiles, setLoadingProfiles] = useState(false);
  const [error, setError] = useState("");
  const currentRole = userRecord?.role;

  useEffect(() => {
    if (!currentRole || currentRole === "pending" || currentRole === "blocked") {
      setProfilesByRole(emptyProfiles);
      return;
    }

    setLoadingProfiles(true);
    setError("");

    Promise.all([getAllApprovedProfiles("mentor"), getAllApprovedProfiles("greenrain")])
      .then(([mentorProfiles, greenrainProfiles]) => {
        setProfilesByRole({ mentor: mentorProfiles, greenrain: greenrainProfiles });
      })
      .catch((caughtError) => {
        console.error(caughtError);
        setError("The directory could not load yet. Check Firebase setup and security rules.");
      })
      .finally(() => setLoadingProfiles(false));
  }, [currentRole]);

  const profiles = profilesByRole[activeRole];
  const profileCounts = {
    mentor: profilesByRole.mentor.length,
    greenrain: profilesByRole.greenrain.length
  };

  const filteredProfiles = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) {
      return profiles;
    }

    return profiles.filter((profile) => {
      const searchableText =
        profile.role === "mentor"
          ? [
              profile.name,
              profile.company,
              profile.jobTitle,
              profile.bio,
              ...profile.industry,
              ...profile.expertise,
              ...profile.canHelp
            ]
          : [
              profile.name,
              profile.university,
              profile.major,
              profile.bio,
              ...profile.careerInterests,
              ...profile.helpNeeded,
              ...profile.keywords
            ];

      return searchableText.join(" ").toLowerCase().includes(term);
    });
  }, [profiles, search]);

  return (
    <div className="page-shell">
      <section className="mb-6 grid gap-4 sm:mb-8 lg:grid-cols-[1fr_320px] lg:items-end">
        <div>
          <p className="category-tag mb-4 w-fit">Church career mentorship</p>
          <h1 className="max-w-3xl text-3xl font-bold leading-tight text-warm-ink sm:text-5xl">
            Find practical career help inside your church community.
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-stone-600 sm:text-base sm:leading-7">
            Greenrain members can discover mentors by industry, questions, and career interests.
            Mentors can offer focused help without sharing private contact details too early.
          </p>
        </div>

        <div className="rounded-lg border border-warm-line bg-white p-4 shadow-soft">
          {loading ? (
            <p className="text-sm text-stone-600">Checking your account...</p>
          ) : userRecord ? (
            <StatusBanner role={userRecord.role} />
          ) : (
            <div className="space-y-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-forest-light text-forest">
                <LogIn className="h-5 w-5" />
              </div>
              <p className="text-sm leading-6 text-stone-600">
                Use the Sign in button to begin onboarding with Google.
              </p>
            </div>
          )}
        </div>
      </section>

      {firebaseUser && userRecord?.role === "pending" ? (
        <section className="mb-8 rounded-lg border border-amber-200 bg-amber-50 p-5 text-amber-950">
          <h2 className="font-semibold">Your account is not live yet.</h2>
          <p className="mt-2 text-sm leading-6">
            Finish onboarding if you have not already. A church admin will review your profile and
            approve the right role.
          </p>
          <Link href="/onboarding" className="btn-secondary mt-4">
            Continue onboarding
          </Link>
        </section>
      ) : null}

      {firebaseUser && userRecord?.role === "blocked" ? (
        <section className="mb-8 rounded-lg border border-red-200 bg-red-50 p-5 text-red-900">
          <h2 className="font-semibold">This account is blocked.</h2>
          <p className="mt-2 text-sm leading-6">A church admin has restricted this account from the directory.</p>
        </section>
      ) : null}

      <section className="rounded-lg border border-warm-line bg-white p-3 shadow-soft sm:p-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="section-title">Directory</h2>
            <p className="mt-1 text-sm text-stone-600">Search by industry, school, topic, or keyword.</p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="grid grid-cols-2 rounded-md border border-warm-line bg-stone-50 p-1 sm:inline-flex">
              {directoryRoles.map((role) => (
                <button
                  className={
                    "flex items-center justify-center gap-2 rounded px-3 py-2 text-sm font-semibold transition " +
                    (activeRole === role ? "bg-white text-forest shadow-sm" : "text-stone-600")
                  }
                  key={role}
                  type="button"
                  onClick={() => setActiveRole(role)}
                >
                  <span>{role === "mentor" ? "Mentors" : "Greenrain"}</span>
                  <span className="rounded-md bg-stone-100 px-2 py-0.5 text-xs text-stone-600">{profileCounts[role]}</span>
                </button>
              ))}
            </div>
            <label className="relative min-w-0 sm:w-72">
              <span className="sr-only">Search profiles</span>
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-stone-400" />
              <input
                className="field-input mt-0 pl-9"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search keywords"
              />
            </label>
          </div>
        </div>

        <div className="mt-6">
          {loadingProfiles ? (
            <div className="flex items-center gap-2 rounded-lg border border-dashed border-warm-line p-8 text-stone-600">
              <SlidersHorizontal className="h-4 w-4" />
              Loading profiles...
            </div>
          ) : error ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-5 text-sm text-red-700">{error}</div>
          ) : filteredProfiles.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProfiles.map((profile) => (
                <ProfileCard key={profile.role + "-" + profile.id} profile={profile} />
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-warm-line bg-stone-50 p-8 text-center">
              <h3 className="font-semibold text-warm-ink">No public profiles yet</h3>
              <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-stone-600">
                Once a church admin approves members and mentors, their profiles will appear here.
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
