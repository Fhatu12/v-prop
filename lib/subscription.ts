import "server-only";

import { SubscriptionStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function getAgentSubscription(agentId: string) {
  return prisma.subscription.findUnique({
    where: {
      agentId,
    },
    include: {
      plan: true,
    },
  });
}

export async function isAgentSubscriptionActive(
  agentId: string,
): Promise<boolean> {
  const subscription = await prisma.subscription.findUnique({
    where: {
      agentId,
    },
    select: {
      status: true,
      currentPeriodEnd: true,
    },
  });

  if (!subscription) {
    return false;
  }
  if (subscription.status !== SubscriptionStatus.ACTIVE) {
    return false;
  }
  if (!subscription.currentPeriodEnd) {
    return true;
  }

  return subscription.currentPeriodEnd.getTime() >= Date.now();
}
