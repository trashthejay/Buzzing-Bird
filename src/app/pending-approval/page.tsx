"use client";

import { Ban, Clock, MailCheck } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/lib/auth";

export default function PendingApprovalPage() {
  const { firebaseUser, userRecord, loading, signInWithGoogle } = useAuth();

  if (loading) {
    return <div className="page-shell text-stone-600">Checking approval status...</div>;
  }

  if (!firebaseUser) {
    return (
      <div className="page-shell">
        <section className="max-w-xl rounded-lg border border-warm-line bg-white p-6 shadow-soft">
          <h1 className="section-title">Sign in required</h1>
          <p className="mt-3 text-sm leading-6 text-stone-600">
            Sign in to see whether your Buzzing Bird account has been approved.
          </p>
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
        <section className="rounded-lg border border-red-200 bg-red-50 p-6 shadow-soft">
          <Ban className="h-9 w-9 text-red-700" />
          <h1 className="mt-4 section-title">Account blocked</h1>
          <p className="mt-3 text-sm leading-6 text-red-900">
            This account cannot access the Buzzing Bird directory.
          </p>
        </section>
      </div>
    );
  }

  if (userRecord && userRecord.role !== "pending") {
    return (
      <div className="page-shell">
        <section className="rounded-lg border border-warm-line bg-white p-6 shadow-soft">
          <MailCheck className="h-9 w-9 text-forest" />
          <h1 className="mt-4 section-title">You are approved</h1>
          <p className="mt-3 text-sm leading-6 text-stone-600">
            Your profile can now appear in the directory if it is public.
          </p>
          <Link href="/dashboard" className="btn-primary mt-5">
            Go to dashboard
          </Link>
        </section>
      </div>
    );
  }

  return (
    <div className="page-shell">
      <section className="max-w-2xl rounded-lg border border-warm-line bg-white p-6 shadow-soft">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-forest-light text-forest">
          <Clock className="h-6 w-6" />
        </span>
        <h1 className="mt-5 section-title">Waiting for church admin approval</h1>
        <p className="mt-3 text-sm leading-6 text-stone-600">
          Thanks for submitting your profile. A church admin will review it before it goes live in
          the Buzzing Bird directory.
        </p>
        <div className="mt-6 rounded-md border border-warm-line bg-stone-50 p-4 text-sm leading-6 text-stone-600">
          Your contact details stay hidden from other members until both people have an accepted
          connection.
        </div>
        <Link href="/dashboard" className="btn-secondary mt-5">
          View dashboard
        </Link>
      </section>
    </div>
  );
}
