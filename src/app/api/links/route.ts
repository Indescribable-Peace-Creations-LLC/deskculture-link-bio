import { listLinks } from "@/lib/links";

export async function GET() {
  try {
    const links = await listLinks();
    return Response.json(
      { links, sampleData: true },
      { headers: { "cache-control": "no-store" } },
    );
  } catch (error) {
    console.error("GET /api/links failed", error);
    return Response.json({ error: "Unable to load links." }, { status: 500 });
  }
}
