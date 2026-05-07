import { ArrowRight, BriefcaseBusiness, GraduationCap, HeartHandshake } from "lucide-react";
import Link from "next/link";
import { helpTopicLabels, titleCase } from "@/lib/labels";
import type { ApprovedProfile } from "@/lib/types";

function profileTitle(profile: ApprovedProfile) {
  if (profile.role === "mentor") {
    return profile.jobTitle + " at " + profile.company;
  }

  return profile.major + " at " + profile.university;
}

function profileTags(profile: ApprovedProfile) {
  if (profile.role === "mentor") {
    return [...profile.industry, ...profile.canHelp.map((topic) => helpTopicLabels[topic])].slice(0, 5);
  }

  return [
    ...profile.careerInterests,
    ...profile.helpNeeded.map((topic) => helpTopicLabels[topic])
  ].slice(0, 5);
}

export function ProfileCard({ profile }: { profile: ApprovedProfile }) {
  const roleLabel = profile.role === "mentor" ? "Mentor" : "Greenrain";
  const Icon = profile.role === "mentor" ? BriefcaseBusiness : GraduationCap;

  return (
    <article className="idea-card flex h-full flex-col">
      <div className="mb-4 flex items-center justify-between gap-3">
        <span className="category-tag">
          <Icon className="h-3.5 w-3.5" />
          {roleLabel}
        </span>
        <HeartHandshake className="h-5 w-5 text-forest" aria-hidden="true" />
      </div>

      <div className="space-y-2">
        <h2 className="text-xl font-bold text-warm-ink">{profile.name}</h2>
        <p className="text-sm font-medium text-stone-700">{profileTitle(profile)}</p>
        <p className="line-clamp-3 text-sm leading-6 text-stone-600">{profile.bio}</p>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {profileTags(profile).map((tag) => (
          <span className="chip" key={tag}>
            {titleCase(tag)}
          </span>
        ))}
      </div>

      <div className="mt-auto pt-5">
        <Link href={{ pathname: "/profile/" + profile.id, query: { role: profile.role } }} className="btn-secondary w-full justify-center">
          View profile
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}
