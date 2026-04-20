const express = require("express");
const router = express.Router();
const prisma = require("../db/prisma");
const authMiddleware = require("../middleware/auth.middleware");

router.get("/", authMiddleware, async (req, res) => {
  try {
    const logs = await prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    res.json(logs);
  } catch (error) {
    console.error("GET /api/audit error:", error);
    res.status(500).json({ error: "Failed to fetch audit logs" });
  }
});

module.exports = router;