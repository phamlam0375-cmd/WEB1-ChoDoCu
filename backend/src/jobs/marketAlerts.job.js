"use strict";

const { alertPriceDrops, alertNewListings } = require("../services/marketAlerts.service");
const { settleOffers } = require("../services/offers.service");

const INTERVAL_MS = 60 * 1000;
let timer = null;
let running = false;

const runOnce = async () => {
  if (running) return;
  running = true;
  // Mỗi việc độc lập: một việc lỗi không chặn các việc còn lại.
  for (const task of [settleOffers, alertPriceDrops, alertNewListings]) {
    try {
      await task();
    } catch (error) {
      console.error(`[MarketAlertsJob] ${task.name}:`, error.message);
    }
  }
  running = false;
};

const startMarketAlertsJob = () => {
  if (timer) return;
  void runOnce();
  timer = setInterval(runOnce, INTERVAL_MS);
  timer.unref?.();
};

const stopMarketAlertsJob = () => {
  clearInterval(timer);
  timer = null;
};

module.exports = { runOnce, startMarketAlertsJob, stopMarketAlertsJob };
