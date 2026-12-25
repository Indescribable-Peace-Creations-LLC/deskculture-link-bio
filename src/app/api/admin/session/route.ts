import { adminJson, readViewer } from "@/lib/admin-auth";

export async function GET(request: Request) {
  const identity = await readViewer(request);
  if (!identity.verified) {
    return adminJson({ signedIn: false });
  }
  return adminJson({
    signedIn: true,
    name: identity.kind === "person" ? identity.name : "",
  });
}
