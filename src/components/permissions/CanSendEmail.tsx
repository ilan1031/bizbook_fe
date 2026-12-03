"use client";
// Shows a "Send Email" control only to the superadmin and users given the
// Send Email feature. The API refuses the send for everyone else.
import React from "react";
import { usePermissions } from "../../services/PermissionProvider";

export default function CanSendEmail({ children }: { children: React.ReactNode }) {
  return usePermissions()?.can("sendEmail", "view") ? <>{children}</> : null;
}
