import { incrementClick } from "@/lib/links";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const link = await incrementClick(id);
    if (!link) {
      return Response.json({ error: "Link not found." }, { status: 404 });
    }
    return Response.json({ link }, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    console.error("POST /api/links/:id/click failed", error);
    return Response.json({ error: "Unable to record click." }, { status: 500 });
  }
}
