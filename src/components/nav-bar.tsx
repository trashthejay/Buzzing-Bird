"use client";

import { LayoutDashboard, LogIn, LogOut, ShieldCheck, Users } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/lib/auth";

export function NavBar() {
  const { firebaseUser, userRecord, signInWithGoogle, signOutUser } = useAuth();
  const [authError, setAuthError] = useState("");

  async function handleSignIn() {
    try {
      setAuthError("");
      await signInWithGoogle();
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Sign in failed.");
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-warm-line bg-white/92 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-3 font-semibold text-warm-ink">
          <Image
            src="/buzzing-bird-mark.svg"
            alt=""
            width={40}
            height={40}
            className="h-10 w-10"
            priority
          />
          <span className="text-lg">Buzzing Bird</span>
        </Link>

        <nav className="hidden flex-wrap items-center gap-2 text-sm sm:flex">
          <Link className="nav-link" href="/">
            <Users className="h-4 w-4" />
            Directory
          </Link>
          {firebaseUser ? (
            <>
              <Link className="nav-link" href="/dashboard">
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </Link>
              {userRecord?.role === "admin" ? (
                <Link className="nav-link" href="/admin">
                  <ShieldCheck className="h-4 w-4" />
                  Admin
                </Link>
              ) : null}
              <button className="nav-link" type="button" onClick={signOutUser}>
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </>
          ) : (
            <button className="nav-link" type="button" onClick={handleSignIn}>
              <LogIn className="h-4 w-4" />
              Sign in
            </button>
          )}
        </nav>

        {authError ? (
          <div className="basis-full rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            {authError}
          </div>
        ) : null}
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-warm-line bg-white/95 px-3 py-2 shadow-[0_-10px_30px_rgba(32,35,31,0.08)] backdrop-blur sm:hidden">
        <div
          className={"mx-auto grid max-w-md gap-1 " + (firebaseUser && userRecord?.role === "admin" ? "grid-cols-4" : "grid-cols-3")}
        >
          <Link className="mobile-nav-link" href="/">
            <Users className="h-5 w-5" />
            <span>Directory</span>
          </Link>
          {firebaseUser ? (
            <>
              <Link className="mobile-nav-link" href="/dashboard">
                <LayoutDashboard className="h-5 w-5" />
                <span>Dashboard</span>
              </Link>
              {userRecord?.role === "admin" ? (
                <Link className="mobile-nav-link" href="/admin">
                  <ShieldCheck className="h-5 w-5" />
                  <span>Admin</span>
                </Link>
              ) : null}
              <button className="mobile-nav-link" type="button" onClick={signOutUser}>
                <LogOut className="h-5 w-5" />
                <span>Sign out</span>
              </button>
            </>
          ) : (
            <>
              <span className="mobile-nav-link opacity-50">
                <LayoutDashboard className="h-5 w-5" />
                <span>Dashboard</span>
              </span>
              <button className="mobile-nav-link" type="button" onClick={handleSignIn}>
                <LogIn className="h-5 w-5" />
                <span>Sign in</span>
              </button>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
