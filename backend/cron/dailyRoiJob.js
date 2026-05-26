const cron = require("node-cron");
const { runDailyRoiJob } = require("../services/roiService");

const startDailyRoiScheduler = () => {
  cron.schedule(
    "0 0 * * *",
    async () => {
      console.log("Starting daily ROI computation");
      try {
        await runDailyRoiJob();
        console.log("Daily ROI completed");
      } catch (error) {
        console.error("Daily ROI scheduler error:", error);
      }
    },
    {
      timezone: process.env.CRON_TIMEZONE || "UTC",
    },
  );
};

module.exports = { startDailyRoiScheduler };
