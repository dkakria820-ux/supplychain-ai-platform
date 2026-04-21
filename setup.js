#!/usr/bin/env node
/**
 * Complete Setup Script for Supply Chain AI
 * Handles all dependencies and database initialization
 */

const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const colors = {
  reset: "\x1b[0m",
  green: "\x1b[32m",
  red: "\x1b[31m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  cyan: "\x1b[36m",
};

function log(message, color = "reset") {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logSection(title) {
  log("\n" + "=".repeat(60), "cyan");
  log(`  ${title}`, "cyan");
  log("=".repeat(60) + "\n", "cyan");
}

function executeStep(name, command, critical = true) {
  try {
    log(`📋 ${name}...`, "blue");
    execSync(command, { stdio: "inherit", cwd: process.cwd() });
    log(`✅ ${name} completed!\n`, "green");
    return true;
  } catch (error) {
    if (critical) {
      log(`❌ ${name} failed!`, "red");
      log(`Error: ${error.message}\n`, "red");
      return false;
    } else {
      log(`⚠️  ${name} had issues (non-critical)\n`, "yellow");
      return true;
    }
  }
}

async function main() {
  logSection("🚀 SUPPLY CHAIN AI - COMPLETE SETUP");

  const backendDir = path.join(__dirname, "supply-chain-backend");
  const frontendDir = path.join(__dirname, "supply-chain-app");

  // Check if directories exist
  if (!fs.existsSync(backendDir) || !fs.existsSync(frontendDir)) {
    log("❌ Backend or Frontend directory not found!", "red");
    log("   Please run this script from the project root.", "red");
    process.exit(1);
  }

  let hasErrors = false;

  // Backend Setup
  logSection("🔧 BACKEND SETUP");

  process.chdir(backendDir);

  if (!executeStep("Install Backend Dependencies", "npm install", true)) {
    hasErrors = true;
  }

  if (
    !executeStep(
      "Generate Prisma Client",
      "npm run prisma:generate",
      true
    )
  ) {
    hasErrors = true;
  }

  if (!executeStep("Create Database", "npm run prisma:migrate", true)) {
    hasErrors = true;
  }

  if (!executeStep("Seed Test Data", "npm run seed", false)) {
    log("⚠️  Could not seed database automatically", "yellow");
    log("   You can seed manually with: npm run seed\n", "yellow");
  }

  // Frontend Setup
  logSection("🎨 FRONTEND SETUP");

  process.chdir(frontendDir);

  if (!executeStep("Install Frontend Dependencies", "npm install", true)) {
    hasErrors = true;
  }

  // Summary
  logSection("📊 SETUP SUMMARY");

  if (hasErrors) {
    log("❌ Setup encountered errors. Please check above.", "red");
    log(
      "\n   Run the following commands manually:",
      "yellow"
    );
    log(
      "   cd supply-chain-backend && npm run dev",
      "yellow"
    );
    log(
      "   (in another terminal) cd supply-chain-app && npm run dev",
      "yellow"
    );
    process.exit(1);
  } else {
    log("✅ All setup steps completed successfully!", "green");
    log("\n📋 NEXT STEPS:\n", "cyan");

    log("1. Start the Backend Server:", "cyan");
    log("   cd supply-chain-backend", "yellow");
    log("   npm run dev\n", "yellow");

    log("2. Start the Frontend Server (new terminal):", "cyan");
    log("   cd supply-chain-app", "yellow");
    log("   npm run dev\n", "yellow");

    log("3. Open your browser:", "cyan");
    log("   http://localhost:5173\n", "yellow");

    log("4. Login with Test Credentials:", "cyan");
    log("   Email: dhruv@test.com", "yellow");
    log("   Password: 123456\n", "yellow");

    log(
      "✨ You're all set! The application should be ready to use.",
      "green"
    );
    log(
      "📖 See LOGIN_FIX.md for detailed documentation.",
      "cyan"
    );
  }
}

main().catch((error) => {
  log(`❌ Unexpected error: ${error.message}`, "red");
  process.exit(1);
});
