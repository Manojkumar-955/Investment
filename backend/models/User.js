const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
  },
  passwordHash: { type: String, required: true },
  referralCode: { type: String, unique: true, index: true },
  referredBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  walletBalance: { type: Number, default: 0 },
  totalLevelIncome: { type: Number, default: 0 },
  totalRoiIncome: { type: Number, default: 0 },
  totalInvested: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
});

userSchema.pre("save", function (next) {
  if (!this.referralCode) {
    this.referralCode = `${this.name.toLowerCase().replace(/\s+/g, "_")}_${Math.floor(10000 + Math.random() * 90000)}`;
  }
  next();
});

userSchema.methods.verifyPassword = function (password) {
  return bcrypt.compare(password, this.passwordHash);
};

module.exports = mongoose.model("User", userSchema);
