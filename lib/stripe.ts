import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

type StripeCustomerInput = {
  email: string;
  name?: string;
  metadata?: Record<string, string>;
};

type StripeCheckoutSessionInput = {
  customerId?: string;
  customerEmail?: string;
  successUrl: string;
  cancelUrl: string;
  priceId: string;
  clientReferenceId?: string;
  subscriptionMetadata?: Record<string, string>;
};

function getStripeSecretKey(): string {
  const key = (process.env.STRIPE_SECRET_KEY || "").trim();
  if (!key && process.env.NODE_ENV === "production") {
    throw new Error("STRIPE_SECRET_KEY is required in production.");
  }
  if (!key) {
    throw new Error("STRIPE_SECRET_KEY is not configured.");
  }
  return key;
}

function appendFormValue(
  params: URLSearchParams,
  key: string,
  value: unknown,
): void {
  if (value === undefined || value === null) {
    return;
  }

  if (Array.isArray(value)) {
    value.forEach((item, index) =>
      appendFormValue(params, `${key}[${index}]`, item),
    );
    return;
  }

  if (typeof value === "object") {
    Object.entries(value as Record<string, unknown>).forEach(
      ([nestedKey, item]) =>
        appendFormValue(params, `${key}[${nestedKey}]`, item),
    );
    return;
  }

  params.append(key, String(value));
}

async function stripeRequest<T>(
  path: string,
  data: Record<string, unknown>,
): Promise<T> {
  const body = new URLSearchParams();
  Object.entries(data).forEach(([key, value]) =>
    appendFormValue(body, key, value),
  );

  const response = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${getStripeSecretKey()}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });

  const responseJson = (await response.json().catch(() => null)) as {
    error?: { message?: string };
  } | null;
  if (!response.ok) {
    const providerMessage = responseJson?.error?.message;
    throw new Error(
      providerMessage ||
        `Stripe request failed (${response.status} ${response.statusText})`,
    );
  }

  return responseJson as T;
}

export const stripe = {
  customers: {
    create(input: StripeCustomerInput): Promise<{ id: string }> {
      return stripeRequest("customers", {
        email: input.email,
        name: input.name,
        metadata: input.metadata,
      });
    },
  },
  checkout: {
    sessions: {
      create(
        input: StripeCheckoutSessionInput,
      ): Promise<{ id: string; url: string | null }> {
        return stripeRequest("checkout/sessions", {
          mode: "subscription",
          customer: input.customerId,
          customer_email: input.customerEmail,
          client_reference_id: input.clientReferenceId,
          success_url: input.successUrl,
          cancel_url: input.cancelUrl,
          "line_items[0][price]": input.priceId,
          "line_items[0][quantity]": 1,
          subscription_data: {
            metadata: input.subscriptionMetadata,
          },
        });
      },
    },
  },
  billingPortal: {
    sessions: {
      create(input: {
        customerId: string;
        returnUrl: string;
      }): Promise<{ id: string; url: string }> {
        return stripeRequest("billing_portal/sessions", {
          customer: input.customerId,
          return_url: input.returnUrl,
        });
      },
    },
  },
  subscriptions: {
    retrieve(stripeSubscriptionId: string): Promise<{
      id: string;
      customer: string;
      status: string;
      cancel_at_period_end: boolean;
      current_period_start?: number;
      current_period_end?: number;
      items?: {
        data?: Array<{
          price?: {
            id?: string;
          };
        }>;
      };
      metadata?: Record<string, string>;
    }> {
      const params = new URLSearchParams({
        expand: ["items.data.price"].join(","),
      });
      return fetch(
        `https://api.stripe.com/v1/subscriptions/${stripeSubscriptionId}?${params.toString()}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${getStripeSecretKey()}`,
          },
        },
      ).then(async (response) => {
        const responseJson = (await response.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        if (!response.ok) {
          throw new Error(
            responseJson?.error?.message ||
              `Stripe request failed (${response.status} ${response.statusText})`,
          );
        }
        return responseJson as {
          id: string;
          customer: string;
          status: string;
          cancel_at_period_end: boolean;
          current_period_start?: number;
          current_period_end?: number;
          items?: {
            data?: Array<{
              price?: {
                id?: string;
              };
            }>;
          };
          metadata?: Record<string, string>;
        };
      });
    },
  },
};

function safeCompare(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  if (leftBuffer.length !== rightBuffer.length) {
    return false;
  }
  return timingSafeEqual(leftBuffer, rightBuffer);
}

export function verifyStripeWebhookSignature(
  payload: string,
  signatureHeader: string | null,
  webhookSecret: string,
): boolean {
  if (!signatureHeader || !webhookSecret) {
    return false;
  }

  const parts = signatureHeader.split(",").map((part) => part.trim());
  const timestampPart = parts.find((part) => part.startsWith("t="));
  const signaturePart = parts.find((part) => part.startsWith("v1="));
  if (!timestampPart || !signaturePart) {
    return false;
  }

  const timestamp = Number.parseInt(timestampPart.slice(2), 10);
  const providedSignature = signaturePart.slice(3);
  if (!timestamp || !providedSignature) {
    return false;
  }

  const ageSeconds = Math.abs(Math.floor(Date.now() / 1000) - timestamp);
  if (ageSeconds > 5 * 60) {
    return false;
  }

  const signedPayload = `${timestamp}.${payload}`;
  const expectedSignature = createHmac("sha256", webhookSecret)
    .update(signedPayload, "utf8")
    .digest("hex");

  return safeCompare(expectedSignature, providedSignature);
}
