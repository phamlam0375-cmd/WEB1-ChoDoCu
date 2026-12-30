"use strict";

// Tiện ích mua bán: lưu tin, trả giá, theo dõi người bán, tìm kiếm đã lưu, hỏi đáp, tin đã xem.
const { Op, fn, col } = require("sequelize");
const {
  sequelize, Users, Store, Listings, Categories, Favorites, ListingOffers, SellerFollows, SavedSearches, ListingQuestions, ListingViews,
} = require("../models");
const { hasRole } = require("../middlewares/auth.middleware");
const { badRequest, conflict, forbidden, notFound } = require("../utils/httpError");
const { parsePagination, pagedResponse, parseId, optionalId, text } = require("../utils/request");
const { logAdminAction } = require("../services/auditLog.service");
const { notify } = require("../services/notification.service");
const { PUBLIC_STATUSES, findCards, cardsByIds, savedSearchWhere } = require("../services/listingCards.service");
const offers = require("../services/offers.service");

const MAX_FAVORITES = 300;
const MAX_HISTORY = 60;
const MAX_SEARCHES = 10;
const MAX_WAITING_QUESTIONS = 3;

const ok = (res, data, message, status = 200) => res.status(status).json({ success: true, ...(message ? { message } : {}), data });

const publicListing = async (value) => {
  const listing = await Listings.findOne({ where: { ListingId: parseId(value, "Mã tin"), Status: { [Op.in]: PUBLIC_STATUSES } } });
  if (!listing) throw notFound("Không tìm thấy sản phẩm");
  return listing;
};

const parseIds = (value, max) => {
  const list = Array.isArray(value) ? value : String(value || "").split(",");
  return [...new Set(list.map(Number).filter((id) => Number.isSafeInteger(id) && id > 0))].slice(0, max);
};

// ---------- Trạng thái của tôi với một tin (thanh tiện ích ở trang sản phẩm) ----------
const getListingContext = async (req, res) => {
  const listing = await publicListing(req.params.id);
  const [savedCount, questionCount, store] = await Promise.all([
    Favorites.count({ where: { ListingId: listing.ListingId } }),
    ListingQuestions.count({ where: { ListingId: listing.ListingId, Status: "VISIBLE" } }),
    Store.findOne({ where: { OwnerId: listing.SellerId }, attributes: ["StoreId", "StoreName"], raw: true }),
  ]);
  const data = {
    listing: { ListingId: listing.ListingId, Title: listing.Title, Price: listing.Price, Status: listing.Status, SellerId: listing.SellerId },
    store,
    savedCount,
    questionCount,
    minOffer: Math.ceil(Number(listing.Price) * offers.MIN_RATIO),
  };
  if (!req.user) return ok(res, data);
  const me = req.user.UserId;
  const [saved, following, offer] = await Promise.all([
    Favorites.count({ where: { UserId: me, ListingId: listing.ListingId } }),
    SellerFollows.count({ where: { FollowerId: me, SellerId: listing.SellerId } }),
    ListingOffers.findOne({ where: { BuyerId: me, ListingId: listing.ListingId, Status: { [Op.in]: offers.LIVE_STATUSES } }, order: [["OfferId", "DESC"]], raw: true }),
  ]);
  return ok(res, { ...data, me, isOwner: listing.SellerId === me, isAdmin: hasRole(req.user, "ADMIN"), saved: saved > 0, following: following > 0, offer });
};

// ---------- Lưu tin ----------
const favoriteIds = async (userId) =>
  (await Favorites.findAll({ where: { UserId: userId }, attributes: ["ListingId"], order: [["CreatedAt", "DESC"], ["ListingId", "DESC"]], raw: true })).map((row) => row.ListingId);

const listFavorites = async (req, res) => {
  const rows = await Favorites.findAll({ where: { UserId: req.user.UserId }, order: [["CreatedAt", "DESC"], ["ListingId", "DESC"]], raw: true });
  const cards = await cardsByIds(rows.map((row) => row.ListingId));
  return ok(res, cards);
};

const addFavorites = async (userId, ids) => {
  if (!ids.length) return;
  const listings = await Listings.findAll({ where: { ListingId: { [Op.in]: ids }, Status: { [Op.in]: PUBLIC_STATUSES } }, attributes: ["ListingId", "Price"], raw: true });
  const current = new Set(await favoriteIds(userId));
  const fresh = listings.filter((listing) => !current.has(listing.ListingId));
  if (current.size + fresh.length > MAX_FAVORITES) throw conflict(`Bạn có thể lưu tối đa ${MAX_FAVORITES} tin`);
  await Favorites.bulkCreate(fresh.map((listing) => ({ UserId: userId, ListingId: listing.ListingId, LastPrice: listing.Price })), { ignoreDuplicates: true });
};

const saveFavorite = async (req, res) => {
  const listing = await publicListing(req.params.id);
  await addFavorites(req.user.UserId, [listing.ListingId]);
  return ok(res, { saved: true }, "Đã lưu tin. Bạn sẽ được báo khi tin giảm giá.");
};

const removeFavorite = async (req, res) => {
  await Favorites.destroy({ where: { UserId: req.user.UserId, ListingId: parseId(req.params.id, "Mã tin") } });
  return ok(res, { saved: false }, "Đã bỏ lưu tin");
};

// POST /favorites/sync { added: [], removed: [] }: đồng bộ các tin đã bấm tim trên trình duyệt.
const syncFavorites = async (req, res) => {
  const added = parseIds(req.body.added || [], MAX_FAVORITES);
  const removed = parseIds(req.body.removed || [], MAX_FAVORITES);
  if (removed.length) await Favorites.destroy({ where: { UserId: req.user.UserId, ListingId: { [Op.in]: removed } } });
  await addFavorites(req.user.UserId, added);
  return ok(res, await favoriteIds(req.user.UserId));
};

// ---------- Trả giá ----------
const createOffer = async (req, res) => {
  const message = text(req.body.message, "Lời nhắn", { max: 300 });
  const offer = await offers.createOffer(req.user.UserId, parseId(req.params.id, "Mã tin"), { amount: req.body.amount, message });
  return ok(res, offer, "Đã gửi giá đề nghị cho người bán", 201);
};

const listOffers = async (req, res) => {
  const paging = parsePagination(req.query, 20);
  const asSeller = req.query.as === "seller";
  const { count, rows } = await ListingOffers.findAndCountAll({
    where: { [asSeller ? "SellerId" : "BuyerId"]: req.user.UserId },
    order: [["CreatedAt", "DESC"], ["OfferId", "DESC"]],
    limit: paging.limit,
    offset: paging.offset,
    raw: true,
  });
  const [cards, people] = await Promise.all([
    cardsByIds([...new Set(rows.map((row) => row.ListingId))], { publicOnly: false }),
    Users.findAll({ where: { UserId: { [Op.in]: rows.map((row) => (asSeller ? row.BuyerId : row.SellerId)) } }, attributes: ["UserId", "FullName"], raw: true }),
  ]);
  const cardOf = new Map(cards.map((card) => [card.ListingId, card]));
  const nameOf = new Map(people.map((person) => [person.UserId, person.FullName]));
  const data = rows.map((row) => ({ ...row, Listing: cardOf.get(row.ListingId) || null, PartnerName: nameOf.get(asSeller ? row.BuyerId : row.SellerId) || null }));
  return pagedResponse(res, { rows: data, count }, paging);
};

const updateOffer = async (req, res) => {
  const offer = await offers.respondOffer(req.user.UserId, parseId(req.params.id, "Mã đề nghị"), req.body);
  const messages = { ACCEPTED: "Đã chốt giá trong 48 giờ", REJECTED: "Đã từ chối", COUNTERED: "Đã báo giá lại cho người mua", WITHDRAWN: "Đã rút đề nghị giá" };
  return ok(res, offer, messages[offer.Status]);
};

// ---------- Theo dõi người bán ----------
const followSeller = async (req, res) => {
  const sellerId = parseId(req.params.sellerId, "Mã người bán");
  if (sellerId === req.user.UserId) throw badRequest("Bạn không thể theo dõi chính mình");
  if (!(await Store.count({ where: { OwnerId: sellerId } }))) throw notFound("Không tìm thấy người bán");
  await SellerFollows.bulkCreate([{ FollowerId: req.user.UserId, SellerId: sellerId }], { ignoreDuplicates: true });
  return ok(res, { following: true }, "Đã theo dõi. Bạn sẽ được báo khi người bán đăng tin mới.");
};

const unfollowSeller = async (req, res) => {
  await SellerFollows.destroy({ where: { FollowerId: req.user.UserId, SellerId: parseId(req.params.sellerId, "Mã người bán") } });
  return ok(res, { following: false }, "Đã bỏ theo dõi");
};

const getFollowState = async (req, res) => {
  const sellerId = parseId(req.params.sellerId, "Mã người bán");
  const followers = await SellerFollows.count({ where: { SellerId: sellerId } });
  const following = req.user ? (await SellerFollows.count({ where: { FollowerId: req.user.UserId, SellerId: sellerId } })) > 0 : false;
  return ok(res, { followers, following, isOwner: req.user?.UserId === sellerId });
};

const listFollowing = async (req, res) => {
  const sellers = await sequelize.query(
    `SELECT f.SellerId, f.CreatedAt, u.FullName, u.AvatarUrl, s.StoreName,
            (SELECT COUNT(*) FROM Listings l WHERE l.SellerId = f.SellerId AND l.Status = 'ACTIVE') AS ActiveListings
       FROM SellerFollows f JOIN Users u ON u.UserId = f.SellerId LEFT JOIN Stores s ON s.OwnerId = f.SellerId
      WHERE f.FollowerId = :userId ORDER BY f.CreatedAt DESC LIMIT 100`,
    { replacements: { userId: req.user.UserId }, type: sequelize.QueryTypes.SELECT }
  );
  const latest = sellers.length ? await findCards({ where: { SellerId: { [Op.in]: sellers.map((seller) => seller.SellerId) }, Status: "ACTIVE" }, limit: 12 }) : [];
  return ok(res, { sellers, latest });
};

// ---------- Tìm kiếm đã lưu ----------
const optionalPrice = (value, label) => {
  if (value === undefined || value === null || value === "") return null;
  const price = Number(value);
  if (!Number.isSafeInteger(price) || price < 0) throw badRequest(`${label} không hợp lệ`);
  return price;
};

const listSearches = async (req, res) => {
  const searches = await SavedSearches.findAll({ where: { UserId: req.user.UserId }, order: [["SavedSearchId", "DESC"]], raw: true });
  const categories = await Categories.findAll({ where: { CategoryId: { [Op.in]: searches.map((item) => item.CategoryId).filter(Boolean) } }, attributes: ["CategoryId", "CategoryName"], raw: true });
  const nameOf = new Map(categories.map((item) => [item.CategoryId, item.CategoryName]));
  const data = await Promise.all(searches.map(async (search) => ({
    ...search,
    CategoryName: nameOf.get(search.CategoryId) || null,
    MatchCount: await Listings.count({ where: savedSearchWhere(search) }),
  })));
  return ok(res, data);
};

const createSearch = async (req, res) => {
  const search = {
    UserId: req.user.UserId,
    Keyword: text(req.body.keyword, "Từ khóa", { max: 100 }),
    CategoryId: optionalId(req.body.categoryId, "Danh mục"),
    MinPrice: optionalPrice(req.body.minPrice, "Giá từ"),
    MaxPrice: optionalPrice(req.body.maxPrice, "Giá đến"),
    Location: text(req.body.location, "Khu vực", { max: 100 }),
  };
  if (search.MinPrice !== null && search.MaxPrice !== null && search.MinPrice > search.MaxPrice) throw badRequest("Giá từ phải nhỏ hơn hoặc bằng giá đến");
  const category = search.CategoryId ? await Categories.findByPk(search.CategoryId, { raw: true }) : null;
  if (search.CategoryId && !category) throw badRequest("Danh mục không tồn tại");
  if (!search.Keyword && !category && !search.Location && search.MinPrice === null && search.MaxPrice === null) throw badRequest("Vui lòng nhập ít nhất một điều kiện tìm kiếm");
  if ((await SavedSearches.count({ where: { UserId: req.user.UserId } })) >= MAX_SEARCHES) throw conflict(`Bạn có thể lưu tối đa ${MAX_SEARCHES} tìm kiếm`);
  search.Name = text(req.body.name, "Tên tìm kiếm", { max: 100 }) || search.Keyword || category?.CategoryName || search.Location || "Theo khoảng giá";
  const created = await SavedSearches.create(search);
  return ok(res, created, "Đã lưu tìm kiếm. Bạn sẽ được báo khi có tin mới phù hợp.", 201);
};

const mySearch = async (req) => {
  const search = await SavedSearches.findOne({ where: { SavedSearchId: parseId(req.params.id, "Mã tìm kiếm"), UserId: req.user.UserId } });
  if (!search) throw notFound("Không tìm thấy tìm kiếm đã lưu");
  return search;
};

const listSearchResults = async (req, res) => {
  const search = (await mySearch(req)).get({ plain: true });
  const paging = parsePagination(req.query, 12);
  const where = savedSearchWhere(search);
  const [rows, count] = await Promise.all([findCards({ where, limit: paging.limit, offset: paging.offset }), Listings.count({ where })]);
  return pagedResponse(res, { rows, count }, paging);
};

const deleteSearch = async (req, res) => {
  await (await mySearch(req)).destroy();
  return ok(res, null, "Đã xóa tìm kiếm");
};

// ---------- Hỏi đáp công khai ----------
const withPeople = async (rows) => {
  const people = await Users.findAll({ where: { UserId: { [Op.in]: [...new Set(rows.map((row) => row.AskerId))] } }, attributes: ["UserId", "FullName"], raw: true });
  const nameOf = new Map(people.map((person) => [person.UserId, person.FullName]));
  return rows.map((row) => ({ ...row, AskerName: nameOf.get(row.AskerId) || "Người dùng" }));
};

const listQuestions = async (req, res) => {
  const listing = await publicListing(req.params.id);
  const paging = parsePagination(req.query, 20);
  const { count, rows } = await ListingQuestions.findAndCountAll({
    where: { ListingId: listing.ListingId, Status: "VISIBLE" },
    order: [["CreatedAt", "DESC"], ["QuestionId", "DESC"]],
    limit: paging.limit,
    offset: paging.offset,
    raw: true,
  });
  return pagedResponse(res, { rows: await withPeople(rows), count }, paging);
};

const askQuestion = async (req, res) => {
  const listing = await publicListing(req.params.id);
  if (listing.SellerId === req.user.UserId) throw badRequest("Đây là sản phẩm của bạn");
  if (listing.Status === "SOLD") throw conflict("Sản phẩm đã bán");
  const question = text(req.body.question, "câu hỏi", { required: true, min: 5, max: 500 });
  const waiting = await ListingQuestions.count({ where: { ListingId: listing.ListingId, AskerId: req.user.UserId, Answer: null, Status: "VISIBLE" } });
  if (waiting >= MAX_WAITING_QUESTIONS) throw conflict("Bạn đã có 3 câu hỏi đang chờ trả lời ở tin này");
  const created = await sequelize.transaction(async (transaction) => {
    const row = await ListingQuestions.create({ ListingId: listing.ListingId, AskerId: req.user.UserId, Question: question }, { transaction });
    await notify(listing.SellerId, {
      type: "QUESTION",
      title: "Có câu hỏi về sản phẩm của bạn",
      message: `"${listing.Title}": ${question.slice(0, 200)} Trả lời ở mục Hỏi đáp trong trang tài khoản.`,
      referenceType: "QUESTION",
      referenceId: row.QuestionId,
    }, { transaction });
    return row;
  });
  return ok(res, created, "Đã gửi câu hỏi cho người bán", 201);
};

const listMyQuestions = async (req, res) => {
  const paging = parsePagination(req.query, 20);
  const asSeller = req.query.as === "seller";
  const owned = asSeller ? await Listings.findAll({ where: { SellerId: req.user.UserId }, attributes: ["ListingId"], raw: true }) : [];
  const { count, rows } = await ListingQuestions.findAndCountAll({
    where: { Status: "VISIBLE", ...(asSeller ? { ListingId: { [Op.in]: owned.map((item) => item.ListingId) } } : { AskerId: req.user.UserId }) },
    // Câu chưa trả lời lên trước.
    order: [[fn("ISNULL", col("AnsweredAt")), "DESC"], ["CreatedAt", "DESC"], ["QuestionId", "DESC"]],
    limit: paging.limit,
    offset: paging.offset,
    raw: true,
  });
  const cards = await cardsByIds([...new Set(rows.map((row) => row.ListingId))], { publicOnly: false });
  const cardOf = new Map(cards.map((card) => [card.ListingId, card]));
  const data = (await withPeople(rows)).map((row) => ({ ...row, Listing: cardOf.get(row.ListingId) || null }));
  return pagedResponse(res, { rows: data, count }, paging);
};

const visibleQuestion = async (value) => {
  const question = await ListingQuestions.findOne({ where: { QuestionId: parseId(value, "Mã câu hỏi"), Status: "VISIBLE" } });
  if (!question) throw notFound("Không tìm thấy câu hỏi");
  return { question, listing: await Listings.findByPk(question.ListingId) };
};

const answerQuestion = async (req, res) => {
  const { question, listing } = await visibleQuestion(req.params.id);
  if (listing.SellerId !== req.user.UserId) throw forbidden("Chỉ người bán được trả lời câu hỏi này");
  const answer = text(req.body.answer, "câu trả lời", { required: true, min: 2, max: 1000 });
  const first = !question.Answer;
  await sequelize.transaction(async (transaction) => {
    await question.update({ Answer: answer, AnsweredAt: new Date() }, { transaction });
    if (!first) return;
    await notify(question.AskerId, {
      type: "QUESTION",
      title: "Người bán đã trả lời câu hỏi",
      message: `"${listing.Title}": ${answer.slice(0, 300)}`,
      referenceType: "QUESTION",
      referenceId: question.QuestionId,
    }, { transaction });
  });
  return ok(res, question, "Đã trả lời câu hỏi");
};

const removeQuestion = async (req, res) => {
  const { question } = await visibleQuestion(req.params.id);
  const mine = question.AskerId === req.user.UserId;
  if (!mine && !hasRole(req.user, "ADMIN")) throw forbidden("Bạn không thể xóa câu hỏi này");
  await sequelize.transaction(async (transaction) => {
    await question.update({ Status: "HIDDEN" }, { transaction });
    if (!mine) {
      await logAdminAction(req, { action: "QUESTION_HIDE", targetType: "LISTING", targetId: question.ListingId, oldValue: { Question: question.Question }, newValue: { Status: "HIDDEN" } }, { transaction });
    }
  });
  return ok(res, null, "Đã xóa câu hỏi");
};

// ---------- Tin đã xem ----------
const recordView = async (req, res) => {
  const listing = await publicListing(req.params.id);
  await ListingViews.upsert({ UserId: req.user.UserId, ListingId: listing.ListingId, ViewedAt: new Date() });
  return ok(res, null);
};

const listViews = async (req, res) => {
  const rows = await ListingViews.findAll({ where: { UserId: req.user.UserId }, order: [["ViewedAt", "DESC"]], limit: MAX_HISTORY, raw: true });
  return ok(res, await cardsByIds(rows.map((row) => row.ListingId)));
};

const clearViews = async (req, res) => {
  await ListingViews.destroy({ where: { UserId: req.user.UserId } });
  return ok(res, null, "Đã xóa lịch sử xem");
};

// GET /market/summary: số việc chờ ở nút "Khu của tôi".
const getSummary = async (req, res) => {
  const me = req.user.UserId;
  const [row] = await sequelize.query(
    `SELECT (SELECT COUNT(*) FROM Favorites WHERE UserId = :me) AS saved,
            (SELECT COUNT(*) FROM ListingOffers WHERE SellerId = :me AND Status = 'PENDING' AND ExpiresAt > :now)
              + (SELECT COUNT(*) FROM ListingOffers WHERE BuyerId = :me AND Status IN ('COUNTERED','ACCEPTED') AND ExpiresAt > :now) AS offers,
            (SELECT COUNT(*) FROM ListingQuestions q JOIN Listings l ON l.ListingId = q.ListingId
              WHERE l.SellerId = :me AND q.Answer IS NULL AND q.Status = 'VISIBLE') AS questions`,
    { replacements: { me, now: new Date() }, type: sequelize.QueryTypes.SELECT }
  );
  return ok(res, Object.fromEntries(Object.entries(row).map(([key, value]) => [key, Number(value)])));
};

module.exports = {
  getListingContext, listFavorites, saveFavorite, removeFavorite, syncFavorites,
  createOffer, listOffers, updateOffer,
  followSeller, unfollowSeller, getFollowState, listFollowing,
  listSearches, createSearch, listSearchResults, deleteSearch,
  listQuestions, askQuestion, listMyQuestions, answerQuestion, removeQuestion,
  recordView, listViews, clearViews, getSummary,
};
