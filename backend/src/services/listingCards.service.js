"use strict";

const { Op } = require("sequelize");
const { Listings, ListingMedia, Categories, Users } = require("../models");

// Tin người mua được xem công khai (giống trang chi tiết sản phẩm).
const PUBLIC_STATUSES = ["ACTIVE", "RESERVED", "SOLD"];

const CARD_ATTRIBUTES = ["ListingId", "SellerId", "Title", "Price", "Location", "Status", "ConditionLevel", "CategoryId", "CreatedAt"];

const toCard = (listing) => {
  const { Media, Category, Seller, ...rest } = listing.get({ plain: true });
  return { ...rest, ImageUrl: Media?.[0]?.MediaUrl || null, CategoryName: Category?.CategoryName || null, SellerName: Seller?.FullName || null };
};

const findCards = async ({ where, limit, offset, order = [["CreatedAt", "DESC"], ["ListingId", "DESC"]] }) => {
  const rows = await Listings.findAll({
    where,
    attributes: CARD_ATTRIBUTES,
    include: [
      { model: Categories, as: "Category", attributes: ["CategoryName"] },
      { model: Users, as: "Seller", attributes: ["FullName"] },
      { model: ListingMedia, as: "Media", attributes: ["ListingId", "MediaUrl"], where: { MediaType: "IMAGE" }, required: false, separate: true, order: [["SortOrder", "ASC"]] },
    ],
    limit,
    offset,
    order,
  });
  return rows.map(toCard);
};

// Thẻ tin theo danh sách mã, giữ đúng thứ tự mã truyền vào.
const cardsByIds = async (ids, { publicOnly = true } = {}) => {
  if (!ids.length) return [];
  const cards = await findCards({ where: { ListingId: { [Op.in]: ids }, ...(publicOnly ? { Status: { [Op.in]: PUBLIC_STATUSES } } : {}) } });
  const byId = new Map(cards.map((card) => [card.ListingId, card]));
  return ids.map((id) => byId.get(id)).filter(Boolean);
};

const escapeLike = (value) => value.replace(/[\\%_]/g, (char) => `\\${char}`);

// Điều kiện lọc của một tìm kiếm đã lưu, dùng chung cho danh sách kết quả và thông báo tin mới.
const savedSearchWhere = (search) => {
  const where = { Status: "ACTIVE", SellerId: { [Op.ne]: search.UserId } };
  if (search.CategoryId) where.CategoryId = search.CategoryId;
  if (search.MinPrice !== null || search.MaxPrice !== null) {
    where.Price = {
      ...(search.MinPrice !== null ? { [Op.gte]: search.MinPrice } : {}),
      ...(search.MaxPrice !== null ? { [Op.lte]: search.MaxPrice } : {}),
    };
  }
  if (search.Location) where.Location = { [Op.like]: `%${escapeLike(search.Location)}%` };
  if (search.Keyword) {
    // Mỗi từ phải có trong tiêu đề hoặc mô tả.
    where[Op.and] = search.Keyword.split(/\s+/).filter(Boolean).map((word) => {
      const like = { [Op.like]: `%${escapeLike(word)}%` };
      return { [Op.or]: [{ Title: like }, { Description: like }] };
    });
  }
  return where;
};

module.exports = { PUBLIC_STATUSES, findCards, cardsByIds, savedSearchWhere };
