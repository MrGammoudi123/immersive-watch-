export const dynamic = "force-dynamic";

/** The demo storefront has no database dependency. */
export async function GET() {
  return Response.json({ ok: true, database: "not required" });
}
