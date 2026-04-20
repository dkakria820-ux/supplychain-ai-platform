const express = require("express");
const router = express.Router();
const prisma = require("../db/prisma");
const authMiddleware = require("../middleware/auth.middleware");

router.get("/", authMiddleware, async (req, res) => {
  try {
    const shipments = await prisma.shipment.findMany();

    const alerts = [];

    shipments.forEach((s) => {
      // HIGH RISK
      if (s.priority === "High" && s.status !== "Delivered") {
        alerts.push({
          type: "RISK",
          message: `High priority shipment #${s.id} is active`,
        });
      }

      // DELAY
      if (s.status === "Delayed") {
        alerts.push({
          type: "DELAY",
          message: `Shipment #${s.id} is delayed`,
        });
      }
    });

    res.json(alerts);
  } catch (error) {
    console.error("GET /api/alerts error:", error);
    res.status(500).json({ error: "Failed to generate alerts" });
  }
});

module.exports = router;