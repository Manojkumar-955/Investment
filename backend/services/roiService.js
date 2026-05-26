const Investment = require("../models/Investment");
const RoiHistory = require("../models/RoiHistory");
const ReferralIncome = require("../models/ReferralIncome");
const User = require("../models/User");

const PLAN_CONFIG = {
  basic: { dailyRoiPercent: 1.0, durationDays: 30 },
  silver: { dailyRoiPercent: 1.2, durationDays: 60 },
  gold: { dailyRoiPercent: 1.5, durationDays: 90 },
};

const normalizeDate = (date) => {
  const normalized = new Date(date);
  normalized.setHours(0, 0, 0, 0);
  return normalized;
};

const getPlanConfig = (plan) => {
  const config = PLAN_CONFIG[plan];
  if (!config) {
    throw new Error("Invalid plan. Choose basic, silver, or gold.");
  }
  return config;
};

const calculateDailyRoi = (amount, percent) => {
  return Number(((amount * percent) / 100).toFixed(2));
};

const findReferralAncestors = async (userId, maxLevels = 3) => {
  const ancestors = [];
  let current = await User.findById(userId).select("referredBy");

  while (current && current.referredBy && ancestors.length < maxLevels) {
    const parent = await User.findById(current.referredBy);
    if (!parent) break;
    ancestors.push(parent);
    current = parent;
  }

  return ancestors;
};

const distributeReferralIncome = async (
  sourceUser,
  investment,
  roiAmount,
  date,
) => {
  const percentages = [0.08, 0.04, 0.02];
  const ancestors = await findReferralAncestors(sourceUser._id);

  for (let index = 0; index < ancestors.length; index += 1) {
    const ancestor = ancestors[index];
    const amount = Number((roiAmount * percentages[index]).toFixed(2));
    if (amount <= 0) continue;

    const existing = await ReferralIncome.findOne({
      user: ancestor._id,
      sourceUser: sourceUser._id,
      investment: investment._id,
      date,
    });

    if (existing) {
      continue;
    }

    await ReferralIncome.create({
      user: ancestor._id,
      sourceUser: sourceUser._id,
      investment: investment._id,
      level: index + 1,
      amount,
      date,
    });

    ancestor.walletBalance += amount;
    ancestor.totalLevelIncome += amount;
    await ancestor.save();
  }
};

const processInvestmentDailyRoi = async (investment, date) => {
  const normalizedDate = normalizeDate(date);
  const existing = await RoiHistory.findOne({
    investment: investment._id,
    date: normalizedDate,
  });
  if (existing) {
    return null;
  }

  const roiAmount = calculateDailyRoi(
    investment.amount,
    investment.dailyRoiPercent,
  );
  const user = await User.findById(investment.user);
  if (!user) {
    throw new Error("Investment owner not found");
  }

  await RoiHistory.create({
    user: user._id,
    investment: investment._id,
    amount: roiAmount,
    date: normalizedDate,
  });

  user.walletBalance += roiAmount;
  user.totalRoiIncome += roiAmount;
  await user.save();

  investment.totalRoiPaid += roiAmount;
  if (
    normalizeDate(investment.endDate).getTime() === normalizedDate.getTime()
  ) {
    investment.status = "completed";
  }
  await investment.save();

  await distributeReferralIncome(user, investment, roiAmount, normalizedDate);
  return roiAmount;
};

const runDailyRoiJob = async () => {
  const today = normalizeDate(new Date());

  await Investment.updateMany(
    { status: "active", endDate: { $lt: today } },
    { status: "completed" },
  );

  const activeInvestments = await Investment.find({
    status: "active",
    startDate: { $lte: today },
    endDate: { $gte: today },
  });

  for (const investment of activeInvestments) {
    try {
      await processInvestmentDailyRoi(investment, today);
    } catch (error) {
      console.error(
        `Failed to process ROI for investment ${investment._id}:`,
        error.message,
      );
    }
  }
};

const startDailyRoiScheduler = () => {
  const cron = require("node-cron");
  cron.schedule(
    "0 0 * * *",
    async () => {
      console.log("Running daily ROI scheduler");
      await runDailyRoiJob();
    },
    {
      timezone: process.env.CRON_TIMEZONE || "UTC",
    },
  );
};

module.exports = {
  PLAN_CONFIG,
  getPlanConfig,
  normalizeDate,
  runDailyRoiJob,
  startDailyRoiScheduler,
};
