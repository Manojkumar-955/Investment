/**
 * Business logic helpers for investment ROI and referral level income.
 *
 * USERS:
 * { id, name, balance, referredBy }
 *
 * INVESTMENTS:
 * { id, userId, amount, dailyRoiRate, active }
 */

// -------------------- UTILITIES --------------------

const toId = (v) => (v === undefined || v === null ? "" : String(v));

const normalizeUser = (u) => ({
  ...u,
  id: toId(u.id || u._id),
  referredBy: u.referredBy
    ? toId(u.referredBy)
    : u.referred_by
      ? toId(u.referred_by)
      : u.sponsorId
        ? toId(u.sponsorId)
        : u.sponsor_id
          ? toId(u.sponsor_id)
          : null,
  balance: Number(u.balance) || 0,
});

// -------------------- FLATTEN TREE --------------------

export const flattenReferralTreeWithParent = (
  nodes,
  parentId = null,
  result = [],
) => {
  if (!Array.isArray(nodes)) return result;

  for (const node of nodes) {
    const userId = String(node.id || node._id);

    result.push({
      id: userId,
      name: node.name,
      email: node.email,
      referralCode: node.referralCode,
      referredBy: node.referredBy ?? parentId ?? null, // ✅ FIX
    });

    if (Array.isArray(node.referrals)) {
      flattenReferralTreeWithParent(node.referrals, userId, result);
    }
  }

  return result;
};
// -------------------- ROI --------------------

export const calculateDailyRoiForInvestment = (investment) => {
  if (!investment || !investment.active) return 0;

  const amount = Number(investment.amount);
  const rate = Number(investment.dailyRoiRate);

  if (amount <= 0 || rate <= 0) return 0;

  return amount * rate;
};

// -------------------- REFERRAL UPLINE --------------------

export const getReferralUpline = (userId, users, maxLevels = 5) => {
  const map = new Map(users.map((u) => [toId(u.id), normalizeUser(u)]));

  const upline = [];
  let current = map.get(toId(userId));
  let level = 0;

  while (current && current.referredBy && level < maxLevels) {
    const sponsor = map.get(toId(current.referredBy));
    if (!sponsor) break;

    upline.push(sponsor);
    current = sponsor;
    level++;
  }

  return upline;
};

// -------------------- LEVEL INCOME --------------------

export const calculateLevelIncome = (
  dailyRoi,
  upline,
  percentages = [0.05, 0.03, 0.02, 0.01, 0.005],
) => {
  if (dailyRoi <= 0 || !Array.isArray(upline)) return [];

  return upline
    .map((user, index) => ({
      userId: user.id,
      level: index + 1,
      amount: dailyRoi * (percentages[index] || 0),
    }))
    .filter((i) => i.amount > 0);
};

// -------------------- MAIN APPLY FUNCTION --------------------

export const applyDailyRoiAndLevelIncome = (
  users,
  investments,
  levelPercentages = [0.05, 0.03, 0.02, 0.01, 0.005],
) => {
  console.log(
    "🔍 USERS",
    users.map((u) => ({
      id: u.id,
      referredBy: u.referredBy,
    })),
  );

  console.log(
    "💰 INVESTMENTS",
    investments.map((i) => ({
      id: i.id,
      userId: i.userId,
      active: i.active,
    })),
  );
  if (!Array.isArray(users) || !Array.isArray(investments)) {
    return {
      users: [],
      dailyRoiPayouts: [],
      levelIncomePayouts: [],
      summary: { totalDailyRoi: 0, totalLevelIncome: 0, totalPayout: 0 },
    };
  }

  // Normalize users into map
  const userMap = new Map(
    users.map((u) => {
      const nu = normalizeUser(u);
      return [nu.id, { ...nu }];
    }),
  );

  const dailyRoiPayouts = [];
  const levelIncomePayouts = [];

  let totalDailyRoi = 0;
  let totalLevelIncome = 0;

  investments
    .filter((inv) => inv && inv.active)
    .forEach((investment) => {
      const investmentUserId = toId(investment.userId || investment.user);

      // ✅ CORRECT DEBUG LOCATION
      console.log("INVESTMENT USER CHECK", {
        investmentId: investment.id,
        investmentUserId,
        existsInUsers: userMap.has(investmentUserId),
      });

      const investor = userMap.get(investmentUserId);
      if (!investor) return;

      const dailyRoi = calculateDailyRoiForInvestment(investment);
      if (dailyRoi <= 0) return;

      // Investor ROI
      investor.balance += dailyRoi;
      totalDailyRoi += dailyRoi;

      dailyRoiPayouts.push({
        investmentId: investment.id,
        userId: investor.id,
        dailyRoi,
      });

      // Level income
      const upline = getReferralUpline(
        investor.id,
        Array.from(userMap.values()),
        levelPercentages.length,
      );
      console.log("🧬 UPLINE DEBUG", {
        investor: investor.name,
        investorId: investor.id,
        referredBy: investor.referredBy,
        upline: upline.map((u) => ({
          id: u.id,
          name: u.name,
          referredBy: u.referredBy,
        })),
      });

      const levelIncomes = calculateLevelIncome(
        dailyRoi,
        upline,
        levelPercentages,
      );

      levelIncomes.forEach((income) => {
        const referrer = userMap.get(income.userId);
        if (!referrer) return;

        referrer.balance += income.amount;
        totalLevelIncome += income.amount;

        levelIncomePayouts.push({
          investmentId: investment.id,
          referrerId: referrer.id,
          level: income.level,
          amount: income.amount,
        });
      });
    });

  return {
    users: Array.from(userMap.values()),
    dailyRoiPayouts,
    levelIncomePayouts,
    summary: {
      totalDailyRoi,
      totalLevelIncome,
      totalPayout: totalDailyRoi + totalLevelIncome,
    },
  };
};
