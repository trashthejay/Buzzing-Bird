"use client";

import { AdminApprovalQueue } from "@/components/admin-approval-queue";

export default function AdminPage() {
  return (
    <div className="page-shell">
      <AdminApprovalQueue showAccessDenied />
    </div>
  );
}
