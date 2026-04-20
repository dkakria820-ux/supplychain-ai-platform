const express = require("express");
const { checkSchema } = require("express-validator");
const router = express.Router();
const prisma = require("../db/prisma");
const validateRequest = require("../middleware/validate.middleware");
const createAuditLog = require("../middleware/audit.middleware");

const shipmentValidation = checkSchema({
  cargo: {
    in: ["body"],
    trim: true,
    notEmpty: true,
    errorMessage: "Cargo is required",
  },
  mode: {
    in: ["body"],
    trim: true,
    notEmpty: true,
    errorMessage: "Mode is required",
  },
  client: {
    in: ["body"],
    trim: true,
    notEmpty: true,
    errorMessage: "Client is required",
  },
  origin: {
    in: ["body"],
    trim: true,
    notEmpty: true,
    errorMessage: "Origin is required",
  },
  destination: {
    in: ["body"],
    trim: true,
    notEmpty: true,
    errorMessage: "Destination is required",
  },
  eta: {
    in: ["body"],
    trim: true,
    notEmpty: true,
    errorMessage: "ETA is required",
  },
  priority: {
    in: ["body"],
    isIn: {
      options: [["Low", "Medium", "High"]],
    },
    errorMessage: "Priority must be Low, Medium, or High",
  },
  status: {
    in: ["body"],
    isIn: {
      options: [["Booked", "In Transit", "Delivered", "Delayed"]],
    },
    errorMessage: "Invalid shipment status",
  },
});

const shipmentStatusValidation = checkSchema({
  status: {
    in: ["body"],
    isIn: {
      options: [["Booked", "In Transit", "Delivered", "Delayed"]],
    },
    errorMessage: "Invalid shipment status",
  },
});

router.get("/", async (req, res) => {
  try {
    const shipments = await prisma.shipment.findMany({
      orderBy: { createdAt: "desc" },
    });

    res.json(shipments);
  } catch (error) {
    console.error("GET /api/shipments error:", error);
    res.status(500).json({ error: "Failed to fetch shipments" });
  }
});

router.post("/", shipmentValidation, validateRequest, async (req, res) => {
  try {
    const {
      cargo,
      mode,
      client,
      origin,
      destination,
      eta,
      priority,
      status,
    } = req.body;

    const shipment = await prisma.shipment.create({
      data: {
        cargo,
        mode,
        client,
        origin,
        destination,
        eta,
        priority,
        status,
      },
    });

    await createAuditLog(req, "CREATE", "SHIPMENT", shipment.id);

    res.status(201).json(shipment);
  } catch (error) {
    console.error("POST /api/shipments error:", error);
    res.status(500).json({ error: "Failed to create shipment" });
  }
});

router.put("/:id", shipmentValidation, validateRequest, async (req, res) => {
  try {
    const id = Number(req.params.id);

    const {
      cargo,
      mode,
      client,
      origin,
      destination,
      eta,
      priority,
      status,
    } = req.body;

    const updatedShipment = await prisma.shipment.update({
      where: { id },
      data: {
        cargo,
        mode,
        client,
        origin,
        destination,
        eta,
        priority,
        status,
      },
    });

    await createAuditLog(req, "UPDATE", "SHIPMENT", updatedShipment.id);

    res.json(updatedShipment);
  } catch (error) {
    console.error("PUT /api/shipments/:id error:", error);
    res.status(500).json({ error: "Failed to update shipment" });
  }
});

router.patch("/:id/status", shipmentStatusValidation, validateRequest, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { status } = req.body;

    const updatedShipment = await prisma.shipment.update({
      where: { id },
      data: { status },
    });

    await createAuditLog(req, "UPDATE_STATUS", "SHIPMENT", updatedShipment.id);

    res.json(updatedShipment);
  } catch (error) {
    console.error("PATCH /api/shipments/:id/status error:", error);
    res.status(500).json({ error: "Failed to update shipment status" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    await prisma.shipment.delete({
      where: { id },
    });

    await createAuditLog(req, "DELETE", "SHIPMENT", id);

    res.json({ message: "Shipment deleted successfully" });
  } catch (error) {
    console.error("DELETE /api/shipments/:id error:", error);
    res.status(500).json({ error: "Failed to delete shipment" });
  }
});

module.exports = router;