import { Suspense } from "react";
import { headers } from "next/headers";
import { LinkBioApp } from "@/components/LinkBioApp";
import { readViewer } from "@/lib/admin-auth";
import { listLinks } from "@/lib/links";
import type { LinkRecord } from "@/lib/types";

async function loadInitialLinks(): Promise<{ links: LinkRecord[]; error: string }> {
  try {
    return { links: await listLinks(), error: "" };
  } catch {
    return { links: [], error: "Could not load the catalog." };
  }
}

async function AdminCatalog() {
  const [{ links, error }, identity] = await Promise.all([
    loadInitialLinks(),
    readViewer(await headers()),
  ]);
  return (
    <LinkBioApp
      initialLinks={links}
      initialError={error}
      startInAdmin
      canAdmin={identity.verified}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<p className="preview-bar">Loading the admin demo…</p>}>
      <AdminCatalog />
    </Suspense>
  );
}
