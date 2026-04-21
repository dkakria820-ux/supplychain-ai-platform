const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { checkSchema } = require("express-validator");
const prisma = require("../db/prisma");
const validateRequest = require("../middleware/validate.middleware");
const { authLimiter } = require("../middleware/ratelimit.middleware");
const createAuditLog = require("../middleware/audit.middleware");
const authMiddleware = require("../middleware/auth.middleware");

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET;

const loginValidation = checkSchema({
  email: {
    in: ["body"],
    isEmail: true,
    normalizeEmail: true,
    errorMessage: "Valid email is required",
  },
  password: {
    in: ["body"],
    isLength: {
      options: { min: 6 },
    },
    errorMessage: "Password must be at least 6 characters",
  },
});

router.post(
  "/login",
  authLimiter,
  loginValidation,
  validateRequest,
  async (req, res) => {
    try {
      if (!JWT_SECRET) {
        console.error("JWT_SECRET is not configured");
        return res.status(500).json({ error: "Server configuration error" });
      }

      const { email, password } = req.body;

      const user = await prisma.user.findUnique({
        where: { email },
      });

      if (!user) {
        await createAuditLog(req, "LOGIN_FAILED", "AUTH", null);
        return res.status(401).json({ error: "Invalid email or password" });
      }

      const isMatch = await bcrypt.compare(password, user.password);

      if (!isMatch) {
        await createAuditLog(req, "LOGIN_FAILED", "AUTH", user.id);
        return res.status(401).json({ error: "Invalid email or password" });
      }

      const token = jwt.sign(
        {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
        JWT_SECRET,
        { expiresIn: "7d" }
      );

      req.user = {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      };

      await createAuditLog(req, "LOGIN_SUCCESS", "AUTH", user.id);

      res.json({
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      });
    } catch (error) {
      console.error("POST /api/auth/login error:", error.message || error);
      res.status(500).json({ error: "Login failed. Please try again." });
    }
  }
);

router.get("/me", authMiddleware, async (req, res) => {
  try {
    res.json({
      id: req.user.id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
    });
  } catch (error) {
    console.error("GET /api/auth/me error:", error);
    res.status(500).json({ error: "Failed to fetch current user" });
  }
});

module.exports = router;