const express = require("express");
const router = express.Router();
const prisma = require("../db/prisma");
const authMiddleware = require("../middleware/auth.middleware.js");

function calculateRiskScore(shipment) {
  let riskScore = 0;
  const reasons = [];

  if (shipment.priority === "High") {
    riskScore += 25;
    reasons.push("High priority shipment");
  }

  if (shipment.status === "Delayed") {
    riskScore += 30;
    reasons.push("Shipment already delayed");
  }

  if (shipment.mode === "Sea") {
    riskScore += 10;
    reasons.push("Sea transport has longer disruption window");
  }

  if (shipment.mode === "Air") {
    riskScore += 5;
    reasons.push("Air transport has moderate schedule dependency");
  }

  if (
    shipment.origin &&
    shipment.destination &&
    shipment.origin.toLowerCase() !== shipment.destination.toLowerCase()
  ) {
    riskScore += 10;
    reasons.push("Long-distance route");
  }

  if (shipment.status === "Booked") {
    riskScore += 5;
    reasons.push("Shipment just entered pipeline");
  }

  let riskLevel = "Low";
  if (riskScore >= 60) riskLevel = "High";
  else if (riskScore >= 30) riskLevel = "Medium";

  return { riskScore, riskLevel, reasons };
}

function calculateDelayPrediction(shipment) {
  let probability = 0.1;
  const factors = [];

  if (shipment.priority === "High") {
    probability += 0.15;
    factors.push("High priority needs tighter timing");
  }

  if (shipment.status === "Booked") {
    probability += 0.1;
    factors.push("Shipment not yet in transit");
  }

  if (shipment.status === "In Transit") {
    probability += 0.2;
    factors.push("Shipment currently moving through network");
  }

  if (shipment.status === "Delayed") {
    probability += 0.4;
    factors.push("Shipment already delayed");
  }

  if (shipment.mode === "Sea") {
    probability += 0.2;
    factors.push("Sea shipment has longer uncertainty");
  }

  if (shipment.mode === "Road") {
    probability += 0.1;
    factors.push("Road shipment exposed to route disruption");
  }

  if (probability > 0.95) probability = 0.95;

  let label = "Low";
  if (probability >= 0.7) label = "High";
  else if (probability >= 0.4) label = "Medium";

  return {
    delayProbability: Number((probability * 100).toFixed(0)),
    delayRisk: label,
    factors,
  };
}

router.get("/shipment/:id/risk", authMiddleware, async (req, res) => {
  try {
    const id = Number(req.params.id);

    const shipment = await prisma.shipment.findUnique({
      where: { id },
    });

    if (!shipment) {
      return res.status(404).json({ error: "Shipment not found" });
    }

    const result = calculateRiskScore(shipment);

    res.json(result);
  } catch (error) {
    console.error("GET /api/ai/shipment/:id/risk error:", error);
    res.status(500).json({ error: "Failed to calculate risk score" });
  }
});

router.get("/shipment/:id/delay", authMiddleware, async (req, res) => {
  try {
    const id = Number(req.params.id);

    const shipment = await prisma.shipment.findUnique({
      where: { id },
    });

    if (!shipment) {
      return res.status(404).json({ error: "Shipment not found" });
    }

    const result = calculateDelayPrediction(shipment);

    res.json(result);
  } catch (error) {
    console.error("GET /api/ai/shipment/:id/delay error:", error);
    res.status(500).json({ error: "Failed to calculate delay prediction" });
  }
});

module.exports = router;