import { createFileRoute } from "@tanstack/react-router";

// Webhook GeniusPay des abonnements RestoBF (clés plateforme).
export const Route = createFileRoute("/api/geniuspay/platform")({
  server: {
    handlers: {
      POST: async ({ request }: { request: Request }) => {
        const { platformCreds, verifyWebhook } = await import("@/lib/geniuspay.server");
        const { settlePayment, settlePayout } = await import("@/lib/payments.server");
        const creds = platformCreds();
        if (!creds) return new Response("not configured", { status: 503 });
        const raw = await request.text();
        if (!(await verifyWebhook(creds.webhookSecret, raw, request.headers))) {
          return new Response("invalid signature", { status: 401 });
        }
        let body: any = null;
        try {
          body = JSON.parse(raw);
        } catch {
          return new Response("bad json", { status: 400 });
        }
        const ev = String(body?.event ?? "");
        if (ev === "payout.completed" || ev === "payout.failed") {
          const pr = body?.data?.payout?.reference ?? body?.data?.reference;
          if (typeof pr === "string")
            await settlePayout(pr, ev === "payout.completed" ? "completed" : "failed");
          return new Response("ok", { status: 200 });
        }
        if (ev.startsWith("payout.") || ev.startsWith("batch.") || ev.startsWith("cashout.")) {
          return new Response("ok", { status: 200 });
        }
        const reference = body?.data?.reference ?? body?.reference ?? body?.payment?.reference;
        if (typeof reference === "string")
          await settlePayment(reference, { collectedBy: "platform" });
        return new Response("ok", { status: 200 });
      },
    },
  },
});
