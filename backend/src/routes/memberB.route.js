const express = require("express");

const { requireAuth } = require("../middlewares/auth.middleware");
const { ensureBody } = require("../middlewares/ensureBody");
const uploads = require("../controllers/uploads.controller");
const banks = require("../controllers/banks.controller");
const categories = require("../controllers/categories.controller");
const reports = require("../controllers/reports.controller");
const refunds = require("../controllers/refunds.controller");
const commissions = require("../controllers/commissions.controller");
const profile = require("../controllers/profile.controller");
const reviews = require("../controllers/reviews.controller");

// Phân hệ B — các API phía người dùng/người bán (không cần quyền ADMIN).
const router = express.Router();

// Ảnh bằng chứng: body là nguyên file ảnh (image/jpeg hoặc image/png), tối đa 5MB.
router.post(
  "/uploads",
  requireAuth,
  express.raw({ type: ["image/jpeg", "image/png", "application/octet-stream"], limit: uploads.MAX_BYTES }),
  uploads.uploadImage
);

// Các API JSON bên dưới: request không có body thì coi như {} (trả 400 thay vì lỗi 500).
router.use(ensureBody);

// Thông tin tài khoản đang đăng nhập (vai trò) để giao diện hiển thị đúng menu.
// Chỉ trả thông tin tài khoản, không trả các claim của token (iat, exp, sub).
const ME_FIELDS = ["userId", "UserId", "FullName", "Email", "Phone", "Address", "AvatarUrl", "Status", "roles"];
router.get("/me", requireAuth, (req, res) =>
  res.status(200).json({ success: true, data: Object.fromEntries(ME_FIELDS.map((key) => [key, req.user[key]])) })
);
router.patch("/me", requireAuth, profile.updateProfile);

// B03 Danh mục và tình trạng sản phẩm dùng chung
router.get("/categories", categories.listActiveCategories);
router.get("/categories/conditions", categories.listConditions);

// B04 Gửi và theo dõi báo cáo vi phạm
router.get("/reports/reasons", reports.listReasons);
router.post("/reports", requireAuth, reports.createReport);
router.get("/reports", requireAuth, reports.listMyReports);

// Ngân hàng hỗ trợ mã QR chuyển khoản (tài khoản nhận tiền hoàn)
router.get("/banks", banks.listBanks);

// B06 Gửi yêu cầu hoàn tiền; B07 các bước giải quyết (quản trị, người bán, người mua)
router.get("/refund-requests/reasons", refunds.listReasons);
router.post("/orders/:id/refund-requests", requireAuth, refunds.createRefundRequest);
router.get("/refund-requests", requireAuth, refunds.listMyRefundRequests);
router.get("/refund-requests/:id", requireAuth, refunds.getRefundRequest);
router.patch("/refund-requests/:id", requireAuth, refunds.updateRefundRequest);

// B08 Người bán xem hoa hồng các đơn của mình
router.get("/seller/commissions", requireAuth, commissions.listSellerCommissions);

// B09 Phí còn nợ, tài khoản nhận phí (mã QR) và báo đã nộp
router.get("/fee-account", requireAuth, banks.getFeeAccount);
router.get("/seller/fee-payments", requireAuth, commissions.getSellerFeeOverview);
router.post("/seller/fee-payments", requireAuth, commissions.reportFeePayment);

router.get("/orders/:orderId/reviews", requireAuth, reviews.listOrderReviews);
router.post("/orders/:orderId/reviews", requireAuth, reviews.createReview);
router.patch("/reviews/:reviewId/reply", requireAuth, reviews.replyReview);

// Tiện ích mua bán: lưu tin, trả giá, theo dõi, tìm kiếm đã lưu, hỏi đáp, đã xem, hỗ trợ
router.use(require("./market.route"));

module.exports = router;
