import { Suspense } from "react";
import { ProfileClient } from "./profile-client";

export async function generateStaticParams(): Promise<Array<{ id: string }>> {
  // Static export needs at least one path for a dynamic route. Real Firebase IDs are loaded client-side.
  return [{ id: "__profile__" }];
}

export const dynamicParams = false;

export default function ProfilePage({ params }: { params: { id: string } }) {
  return (
    <Suspense fallback={<div className="page-shell text-stone-600">Loading profile...</div>}>
      <ProfileClient id={params.id} />
    </Suspense>
  );
}
