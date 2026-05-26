const User = require("../models/User");
const Investment = require("../models/Investment");
const LEVEL_PERCENTAGE = require("../config/levelIncome");
/**
 * Build referral tree up to 3 levels
 * Each child includes referredBy so frontend can calculate level income
 */
const calculateLevelIncome = async (userId, level = 1) => {
  if (level > 3) return 0;

  const referrals = await User.find({ referredBy: userId }).select("_id");

  let levelIncome = 0;

  for (const referral of referrals) {
    // Fetch active investments of referred user
    const investments = await Investment.find({
      user: referral._id,
      status: "active",
    });

    const totalInvestment = investments.reduce(
      (sum, inv) => sum + inv.amount,
      0
    );

    // Apply percentage
    levelIncome += totalInvestment * LEVEL_PERCENTAGE[level];

    // Recursive call for next level
    levelIncome += await calculateLevelIncome(referral._id, level + 1);
  }

  return levelIncome;
};
const buildReferralTree = async (userId, depth = 0) => {
  if (depth >= 3) return [];

  const referrals = await User.find({ referredBy: userId }).select(
    "_id name email referralCode createdAt referredBy",
  );

  return Promise.all(
    referrals.map(async (referral) => ({
      id: referral._id.toString(),
      name: referral.name,
      email: referral.email,
      referralCode: referral.referralCode,
      referredBy: referral.referredBy?.toString() || null,
      createdAt: referral.createdAt,
      referrals: await buildReferralTree(referral._id, depth + 1),
    })),
  );
};

/**
 * GET referral tree with ROOT USER included
 */
const getReferralTree = async (req, res, next) => {
  try {
    // Fetch root user
    const rootUser = await User.findById(req.user._id).select(
      "_id name email referralCode createdAt",
    );

    if (!rootUser) {
      return res.status(404).json({ message: "User not found" });
    }

    const tree = [
  {
    id: rootUser._id.toString(),
    name: rootUser.name,
    email: rootUser.email,
    referralCode: rootUser.referralCode,
    referredBy: rootUser.referredBy?.toString() || null, // ✅ ADD THIS
    createdAt: rootUser.createdAt,
    referrals: await buildReferralTree(rootUser._id),
  },
];
    res.json({ tree });
  } catch (error) {
    next(error);
  }
};
const getReferralIncome = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const level1 = await calculateLevelIncome(userId, 1);
    const level2 = await calculateLevelIncome(userId, 2);
    const level3 = await calculateLevelIncome(userId, 3);

    res.json({
      userId,
      income: {
        level1,
        level2,
        level3,
        total: level1 + level2 + level3,
      },
    });
  } catch (error) {
    next(error);
  }
};
module.exports = { getReferralTree,getReferralIncome };
