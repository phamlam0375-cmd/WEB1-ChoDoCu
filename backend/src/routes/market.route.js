"use strict";

const express = require("express");
const { requireAuth } = require("../middlewares/auth.middleware");
const market = require("../controllers/market.controller");
const announcements = require("../controllers/announcements.controller");
const support = require("../controllers/support.controller");

// Phân hệ B: tiện ích mua bán cho người dùng (gắn vào /api/v1 trong memberB.route.js).
const router = express.Router();

// Trang công khai: có đăng nhập thì kèm trạng thái của người xem, chưa đăng nhập vẫn xem được.
const optionalAuth = (req, res, next) =>
  req.get("authorization") || req.get("x-user-id")
    ? requireAuth(req, res, (error) => {
        if (error) req.user = undefined;
        next();
      })
    : next();

router.get("/announcements", announcements.listActive);
router.get("/market/summary", requireAuth, market.getSummary);
router.get("/market/listings/:id", optionalAuth, market.getListingContext);

router.get("/favorites", requireAuth, market.listFavorites);
router.post("/favorites/sync", requireAuth, market.syncFavorites);
router.put("/favorites/:id", requireAuth, market.saveFavorite);
router.delete("/favorites/:id", requireAuth, market.removeFavorite);

router.get("/offers", requireAuth, market.listOffers);
router.post("/market/listings/:id/offers", requireAuth, market.createOffer);
router.patch("/offers/:id", requireAuth, market.updateOffer);

router.get("/follows", requireAuth, market.listFollowing);
router.get("/follows/:sellerId", optionalAuth, market.getFollowState);
router.put("/follows/:sellerId", requireAuth, market.followSeller);
router.delete("/follows/:sellerId", requireAuth, market.unfollowSeller);

router.get("/saved-searches", requireAuth, market.listSearches);
router.post("/saved-searches", requireAuth, market.createSearch);
router.get("/saved-searches/:id/listings", requireAuth, market.listSearchResults);
router.delete("/saved-searches/:id", requireAuth, market.deleteSearch);

router.get("/market/listings/:id/questions", market.listQuestions);
router.post("/market/listings/:id/questions", requireAuth, market.askQuestion);
router.get("/questions", requireAuth, market.listMyQuestions);
router.patch("/questions/:id/answer", requireAuth, market.answerQuestion);
router.delete("/questions/:id", requireAuth, market.removeQuestion);

router.get("/listing-views", requireAuth, market.listViews);
router.post("/listing-views/:id", requireAuth, market.recordView);
router.delete("/listing-views", requireAuth, market.clearViews);

router.get("/support-tickets", requireAuth, support.listTickets);
router.post("/support-tickets", requireAuth, support.createTicket);
router.get("/support-tickets/:id", requireAuth, support.getTicket);
router.post("/support-tickets/:id/messages", requireAuth, support.replyTicket);
router.post("/support-tickets/:id/close", requireAuth, support.closeTicket);

module.exports = router;
