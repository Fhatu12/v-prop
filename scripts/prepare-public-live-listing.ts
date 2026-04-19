import { existsSync } from "node:fs";
import path from "node:path";
import { ListingStatus, PrismaClient } from "@prisma/client";

const loadEnvFile = (
  process as NodeJS.Process & { loadEnvFile?: (path?: string) => void }
).loadEnvFile;

if (existsSync(path.join(process.cwd(), ".env.local"))) {
  loadEnvFile?.(".env.local");
}

const prisma = new PrismaClient();

const qaAgent = {
  name: "QA Public Live Practitioner",
  email: "qa-public-live@synthetic.vprop.test",
  phone: "+27 87 000 1999",
  agencyName: "Synthetic Realty QA",
};

async function main() {
  const targetListing = await prisma.listing.findFirst({
    where: {
      status: ListingStatus.ACTIVE,
      publishedAt: {
        not: null,
      },
      title: {
        startsWith: "Synthetic Demo:",
      },
    },
    select: {
      id: true,
      title: true,
      createdAt: true,
      publishedAt: true,
      updatedAt: true,
      saleType: true,
      location: {
        select: {
          province: true,
          district: true,
          localMunicipality: true,
          town: true,
          area: true,
          subArea: true,
        },
      },
    },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });

  if (!targetListing) {
    throw new Error(
      "No seeded active/published listing is available to expose as public-live.",
    );
  }

  const verifiedAt = new Date();

  const prepared = await prisma.$transaction(async (tx) => {
    const agent = await tx.agent.upsert({
      where: {
        email: qaAgent.email,
      },
      update: {
        name: qaAgent.name,
        phone: qaAgent.phone,
        agencyName: qaAgent.agencyName,
        ppraVerifiedAt: verifiedAt,
      },
      create: {
        name: qaAgent.name,
        phone: qaAgent.phone,
        email: qaAgent.email,
        agencyName: qaAgent.agencyName,
        ppraVerifiedAt: verifiedAt,
      },
      select: {
        id: true,
        email: true,
        ppraVerifiedAt: true,
      },
    });

    const listing = await tx.listing.update({
      where: {
        id: targetListing.id,
      },
      data: {
        agentId: agent.id,
        status: ListingStatus.ACTIVE,
        publishedAt: targetListing.publishedAt ?? verifiedAt,
      },
      select: {
        id: true,
        title: true,
        saleType: true,
        publishedAt: true,
        location: {
          select: {
            province: true,
            district: true,
            localMunicipality: true,
            town: true,
            area: true,
            subArea: true,
          },
        },
        agent: {
          select: {
            id: true,
            email: true,
            agencyName: true,
            ppraVerifiedAt: true,
          },
        },
      },
    });

    return {
      agent,
      listing,
    };
  });

  const [verifiedAgents, publicLive] = await Promise.all([
    prisma.agent.count({
      where: {
        ppraVerifiedAt: {
          not: null,
        },
      },
    }),
    prisma.listing.count({
      where: {
        AND: [
          {
            status: ListingStatus.ACTIVE,
          },
          {
            publishedAt: {
              not: null,
            },
          },
          {
            agent: {
              is: {
                ppraVerifiedAt: {
                  not: null,
                },
              },
            },
          },
        ],
      },
    }),
  ]);

  const route = `/listing/${prepared.listing.id}`;

  console.log(
    JSON.stringify(
      {
        ok: true,
        script: "prepare-public-live-listing",
        verifiedAgents,
        publicLive,
        qaAgent: prepared.agent,
        listing: {
          ...prepared.listing,
          route,
        },
      },
      null,
      2,
    ),
  );
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error("[prepare-public-live-listing] failed", error);
    await prisma.$disconnect();
    process.exit(1);
  });
