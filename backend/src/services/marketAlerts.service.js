"use strict";

// Thông báo tự động cho người mua: tin đã lưu giảm giá, tin mới từ người bán đang theo dõi
// và tin mới khớp tìm kiếm đã lưu.
const { Op } = require("sequelize");
const { sequelize, Favorites, Listings, ListingOffers, SavedSearches, SellerFollows } = require("../models");
const { notify } = require("./notification.service");
const { savedSearchWhere } = require("./listingCards.service");

const BATCH = 50;
const money = (value) => `${Math.round(Number(value)).toLocaleString("vi-VN")}đ`;

const alertPriceDrops = async () => {
  const rows = await sequelize.query(
    `SELECT f.UserId, f.ListingId, f.LastPrice, l.Price, l.Title, l.SellerId
       FROM Favorites f JOIN Listings l ON l.ListingId = f.ListingId
      WHERE l.Status = 'ACTIVE' AND (f.LastPrice IS NULL OR f.LastPrice <> l.Price)
      LIMIT 500`,
    { type: sequelize.QueryTypes.SELECT }
  );
  if (!rows.length) return 0;
  // Giá chốt riêng với một người mua chỉ tạm thời, không báo là giảm giá.
  const agreed = new Set(
    (await ListingOffers.findAll({ where: { Status: "ACCEPTED", ListingId: { [Op.in]: rows.map((row) => row.ListingId) } }, attributes: ["ListingId"], raw: true }))
      .map((offer) => offer.ListingId)
  );
  let sent = 0;
  for (const row of rows) {
    if (agreed.has(row.ListingId)) continue;
    const dropped = row.LastPrice !== null && Number(row.Price) < Number(row.LastPrice);
    await sequelize.transaction(async (transaction) => {
      // Chỉ lần cập nhật thắng mới gửi thông báo, nên không báo trùng.
      const [updated] = await Favorites.update(
        { LastPrice: row.Price },
        { where: { UserId: row.UserId, ListingId: row.ListingId, LastPrice: row.LastPrice }, transaction }
      );
      if (!updated || !dropped || row.SellerId === row.UserId) return;
      await notify(row.UserId, {
        type: "PRICE_DROP",
        title: "Tin bạn lưu vừa giảm giá",
        message: `"${row.Title}" giảm từ ${money(row.LastPrice)} còn ${money(row.Price)}.`,
        referenceType: "SAVED_LISTING",
        referenceId: row.ListingId,
      }, { transaction });
      sent += 1;
    });
  }
  return sent;
};

const alertNewListings = async () => {
  const listings = await sequelize.query(
    `SELECT l.ListingId, l.SellerId, l.Title, l.Price, u.FullName AS SellerName
       FROM Listings l JOIN Users u ON u.UserId = l.SellerId
       LEFT JOIN ListingAlerts a ON a.ListingId = l.ListingId
      WHERE l.Status = 'ACTIVE' AND a.ListingId IS NULL
      ORDER BY l.ListingId LIMIT ${BATCH}`,
    { type: sequelize.QueryTypes.SELECT }
  );
  if (!listings.length) return 0;
  const searches = await SavedSearches.findAll({ raw: true });
  let sent = 0;
  for (const listing of listings) {
    await sequelize.transaction(async (transaction) => {
      // Chèn trước để giữ chỗ: hai tiến trình chạy cùng lúc thì chỉ một bên gửi thông báo.
      const [, created] = await sequelize.query("INSERT IGNORE INTO ListingAlerts (ListingId, CreatedAt) VALUES (?, ?)", {
        replacements: [listing.ListingId, new Date()], type: sequelize.QueryTypes.INSERT, transaction,
      });
      if (!created) return;
      const notified = new Set([listing.SellerId]);
      const tell = async (userId, title) => {
        if (notified.has(userId)) return;
        notified.add(userId);
        await notify(userId, {
          type: "NEW_LISTING",
          title,
          message: `"${listing.Title}" giá ${money(listing.Price)}.`,
          referenceType: "NEW_LISTING",
          referenceId: listing.ListingId,
        }, { transaction });
        sent += 1;
      };
      const follows = await SellerFollows.findAll({ where: { SellerId: listing.SellerId }, raw: true, transaction });
      for (const follow of follows) await tell(follow.FollowerId, `${listing.SellerName} vừa đăng tin mới`);
      for (const search of searches) {
        if (notified.has(search.UserId)) continue;
        const match = await Listings.count({ where: { [Op.and]: [savedSearchWhere(search), { ListingId: listing.ListingId }] }, transaction });
        if (match) await tell(search.UserId, `Có tin mới cho "${search.Name}"`);
      }
    });
  }
  return sent;
};

module.exports = { alertPriceDrops, alertNewListings };
