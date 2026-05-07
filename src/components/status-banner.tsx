import { Ban, Clock, ShieldCheck, Sparkles } from "lucide-react";
import type { UserRole } from "@/lib/types";

const roleCopy: Record<UserRole, { label: string; description: string }> = {
  pending: {
    label: "Waiting for approval",
    description: "A church admin needs to approve your account before your profile appears."
  },
  greenrain: {
    label: "Greenrain member",
    description: "You can browse mentors, request connections, and keep your profile updated."
  },
  mentor: {
    label: "Mentor",
    description: "You can help students and young professionals find career direction."
  },
  admin: {
    label: "Admin",
    description: "You can approve new members and keep the directory healthy."
  },
  blocked: {
    label: "Blocked",
    description: "This account cannot access the directory or update a public profile."
  }
};

export function StatusBanner({ role }: { role: UserRole }) {
  const copy = roleCopy[role];
  const Icon = role === "pending" ? Clock : role === "admin" ? ShieldCheck : role === "blocked" ? Ban : Sparkles;

  return (
    <section className="rounded-lg border border-warm-line bg-white p-4 shadow-soft">
      <div className="flex gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-forest-light text-forest">
          <Icon className="h-5 w-5" />
        </span>
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-forest">{copy.label}</p>
          <p className="mt-1 text-sm leading-6 text-stone-600">{copy.description}</p>
        </div>
      </div>
    </section>
  );
}
