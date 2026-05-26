const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const { createInvestment } = require("../controllers/investmentController");

const router = express.Router();
router.post("/", authMiddleware, createInvestment);

module.exports = router;
