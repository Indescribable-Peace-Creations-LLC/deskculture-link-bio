import { adminJson, requireAdmin } from "@/lib/admin-auth";
import { deleteLink, getLink, updateLink } from "@/lib/links";
import { validateLinkFields } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const identity = await requireAdmin(request);
  if (identity instanceof Response) return identity;

  try {
    const { id } = await context.params;
    const current = await getLink(id);
    if (!current) {
      return adminJson({ error: "Link not found." }, 404);
    }

    const body = (await request.json()) as Record<string, unknown>;
    const validated = validateLinkFields({
      title: body.title ?? current.title,
      url: body.url ?? current.url,
      group: body.group ?? current.group,
    });
    if (!validated.ok) {
      return adminJson({ error: validated.error }, 400);
    }

    const link = await updateLink(id, {
      title: validated.title,
      url: validated.url,
      group: validated.group,
      active: typeof body.active === "boolean" ? body.active : current.active,
      isAffiliate: typeof body.isAffiliate === "boolean" ? body.isAffiliate : current.isAffiliate,
    });
    return adminJson({ link });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to update link.";
    const status = message.includes("required") || message.includes("must start") ? 400 : 500;
    if (status === 500) console.error("PATCH /api/admin/links/:id failed", error);
    return adminJson({ error: message }, status);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const identity = await requireAdmin(request);
  if (identity instanceof Response) return identity;

  try {
    const { id } = await context.params;
    const deleted = await deleteLink(id);
    if (!deleted) {
      return adminJson({ error: "Link not found." }, 404);
    }
    return adminJson({ ok: true });
  } catch (error) {
    console.error("DELETE /api/admin/links/:id failed", error);
    return adminJson({ error: "Unable to delete link." }, 500);
  }
}
