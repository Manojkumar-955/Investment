const mongoose = require("mongoose");

const referralIncomeSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  sourceUser: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  investment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Investment",
    required: true,
  },
  level: { type: Number, required: true },
  amount: { type: Number, required: true },
  date: { type: Date, required: true, index: true },
  createdAt: { type: Date, default: Date.now },
});

referralIncomeSchema.index(
  { user: 1, sourceUser: 1, investment: 1, date: 1 },
  { unique: true },
);

module.exports = mongoose.model("ReferralIncome", referralIncomeSchema);
