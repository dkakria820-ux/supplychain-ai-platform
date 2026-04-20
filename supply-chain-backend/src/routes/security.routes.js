const express = require("express");
const router = express.Router();
const prisma = require("../db/prisma");
const authMiddleware = require("../middleware/auth.middleware");
const roleMiddleware = require("../middleware/role.middleware");

router.get(
  "/",
  authMiddleware,
  roleMiddleware(["Admin", "Security Analyst"]),
  async (req, res) => {
    try {
      const suspiciousActivities = await prisma.securityEvent.findMany({
        orderBy: { createdAt: "desc" },
      });

      const blockedFiles = await prisma.blockedFile.findMany({
        orderBy: { createdAt: "desc" },
      });

      const overview = {
        fraudScore: "78/100",
        threatLevel: "Elevated",
        suspiciousEvents: suspiciousActivities.length,
        blockedFiles: blockedFiles.length,
        safeUploadRate: "96%",
        lastAudit: "5 min ago",
      };

      res.json({
        overview,
        suspiciousActivities,
        blockedFiles,
      });
    } catch (error) {
      console.error("GET /api/security error:", error);
      res.status(500).json({ error: "Failed to fetch security data" });
    }
  }
);

router.post("/event", async (req, res) => {
  try {
    const { user, activity, severity, status } = req.body;

    if (!user || !activity || !severity || !status) {
      return res.status(400).json({ error: "All security event fields are required" });
    }

    const event = await prisma.securityEvent.create({
      data: {
        user,
        activity,
        severity,
        status,
      },
    });

    res.status(201).json(event);
  } catch (error) {
    console.error("POST /api/security/event error:", error);
    res.status(500).json({ error: "Failed to create security event" });
  }
});

router.post("/blocked-file", async (req, res) => {
  try {
    const { file, uploader, malwareRisk, action } = req.body;

    if (!file || !uploader || !malwareRisk || !action) {
      return res.status(400).json({ error: "All blocked file fields are required" });
    }

    const blockedFile = await prisma.blockedFile.create({
      data: {
        file,
        uploader,
        malwareRisk,
        action,
      },
    });

    res.status(201).json(blockedFile);
  } catch (error) {
    console.error("POST /api/security/blocked-file error:", error);
    res.status(500).json({ error: "Failed to create blocked file" });
  }
});

module.exports = router;