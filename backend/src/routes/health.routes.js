const express = require("express");
const { getHealth } = require("../controllers/health.controller");

const router = express.Router();

/**
 * GET /api/health
 * Public — no authentication required.
 */
router.get("/", getHealth);

module.exports = router;
