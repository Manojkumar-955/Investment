const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const { getReferralTree,getReferralIncome } = require("../controllers/referralController");

const router = express.Router();
router.get("/tree", authMiddleware, getReferralTree);
router.get("/income", authMiddleware, getReferralIncome);

module.exports = router;
