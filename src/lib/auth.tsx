"use client";

import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User
} from "firebase/auth";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode
} from "react";
import { auth, isFirebaseConfigured } from "@/lib/firebase";
import { createUser, getUser } from "@/lib/firestore";
import type { UserRecord } from "@/lib/types";

interface AuthContextValue {
  firebaseUser: User | null;
  userRecord: UserRecord | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  refreshUserRecord: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function isUserCancelledSignIn(error: unknown) {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: unknown }).code)
      : "";

  return code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userRecord, setUserRecord] = useState<UserRecord | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUserRecord = useCallback(async () => {
    if (!auth.currentUser) {
      setUserRecord(null);
      return;
    }

    const record = await getUser(auth.currentUser.uid);
    setUserRecord(record);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setFirebaseUser(currentUser);

      if (!currentUser) {
        setUserRecord(null);
        setLoading(false);
        return;
      }

      let record = await getUser(currentUser.uid);

      if (!record) {
        await createUser(currentUser.uid, {
          email: currentUser.email ?? "",
          displayName: currentUser.displayName ?? "",
          photoURL: currentUser.photoURL,
          preferredContact: ["email"]
        });
        record = await getUser(currentUser.uid);
      }

      setUserRecord(record);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      firebaseUser,
      userRecord,
      loading,
      signInWithGoogle: async () => {
        if (!isFirebaseConfigured) {
          throw new Error("Firebase is not configured yet. Add your keys to .env.local.");
        }

        try {
          await signInWithPopup(auth, new GoogleAuthProvider());
        } catch (error) {
          // Closing the Google popup is a normal user choice, so the UI stays quiet.
          if (isUserCancelledSignIn(error)) {
            return;
          }

          throw error;
        }
      },
      signOutUser: async () => {
        await signOut(auth);
      },
      refreshUserRecord
    }),
    [firebaseUser, loading, refreshUserRecord, userRecord]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }

  return context;
}
