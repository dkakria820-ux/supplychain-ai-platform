const express = require("express");
const router = express.Router();
const prisma = require("../db/prisma");
const createAuditLog = require("../middleware/audit.middleware");

router.get("/", async (req, res) => {
  try {
    const partners = await prisma.partner.findMany({
      orderBy: { createdAt: "desc" },
    });

    res.json(partners);
  } catch (error) {
    console.error("GET /api/partners error:", error);
    res.status(500).json({ error: "Failed to fetch partners" });
  }
});

router.post("/", async (req, res) => {
  try {
    const {
      name,
      type,
      contact,
      region,
      rating,
      onTimeRate,
      status,
    } = req.body;

    if (
      !name ||
      !type ||
      !contact ||
      !region ||
      rating === undefined ||
      onTimeRate === undefined ||
      !status
    ) {
      return res.status(400).json({ error: "All partner fields are required" });
    }

    const partner = await prisma.partner.create({
      data: {
        name,
        type,
        contact,
        region,
        rating: Number(rating),
        onTimeRate: Number(onTimeRate),
        status,
      },
    });

    await createAuditLog(req, "CREATE", "PARTNER", partner.id);

    res.status(201).json(partner);
  } catch (error) {
    console.error("POST /api/partners error:", error);
    res.status(500).json({ error: "Failed to create partner" });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    const {
      name,
      type,
      contact,
      region,
      rating,
      onTimeRate,
      status,
    } = req.body;

    if (
      !name ||
      !type ||
      !contact ||
      !region ||
      rating === undefined ||
      onTimeRate === undefined ||
      !status
    ) {
      return res.status(400).json({ error: "All partner fields are required" });
    }

    const updatedPartner = await prisma.partner.update({
      where: { id },
      data: {
        name,
        type,
        contact,
        region,
        rating: Number(rating),
        onTimeRate: Number(onTimeRate),
        status,
      },
    });

    await createAuditLog(req, "UPDATE", "PARTNER", updatedPartner.id);

    res.json(updatedPartner);
  } catch (error) {
    console.error("PUT /api/partners/:id error:", error);
    res.status(500).json({ error: "Failed to update partner" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    await prisma.partner.delete({
      where: { id },
    });

    await createAuditLog(req, "DELETE", "PARTNER", id);

    res.json({ message: "Partner deleted successfully" });
  } catch (error) {
    console.error("DELETE /api/partners/:id error:", error);
    res.status(500).json({ error: "Failed to delete partner" });
  }
});

module.exports = router;