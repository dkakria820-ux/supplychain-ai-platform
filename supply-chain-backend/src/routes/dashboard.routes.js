const express = require("express");
const router = express.Router();
const prisma = require("../db/prisma");
const authMiddleware = require("../middleware/auth.middleware.js");

router.get("/summary", authMiddleware, async (req, res) => {
  try {
    const totalShipments = await prisma.shipment.count();

    const delivered = await prisma.shipment.count({
      where: { status: "Delivered" },
    });

    const inTransit = await prisma.shipment.count({
      where: { status: "In Transit" },
    });

    const delayed = await prisma.shipment.count({
      where: { status: "Delayed" },
    });

    const totalPartners = await prisma.partner.count();

    const suspiciousActivities = await prisma.securityEvent.count();

    const blockedFiles = await prisma.blockedFile.count();

    res.json({
      totalShipments,
      delivered,
      inTransit,
      delayed,
      totalPartners,
      suspiciousActivities,
      blockedFiles,
    });
  } catch (error) {
    console.error("Dashboard summary error:", error);
    res.status(500).json({ error: "Failed to load dashboard summary" });
  }
});

module.exports = router;