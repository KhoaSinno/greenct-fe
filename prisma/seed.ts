import { Prisma, PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { PRODUCTS } from "../src/data/products";
import { TOUR_360_SCENES } from "../src/data/site";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding CANTHO GREEN EXPO 2027 database...");

  // 1. Seed single AdminUser
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@canthoexpo.vn")
    .trim()
    .toLowerCase();
  const existingHash = process.env.ADMIN_PASSWORD_HASH?.trim();
  const plainPassword = process.env.ADMIN_PASSWORD || "ChangeMeExpo2027!";
  const passwordHash =
    existingHash && existingHash.startsWith("$2")
      ? existingHash
      : await bcrypt.hash(plainPassword, 12);

  await prisma.adminUser.upsert({
    where: { email: adminEmail },
    update: {
      role: "ADMIN",
      isActive: true,
    },
    create: {
      email: adminEmail,
      passwordHash,
      role: "ADMIN",
      isActive: true,
    },
  });
  console.log(`- AdminUser ready: ${adminEmail}`);

  // 2. Replace old static demo slugs and upsert the 4 matched Mekong Delta 3D products
  const oldDemoSlugs = [
    "den-tre-dan-sinh-thai-tay-do",
    "binh-gom-hoa-tiet-song-hau",
    "mo-hinh-ghe-cho-noi-cai-rang",
    "bo-qua-tang-ocop-nong-san-xanh",
  ];
  await prisma.product.deleteMany({ where: { slug: { in: oldDemoSlugs } } });

  const productIdBySlug = new Map<string, string>();
  for (let i = 0; i < PRODUCTS.length; i++) {
    const p = PRODUCTS[i];
    const row = await prisma.product.upsert({
      where: { slug: p.slug },
      update: {
        name: p.name,
        category: p.category,
        categoryLabel: p.categoryLabel,
        categoryColor: p.categoryColor,
        origin: p.origin,
        verified: p.verified,
        verifiedLabel: p.verifiedLabel,
        summary: p.summary,
        story: p.story,
        producer: p.producer,
        moq: p.moq,
        certification: p.certification,
        traceabilityCode: p.traceabilityCode,
        traceabilitySteps: p.traceabilitySteps,
        posterUrl: p.image,
        glbUrl: p.glb,
        glbMobileUrl: p.glbMobile ?? null,
        usdzUrl: p.usdz ?? null,
        glbMeta: p.glbInfo,
        ttsScript: p.ttsScript,
        sortOrder: i,
      },
      create: {
        slug: p.slug,
        name: p.name,
        category: p.category,
        categoryLabel: p.categoryLabel,
        categoryColor: p.categoryColor,
        origin: p.origin,
        verified: p.verified,
        verifiedLabel: p.verifiedLabel,
        summary: p.summary,
        story: p.story,
        producer: p.producer,
        moq: p.moq,
        certification: p.certification,
        traceabilityCode: p.traceabilityCode,
        traceabilitySteps: p.traceabilitySteps,
        posterUrl: p.image,
        glbUrl: p.glb,
        glbMobileUrl: p.glbMobile ?? null,
        usdzUrl: p.usdz ?? null,
        glbMeta: p.glbInfo,
        ttsScript: p.ttsScript,
        status: "PUBLISHED",
        sortOrder: i,
      },
    });
    productIdBySlug.set(p.slug, row.id);
  }
  console.log(`- Seeded ${PRODUCTS.length} 3D products.`);

  // 3. Seed Tour 360° Scenes & Product Links
  for (let i = 0; i < TOUR_360_SCENES.length; i++) {
    const s = TOUR_360_SCENES[i];
    const sceneRow = await prisma.tourScene.upsert({
      where: { slug: s.id },
      update: {},
      create: {
        slug: s.id,
        number: s.number,
        title: s.title,
        tagline: s.tagline,
        location: s.location,
        zone: s.zone,
        zoneColor: s.zoneColor,
        thumbnailUrl: s.thumbnail,
        tourSourceType: "EXTERNAL_URL",
        tourEntryUrl: s.tourUrl,
        description: s.description,
        intro: s.intro,
        storyLead: s.storyLead,
        storyBlocks: s.storyBlocks as unknown as Prisma.InputJsonValue,
        steps: s.steps as unknown as Prisma.InputJsonValue,
        metrics: s.metrics as unknown as Prisma.InputJsonValue,
        ttsScript: s.ttsScript,
        status: "PUBLISHED",
        sortOrder: i,
      },
    });

    for (let j = 0; j < s.relatedProductSlugs.length; j++) {
      const prodId = productIdBySlug.get(s.relatedProductSlugs[j]);
      if (!prodId) continue;
      await prisma.tourSceneProduct.upsert({
        where: {
          tourSceneId_productId: {
            tourSceneId: sceneRow.id,
            productId: prodId,
          },
        },
        update: { sortOrder: j },
        create: {
          tourSceneId: sceneRow.id,
          productId: prodId,
          sortOrder: j,
        },
      });
    }
  }
  console.log(`- Seeded ${TOUR_360_SCENES.length} 360° tour scenes.`);
  console.log("Seed completed successfully!");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
