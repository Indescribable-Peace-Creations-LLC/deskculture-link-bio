import { adminJson, requireAdmin } from "@/lib/admin-auth";
import { createLink, listLinks } from "@/lib/links";
import { validateLinkFields } from "@/lib/validation";

export async function GET(request: Request) {
  const identity = await requireAdmin(request);
  if (identity instanceof Response) return identity;

  try {
    const links = await listLinks({ includeInactive: true });
    return adminJson({ links, sampleData: true });
  } catch (error) {
    console.error("GET /api/admin/links failed", error);
    return adminJson({ error: "Unable to load admin links." }, 500);
  }
}

export async function POST(request: Request) {
  const identity = await requireAdmin(request);
  if (identity instanceof Response) return identity;

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const validated = validateLinkFields(body);
    if (!validated.ok) {
      return adminJson({ error: validated.error }, 400);
    }
    const link = await createLink({
      title: validated.title,
      url: validated.url,
      group: validated.group,
      isAffiliate: Boolean(body.isAffiliate),
      active: body.active === undefined ? true : Boolean(body.active),
    });
    return adminJson({ link }, 201);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to add link.";
    const status = message.includes("required") || message.includes("must start") ? 400 : 500;
    if (status === 500) console.error("POST /api/admin/links failed", error);
    return adminJson({ error: message }, status);
  }
}
