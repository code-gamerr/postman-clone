import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("password123", 12);

  const user = await prisma.user.upsert({
    where: { email: "alex@nova.dev" },
    update: {},
    create: {
      name: "Alex Chen",
      email: "alex@nova.dev",
      passwordHash,
      emailVerified: new Date(),
    },
  });

  const org = await prisma.organization.upsert({
    where: { slug: "nova-engineering" },
    update: {},
    create: {
      name: "Nova Engineering",
      slug: "nova-engineering",
      description: "Demo organization for Arcflow",
    },
  });

  await prisma.organizationMember.upsert({
    where: { organizationId_userId: { organizationId: org.id, userId: user.id } },
    update: {},
    create: { organizationId: org.id, userId: user.id, role: "ORG_ADMIN" },
  });

  const workspaces = [
    { name: "Payment Platform", slug: "payment-platform" },
    { name: "User Service", slug: "user-service" },
    { name: "AI Infrastructure", slug: "ai-infrastructure" },
    { name: "Mobile Backend", slug: "mobile-backend" },
  ];

  for (const ws of workspaces) {
    const workspace = await prisma.workspace.upsert({
      where: { organizationId_slug: { organizationId: org.id, slug: ws.slug } },
      update: {},
      create: {
        organizationId: org.id,
        name: ws.name,
        slug: ws.slug,
        visibility: "INTERNAL",
      },
    });

    await prisma.workspaceMember.upsert({
      where: { workspaceId_userId: { workspaceId: workspace.id, userId: user.id } },
      update: {},
      create: { workspaceId: workspace.id, userId: user.id, role: "WORKSPACE_ADMIN" },
    });
  }

  console.log("Seed complete: alex@nova.dev / password123");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
