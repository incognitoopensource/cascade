import { AppError } from "@/lib/errors";
import { ingestWebhook } from "@/lib/integration-service";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const rawBody = await request.text();
  const signature =
    request.headers.get("x-cascade-signature") ??
    request.headers.get("x-pagerduty-signature");

  try {
    const result = await ingestWebhook({ integrationId: id, rawBody, signature });

    if (result.status === "accepted") {
      return Response.json(
        { ok: true, incident: { id: result.incidentId, number: result.incidentNumber } },
        { status: 202 },
      );
    }

    return Response.json(
      { ok: false, error: result.message },
      { status: result.reason === "signature" ? 401 : 422 },
    );
  } catch (error) {
    if (error instanceof AppError && error.code === "not_found") {
      return Response.json({ ok: false, error: "Integration not found." }, { status: 404 });
    }
    console.error("[cascade] webhook failed", error);
    return Response.json({ ok: false, error: "Failed to process webhook." }, { status: 500 });
  }
}
