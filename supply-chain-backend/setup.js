#!/usr/bin/env node

/**
 * Setup script to initialize the application
 * Handles Prisma migrations, database setup, and seeding
 */

const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

console.log("🚀 Starting Supply Chain AI Application Setup...\n");

const steps = [
  {
    name: "Generate Prisma Client",
    cmd: "prisma generate",
    required: true,
  },
  {
    name: "Create/Update Database Schema",
    cmd: "prisma db push --skip-generate",
    required: true,
  },
  {
    name: "Seed Test Data",
    cmd: "node prisma/seed.js",
    required: false,
  },
];

let hasErrors = false;

for (const step of steps) {
  try {
    console.log(`📋 ${step.name}...`);
    execSync(step.cmd, { stdio: "inherit" });
    console.log(`✅ ${step.name} completed!\n`);
  } catch (error) {
    if (step.required) {
      console.error(`❌ ${step.name} failed!`);
      console.error(error.message);
      hasErrors = true;
      break;
    } else {
      console.warn(`⚠️  ${step.name} had issues (non-critical)\n`);
    }
  }
}

if (hasErrors) {
  console.error("\n❌ Setup failed. Please fix errors above.");
  process.exit(1);
} else {
  console.log("\n✅ Setup completed successfully!");
  console.log(
    "🎯 You can now start the application with: npm run dev\n"
  );
}
