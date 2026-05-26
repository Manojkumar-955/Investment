const { getPlanConfig } = require("../services/roiService");
const Investment = require("../models/Investment");
const User = require("../models/User");

const createInvestment = async (req, res, next) => {
  try {
    const { amount, plan } = req.body;
    if (!amount || !plan) {
      return res.status(400).json({ message: "Amount and plan are required" });
    }

    const config = getPlanConfig(plan);
    const startDate = new Date();
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + config.durationDays - 1);

    const investment = await Investment.create({
      user: req.user._id,
      amount,
      plan,
      dailyRoiPercent: config.dailyRoiPercent,
      startDate,
      endDate,
      status: "active",
    });

    req.user.totalInvested += amount;
    await req.user.save();

    res.status(201).json({ investment });
  } catch (error) {
    next(error);
  }
};

module.exports = { createInvestment };
