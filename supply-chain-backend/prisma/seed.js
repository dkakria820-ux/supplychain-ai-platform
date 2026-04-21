const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  try {
    // Delete existing test users
    await prisma.user.deleteMany({});

    // Hash password
    const hashedPassword = await bcrypt.hash("123456", 10);

    // Create test users
    const users = await prisma.user.createMany({
      data: [
        {
          name: "Dhruv Kakria",
          email: "dhruv@test.com",
          password: hashedPassword,
          role: "Admin",
        },
        {
          name: "Operations Manager",
          email: "ops@test.com",
          password: hashedPassword,
          role: "Operations Manager",
        },
        {
          name: "Security Analyst",
          email: "security@test.com",
          password: hashedPassword,
          role: "Security Analyst",
        },
        {
          name: "Viewer",
          email: "viewer@test.com",
          password: hashedPassword,
          role: "Viewer",
        },
      ],
    });

    console.log("✅ Database seeded successfully!");
    console.log("📧 Test Users Created:");
    console.log("   - dhruv@test.com / 123456 (Admin)");
    console.log("   - ops@test.com / 123456 (Operations Manager)");
    console.log("   - security@test.com / 123456 (Security Analyst)");
    console.log("   - viewer@test.com / 123456 (Viewer)");
  } catch (error) {
    console.error("❌ Seeding failed:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
