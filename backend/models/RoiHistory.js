const mongoose = require("mongoose");

const roiHistorySchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  investment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Investment",
    required: true,
    index: true,
  },
  amount: { type: Number, required: true },
  date: { type: Date, required: true, index: true },
  createdAt: { type: Date, default: Date.now },
});

roiHistorySchema.index({ investment: 1, date: 1 }, { unique: true });

module.exports = mongoose.model("RoiHistory", roiHistorySchema);
