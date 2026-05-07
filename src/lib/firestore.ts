import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type {
  ApprovedProfile,
  Connection,
  ConnectionStatus,
  ConnectionWithId,
  GreenrainProfile,
  MentorProfile,
  ProfileRole,
  UserRecord
} from "@/lib/types";

const USERS = "users";
const GREENRAIN_PROFILES = "greenrain_profiles";
const MENTOR_PROFILES = "mentor_profiles";
const CONNECTIONS = "connections";

function withoutUndefinedValues<T extends Record<string, unknown>>(data: T) {
  return Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined)) as T;
}

function mapDoc<T>(snapshot: Awaited<ReturnType<typeof getDoc>>): T | null {
  return snapshot.exists() ? (snapshot.data() as T) : null;
}

export async function getUser(uid: string): Promise<UserRecord | null> {
  const snapshot = await getDoc(doc(db, USERS, uid));
  return mapDoc<UserRecord>(snapshot);
}

export async function createUser(uid: string, data: Partial<UserRecord>) {
  const safeData = {
    email: data.email ?? "",
    displayName: data.displayName ?? "",
    photoURL: data.photoURL ?? null,
    phone: data.phone ?? "",
    preferredContact: data.preferredContact ?? ["email"],
    role: "pending" as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };

  // New accounts always start pending; admins approve the final role later.
  return setDoc(doc(db, USERS, uid), safeData, { merge: true });
}

export async function getGreenrainProfile(uid: string): Promise<GreenrainProfile | null> {
  const snapshot = await getDoc(doc(db, GREENRAIN_PROFILES, uid));
  return mapDoc<GreenrainProfile>(snapshot);
}

export async function getMentorProfile(uid: string): Promise<MentorProfile | null> {
  const snapshot = await getDoc(doc(db, MENTOR_PROFILES, uid));
  return mapDoc<MentorProfile>(snapshot);
}

export async function createGreenrainProfile(uid: string, data: Partial<GreenrainProfile>) {
  return setDoc(
    doc(db, GREENRAIN_PROFILES, uid),
    withoutUndefinedValues({
      ...data,
      isPublic: data.isPublic ?? false,
      updatedAt: serverTimestamp()
    }),
    { merge: true }
  );
}

export async function createMentorProfile(uid: string, data: Partial<MentorProfile>) {
  return setDoc(
    doc(db, MENTOR_PROFILES, uid),
    withoutUndefinedValues({
      ...data,
      isPublic: data.isPublic ?? false,
      updatedAt: serverTimestamp()
    }),
    { merge: true }
  );
}

export async function updateGreenrainProfile(uid: string, data: Partial<GreenrainProfile>) {
  return updateDoc(doc(db, GREENRAIN_PROFILES, uid), withoutUndefinedValues({
    ...data,
    updatedAt: serverTimestamp()
  }));
}

export async function updateMentorProfile(uid: string, data: Partial<MentorProfile>) {
  return updateDoc(doc(db, MENTOR_PROFILES, uid), withoutUndefinedValues({
    ...data,
    updatedAt: serverTimestamp()
  }));
}

export async function getAllApprovedProfiles(role: ProfileRole): Promise<ApprovedProfile[]> {
  const collectionName = role === "greenrain" ? GREENRAIN_PROFILES : MENTOR_PROFILES;
  const profileQuery = query(collection(db, collectionName), where("isPublic", "==", true));
  const snapshot = await getDocs(profileQuery);

  return snapshot.docs.map((profileDoc) => ({
    id: profileDoc.id,
    role,
    ...profileDoc.data()
  } as ApprovedProfile));
}

export async function createConnection(data: Omit<Connection, "status" | "createdAt">) {
  const connectionId = `${data.greenrainId}_${data.mentorId}`;

  // A predictable ID lets Firestore rules verify contact access after acceptance.
  return setDoc(doc(db, CONNECTIONS, connectionId), {
    ...data,
    status: "requested" as const,
    createdAt: serverTimestamp()
  });
}

export async function updateConnectionStatus(docId: string, status: ConnectionStatus) {
  return updateDoc(doc(db, CONNECTIONS, docId), {
    status,
    respondedAt: serverTimestamp()
  });
}

export async function getConnectionsForUser(uid: string): Promise<ConnectionWithId[]> {
  const asGreenrain = query(collection(db, CONNECTIONS), where("greenrainId", "==", uid));
  const asMentor = query(collection(db, CONNECTIONS), where("mentorId", "==", uid));
  const [greenrainSnapshot, mentorSnapshot] = await Promise.all([
    getDocs(asGreenrain),
    getDocs(asMentor)
  ]);

  const connectionMap = new Map<string, ConnectionWithId>();

  for (const snapshot of [greenrainSnapshot, mentorSnapshot]) {
    snapshot.docs.forEach((connectionDoc) => {
      connectionMap.set(connectionDoc.id, {
        id: connectionDoc.id,
        ...(connectionDoc.data() as Connection)
      });
    });
  }

  return Array.from(connectionMap.values());
}

export async function getPendingUsers(): Promise<Array<UserRecord & { id: string }>> {
  const pendingQuery = query(collection(db, USERS), where("role", "==", "pending"));
  const snapshot = await getDocs(pendingQuery);

  return snapshot.docs.map((pendingDoc) => ({
    id: pendingDoc.id,
    ...(pendingDoc.data() as UserRecord)
  }));
}

async function deleteConnectionsForUser(uid: string) {
  const asGreenrain = query(collection(db, CONNECTIONS), where("greenrainId", "==", uid));
  const asMentor = query(collection(db, CONNECTIONS), where("mentorId", "==", uid));
  const [greenrainSnapshot, mentorSnapshot] = await Promise.all([
    getDocs(asGreenrain),
    getDocs(asMentor)
  ]);

  const connectionIds = new Set<string>();

  for (const snapshot of [greenrainSnapshot, mentorSnapshot]) {
    snapshot.docs.forEach((connectionDoc) => connectionIds.add(connectionDoc.id));
  }

  await Promise.all(Array.from(connectionIds).map((connectionId) => deleteDoc(doc(db, CONNECTIONS, connectionId))));
}

export async function blockUser(uid: string) {
  await Promise.all([
    updateDoc(doc(db, USERS, uid), {
      role: "blocked",
      updatedAt: serverTimestamp()
    }),
    updateDoc(doc(db, GREENRAIN_PROFILES, uid), {
      isPublic: false,
      updatedAt: serverTimestamp()
    }).catch(() => undefined),
    updateDoc(doc(db, MENTOR_PROFILES, uid), {
      isPublic: false,
      updatedAt: serverTimestamp()
    }).catch(() => undefined),
    deleteConnectionsForUser(uid)
  ]);
}

export async function removeUser(uid: string) {
  await Promise.all([
    deleteConnectionsForUser(uid),
    deleteDoc(doc(db, GREENRAIN_PROFILES, uid)).catch(() => undefined),
    deleteDoc(doc(db, MENTOR_PROFILES, uid)).catch(() => undefined),
    deleteDoc(doc(db, USERS, uid))
  ]);
}
