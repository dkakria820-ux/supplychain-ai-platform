const express = require("express");
const router = express.Router();
const prisma = require("../db/prisma");
const authMiddleware = require("../middleware/auth.middleware.js");

router.get("/status-distribution", authMiddleware, async (req, res) => {
  try {
    const shipments = await prisma.shipment.findMany();

    const data = [
      { label: "Booked", value: shipments.filter((s) => s.status === "Booked").length },
      { label: "In Transit", value: shipments.filter((s) => s.status === "In Transit").length },
      { label: "Delivered", value: shipments.filter((s) => s.status === "Delivered").length },
      { label: "Delayed", value: shipments.filter((s) => s.status === "Delayed").length },
    ];

    res.json(data);
  } catch (error) {
    console.error("Analytics status distribution error:", error);
    res.status(500).json({ error: "Failed to load status distribution" });
  }
});

router.get("/priority-distribution", authMiddleware, async (req, res) => {
  try {
    const shipments = await prisma.shipment.findMany();

    const data = [
      { label: "Low", value: shipments.filter((s) => s.priority === "Low").length },
      { label: "Medium", value: shipments.filter((s) => s.priority === "Medium").length },
      { label: "High", value: shipments.filter((s) => s.priority === "High").length },
    ];

    res.json(data);
  } catch (error) {
    console.error("Analytics priority distribution error:", error);
    res.status(500).json({ error: "Failed to load priority distribution" });
  }
});

router.get("/partner-status", authMiddleware, async (req, res) => {
  try {
    const partners = await prisma.partner.findMany();

    const data = [
      { label: "Active", value: partners.filter((p) => p.status === "Active").length },
      { label: "Review", value: partners.filter((p) => p.status === "Review").length },
      { label: "Inactive", value: partners.filter((p) => p.status === "Inactive").length },
    ];

    res.json(data);
  } catch (error) {
    console.error("Analytics partner status error:", error);
    res.status(500).json({ error: "Failed to load partner status analytics" });
  }
});

router.get("/insights", authMiddleware, async (req, res) => {
  try {
    const shipments = await prisma.shipment.findMany();
    const partners = await prisma.partner.findMany();

    const delayedCount = shipments.filter((s) => s.status === "Delayed").length;
    const highPriorityCount = shipments.filter((s) => s.priority === "High").length;
    const activePartners = partners.filter((p) => p.status === "Active").length;

    const insights = [
      `Total shipments in system: ${shipments.length}`,
      `Delayed shipments: ${delayedCount}`,
      `High priority shipments: ${highPriorityCount}`,
      `Active partners: ${activePartners}`,
    ];

    res.json(insights);
  } catch (error) {
    console.error("Analytics insights error:", error);
    res.status(500).json({ error: "Failed to load analytics insights" });
  }
});

module.exports = router;