const Investment = require("../models/Investment");
const RoiHistory = require("../models/RoiHistory");
const ReferralIncome = require("../models/ReferralIncome");
const { normalizeDate } = require("../services/roiService");

const getDashboard = async (req, res, next) => {
  try {
    const userId = req.user._id;
    console.log(userId)
    const today = normalizeDate(new Date());

    const investments = await Investment.find({ user: userId }).sort({
      createdAt: -1,
    });
    console.log(investments)

    const roiAggregation = await RoiHistory.aggregate([
      { $match: { user: userId } },
      {
        $group: {
          _id: null,
          totalRoi: { $sum: "$amount" },
          todayRoi: {
            $sum: { $cond: [{ $eq: ["$date", today] }, "$amount", 0] },
          },
        },
      },
    ]);

    const referralAggregation = await ReferralIncome.aggregate([
      { $match: { user: userId } },
      { $group: { _id: null, totalLevelIncome: { $sum: "$amount" } } },
    ]);

    const totalInvested = investments.reduce((sum, inv) => sum + inv.amount, 0);
    const totalRoi = roiAggregation[0]?.totalRoi || 0;
    const todayRoi = roiAggregation[0]?.todayRoi || 0;
    const totalLevelIncome = referralAggregation[0]?.totalLevelIncome || 0;

    const referralCount = await require("../models/User").countDocuments({
      referredBy: userId,
    });

    res.json({
      investments,
      totals: {
        totalInvested,
        totalRoi,
        todayRoi,
        totalLevelIncome,
        referralCount,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDashboard };
