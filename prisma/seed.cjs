async function main() {
  const { PrismaClient } = await import("@prisma/client");
  const bcrypt = await import("bcryptjs");

  const db = new PrismaClient();

  const hash = await bcrypt.default.hash("admin123", 10);

  await db.user.upsert({
    where: { username: "admin" },
    update: {},
    create: {
      username: "admin",
      passwordHash: hash,
      role: "admin",
    },
  });

  console.log("Seed completed: admin user created");
  await db.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
