import { adminJson, requireAdmin } from "@/lib/admin-auth";
import { rerankByClicks } from "@/lib/links";

export async function POST(request: Request) {
  const identity = await requireAdmin(request);
  if (identity instanceof Response) return identity;

  try {
    const links = await rerankByClicks();
    return adminJson({ links, reranked: true });
  } catch (error) {
    console.error("POST /api/admin/rerank failed", error);
    return adminJson({ error: "Unable to re-rank links." }, 500);
  }
}
