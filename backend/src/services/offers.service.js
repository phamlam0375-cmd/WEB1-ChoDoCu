"use strict";

// Trả giá: người mua đề nghị giá, người bán đồng ý, từ chối hoặc báo giá lại.
// Khi hai bên thống nhất, giá của tin đổi thành giá đã chốt trong 48 giờ để người mua đặt hàng
// đúng giá qua quy trình đơn hàng sẵn có; quá hạn mà chưa bán thì giá cũ được trả lại.
const { Op } = require("sequelize");
const { sequelize, Listings, ListingOffers } = require("../models");
const { badRequest, conflict, forbidden, notFound } = require("../utils/httpError");
const { notify } = require("./notification.service");

const OFFER_TTL_MS = 7 * 24 * 3600 * 1000;
const AGREED_TTL_MS = 48 * 3600 * 1000;
const MIN_RATIO = 0.3;
const OPEN_STATUSES = ["PENDING", "COUNTERED"];
const LIVE_STATUSES = [...OPEN_STATUSES, "ACCEPTED"];

const ACTIONS = {
  ACCEPT: { by: "seller", from: "PENDING", to: "ACCEPTED" },
  REJECT: { by: "seller", from: "PENDING", to: "REJECTED" },
  COUNTER: { by: "seller", from: "PENDING", to: "COUNTERED" },
  ACCEPT_COUNTER: { by: "buyer", from: "COUNTERED", to: "ACCEPTED" },
  REJECT_COUNTER: { by: "buyer", from: "COUNTERED", to: "REJECTED" },
  WITHDRAW: { by: "buyer", from: "PENDING", to: "WITHDRAWN" },
};

const money = (value) => `${Math.round(Number(value)).toLocaleString("vi-VN")}đ`;

const parseAmount = (value, label) => {
  const amount = Number(value);
  if (value === "" || value === null || value === undefined || !Number.isSafeInteger(amount) || amount <= 0) {
    throw badRequest(`${label} phải là số nguyên lớn hơn 0`);
  }
  return amount;
};

const tell = (userId, title, message, offer, transaction) =>
  notify(userId, { type: "OFFER", title, message, referenceType: "OFFER", referenceId: offer.OfferId }, { transaction });

const createOffer = async (buyerId, listingId, { amount: rawAmount, message }) => {
  const amount = parseAmount(rawAmount, "Giá đề nghị");
  return sequelize.transaction(async (transaction) => {
    // Khóa dòng tin để hai lần bấm liên tiếp không tạo hai đề nghị.
    const listing = await Listings.findByPk(listingId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!listing) throw notFound("Không tìm thấy sản phẩm");
    if (listing.SellerId === buyerId) throw badRequest("Đây là sản phẩm của bạn");
    if (listing.Status !== "ACTIVE") throw conflict("Sản phẩm hiện không nhận trả giá");
    const price = Number(listing.Price);
    if (amount >= price) throw badRequest(`Giá đề nghị phải thấp hơn giá đang bán (${money(price)})`);
    if (amount < price * MIN_RATIO) throw badRequest(`Giá đề nghị tối thiểu là ${money(Math.ceil(price * MIN_RATIO))}`);

    const live = await ListingOffers.findOne({
      where: { ListingId: listingId, BuyerId: buyerId, Status: { [Op.in]: LIVE_STATUSES }, ExpiresAt: { [Op.gt]: new Date() } },
      transaction,
    });
    if (live) throw conflict("Bạn đang có một đề nghị giá cho sản phẩm này");

    const offer = await ListingOffers.create({
      ListingId: listingId,
      BuyerId: buyerId,
      SellerId: listing.SellerId,
      Amount: amount,
      OriginalPrice: listing.Price,
      Message: message,
      ExpiresAt: new Date(Date.now() + OFFER_TTL_MS),
    }, { transaction });
    await tell(listing.SellerId, "Có người trả giá", `"${listing.Title}" được trả ${money(amount)} (giá bán ${money(price)}). Trả lời ở mục Trả giá trong trang tài khoản.`, offer, transaction);
    return offer;
  });
};

const respondOffer = async (userId, offerId, { action, counterAmount: rawCounter }) => {
  const rule = Object.hasOwn(ACTIONS, action || "") ? ACTIONS[action] : null;
  if (!rule) throw badRequest("Thao tác không hợp lệ");
  // Đọc trước ngoài giao dịch: trong giao dịch, câu lệnh đầu tiên phải là khóa để thấy dữ liệu mới nhất.
  const found = await ListingOffers.findByPk(offerId);
  if (!found || ![found.BuyerId, found.SellerId].includes(userId)) throw notFound("Không tìm thấy đề nghị giá");
  if (userId !== (rule.by === "seller" ? found.SellerId : found.BuyerId)) throw forbidden("Bạn không thể thực hiện thao tác này");

  return sequelize.transaction(async (transaction) => {
    // Luôn khóa tin trước rồi đến đề nghị (cùng thứ tự với tác vụ nền) để không khóa chéo.
    const listing = await Listings.findByPk(found.ListingId, { transaction, lock: transaction.LOCK.UPDATE });
    const offer = await ListingOffers.findByPk(offerId, { transaction, lock: transaction.LOCK.UPDATE });
    const now = new Date();
    if (offer.Status !== rule.from) throw conflict("Đề nghị giá đã được xử lý, vui lòng tải lại trang");
    if (new Date(offer.ExpiresAt) <= now) throw conflict("Đề nghị giá đã hết hạn");

    const changes = { Status: rule.to, UpdatedAt: now };
    const amount = Number(offer.Amount);
    const price = Number(listing.Price);

    if (action === "COUNTER") {
      const counter = parseAmount(rawCounter, "Giá báo lại");
      if (counter <= amount || counter >= price) throw badRequest(`Giá báo lại phải lớn hơn ${money(amount)} và nhỏ hơn ${money(price)}`);
      changes.CounterAmount = counter;
      changes.ExpiresAt = new Date(now.getTime() + OFFER_TTL_MS);
    }

    if (rule.to === "ACCEPTED") {
      if (listing.Status !== "ACTIVE") throw conflict("Sản phẩm không còn bán");
      const other = await ListingOffers.count({ where: { ListingId: offer.ListingId, Status: "ACCEPTED" }, transaction });
      if (other) throw conflict("Sản phẩm đang có một giá đã chốt với người mua khác");
      const agreed = Number(action === "ACCEPT_COUNTER" ? offer.CounterAmount : offer.Amount);
      if (agreed >= price) throw conflict("Giá bán đã thay đổi, giá đề nghị không còn thấp hơn giá bán");
      Object.assign(changes, { AgreedAmount: agreed, OriginalPrice: listing.Price, ExpiresAt: new Date(now.getTime() + AGREED_TTL_MS) });
      await listing.update({ Price: agreed, UpdatedAt: now }, { transaction });
    }
    await offer.update(changes, { transaction });

    const name = `"${listing.Title}"`;
    if (action === "ACCEPT") await tell(offer.BuyerId, "Người bán đồng ý giá của bạn", `${name} còn ${money(changes.AgreedAmount)}. Đặt mua trong 48 giờ để giữ giá này.`, offer, transaction);
    if (action === "REJECT") await tell(offer.BuyerId, "Người bán chưa đồng ý giá", `Đề nghị ${money(amount)} cho ${name} không được chấp nhận.`, offer, transaction);
    if (action === "COUNTER") await tell(offer.BuyerId, "Người bán báo giá lại", `${name}: người bán đề nghị ${money(changes.CounterAmount)}. Trả lời ở mục Trả giá trong trang tài khoản.`, offer, transaction);
    if (action === "ACCEPT_COUNTER") await tell(offer.SellerId, "Người mua đồng ý giá báo lại", `${name} được chốt giá ${money(changes.AgreedAmount)} trong 48 giờ.`, offer, transaction);
    if (action === "REJECT_COUNTER") await tell(offer.SellerId, "Người mua chưa đồng ý giá báo lại", `Giá ${money(offer.CounterAmount)} cho ${name} không được chấp nhận.`, offer, transaction);
    return offer;
  });
};

// Tác vụ nền: đóng đề nghị quá hạn và trả lại giá cũ cho tin chưa bán.
const settleOffers = async (now = new Date()) => {
  await ListingOffers.update(
    { Status: "EXPIRED", UpdatedAt: now },
    { where: { Status: { [Op.in]: OPEN_STATUSES }, ExpiresAt: { [Op.lte]: now } } }
  );
  const accepted = await ListingOffers.findAll({ where: { Status: "ACCEPTED" }, attributes: ["OfferId", "ListingId"], raw: true });
  let restored = 0;
  for (const { OfferId, ListingId } of accepted) {
    await sequelize.transaction(async (transaction) => {
      const listing = await Listings.findByPk(ListingId, { transaction, lock: transaction.LOCK.UPDATE });
      const offer = await ListingOffers.findByPk(OfferId, { transaction, lock: transaction.LOCK.UPDATE });
      if (offer?.Status !== "ACCEPTED") return;
      if (listing.Status === "SOLD") {
        await offer.update({ Status: "COMPLETED", UpdatedAt: now }, { transaction });
        return;
      }
      // Đang có đơn giữ chỗ: chờ đơn xong hoặc bị hủy rồi mới xét.
      if (new Date(offer.ExpiresAt) > now || listing.Status === "RESERVED") return;
      await offer.update({ Status: "EXPIRED", UpdatedAt: now }, { transaction });
      // Người bán đã tự đổi giá thì giữ giá của họ.
      if (Number(listing.Price) !== Number(offer.AgreedAmount)) return;
      await listing.update({ Price: offer.OriginalPrice, UpdatedAt: now }, { transaction });
      restored += 1;
      await tell(offer.SellerId, "Đã hết hạn giá chốt", `Người mua chưa đặt "${listing.Title}" trong 48 giờ. Giá bán trở lại ${money(offer.OriginalPrice)}.`, offer, transaction);
    });
  }
  return restored;
};

module.exports = { ACTIONS, LIVE_STATUSES, MIN_RATIO, createOffer, respondOffer, settleOffers };
