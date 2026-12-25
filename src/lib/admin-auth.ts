import { getIdentity, requireIdentity } from "../../cursor/identity";

export async function requireAdmin(request: Request) {
  return requireIdentity(request);
}

export async function readViewer(request: Request | Headers) {
  return getIdentity(request);
}

export function adminJson(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { "cache-control": "private, no-store" },
  });
}
