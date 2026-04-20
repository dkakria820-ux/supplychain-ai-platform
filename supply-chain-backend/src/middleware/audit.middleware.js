const prisma = require("../db/prisma");

async function createAuditLog(req, action, entityType, entityId = null) {
  try {
    await prisma.auditLog.create({
      data: {
        userId: req.user?.id ? String(req.user.id) : null,
        action,
        entityType,
        entityId: entityId ? String(entityId) : null,
        method: req.method,
        path: req.originalUrl,
        ipAddress: req.ip || null,
      },
    });
  } catch (error) {
    console.error("Audit log error:", error);
  }
}

module.exports = createAuditLog;