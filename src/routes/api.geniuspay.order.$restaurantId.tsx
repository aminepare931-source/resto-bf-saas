import { createFileRoute } from "@tanstack/react-router";

// Webhook GeniusPay des commandes : un secret par restaurant, donc une URL par restaurant.
export const Route = createFileRoute("/api/geniuspay/order/$restaurantId")({
  server: {
    handlers: {
      POST: async ({ request, params }: { request: Request; params: { restaurantId: string } }) => {
        const { verifyWebhook } = await import("@/lib/geniuspay.server");
        const { settlePayment, restaurantCreds } = await import("@/lib/payments.server");
        if (!/^[0-9a-f-]{36}$/i.test(params.restaurantId))
          return new Response("bad id", { status: 400 });
        const creds = await restaurantCreds(params.restaurantId);
        if (!creds) return new Response("not configured", { status: 404 });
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
        const reference = body?.data?.reference ?? body?.reference ?? body?.payment?.reference;
        if (typeof reference === "string") {
          await settlePayment(reference, {
            kind: "order",
            collectedBy: "restaurant",
            restaurantId: params.restaurantId,
          });
        }
        return new Response("ok", { status: 200 });
      },
    },
  },
});
