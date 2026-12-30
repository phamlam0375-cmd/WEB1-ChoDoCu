"use strict";

// Kiểm tra tiện ích mua bán của phân hệ B qua API thật trên cơ sở dữ liệu *_test (không đụng dữ liệu đang dùng).
// Tạo cho_do_cu_test là bản sao của cho_do_cu rồi chạy: NODE_ENV=test AUTH_DEV_HEADER=true node scripts/verify-market.js
const assert = require("node:assert/strict");

if (process.env.NODE_ENV !== "test") throw new Error("Chỉ chạy với NODE_ENV=test");
const app = require("../src/app");
const db = require("../src/models");
const { settleOffers } = require("../src/services/offers.service");
const { alertPriceDrops, alertNewListings } = require("../src/services/marketAlerts.service");

const SELLER = 12, BUYER = 1, OTHER = 5, ADMIN = 2;
let base;
const call = async (method, path, user, body) => {
  const response = await fetch(base + path, {
    method,
    headers: { "content-type": "application/json", ...(user ? { "x-user-id": String(user) } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: response.status, ...(await response.json()) };
};
const notes = (userId, type) => db.Notifications.count({ where: { UserId: userId, Type: type } });

const checks = {
  async "lưu tin, đồng bộ và báo giảm giá"(listing) {
    const id = listing.ListingId;
    assert.equal((await call("PUT", `/favorites/${id}`)).status, 401);
    assert.equal((await call("PUT", `/favorites/${id}`, BUYER)).status, 200);
    assert.equal((await call("PUT", "/favorites/999999", BUYER)).status, 404);
    const synced = await call("POST", "/favorites/sync", BUYER, { added: [4, "x", -1, 999999], removed: [] });
    assert.ok(synced.data.includes(4) && synced.data.includes(id) && !synced.data.includes(999999));
    assert.ok(!(await call("POST", "/favorites/sync", BUYER, { removed: [4] })).data.includes(4));
    await alertPriceDrops();
    const before = await notes(BUYER, "PRICE_DROP");
    await listing.update({ Price: 60000 });
    await Promise.all([alertPriceDrops(), alertPriceDrops()]);
    assert.equal(await notes(BUYER, "PRICE_DROP"), before + 1, "chỉ báo giảm giá một lần");
    await listing.update({ Price: 62000 });
    await alertPriceDrops();
    assert.equal(await notes(BUYER, "PRICE_DROP"), before + 1, "tăng giá thì không báo");
  },

  async "trả giá"(listing) {
    const path = `/market/listings/${listing.ListingId}/offers`;
    for (const amount of ["", "abc", 0, -5, 1.5, 62000, 1000]) assert.equal((await call("POST", path, BUYER, { amount })).status, 400, `giá ${amount}`);
    assert.equal((await call("POST", path, SELLER, { amount: 50000 })).status, 400);
    const twice = await Promise.all([1, 2].map(() => call("POST", path, BUYER, { amount: 50000 })));
    assert.deepEqual(twice.map((item) => item.status).sort(), [201, 409], "bấm hai lần chỉ tạo một đề nghị");
    const id = twice.find((item) => item.status === 201).data.OfferId;
    assert.equal((await call("PATCH", `/offers/${id}`, OTHER, { action: "ACCEPT" })).status, 404);
    assert.equal((await call("PATCH", `/offers/${id}`, BUYER, { action: "ACCEPT" })).status, 403);
    assert.equal((await call("PATCH", `/offers/${id}`, SELLER, { action: "constructor" })).status, 400);
    assert.equal((await call("PATCH", `/offers/${id}`, SELLER, { action: "COUNTER", counterAmount: 62000 })).status, 400);
    assert.equal((await call("PATCH", `/offers/${id}`, SELLER, { action: "COUNTER", counterAmount: 56000 })).status, 200);
    const other = (await call("POST", path, OTHER, { amount: 40000 })).data.OfferId;
    const race = await Promise.all([call("PATCH", `/offers/${id}`, BUYER, { action: "ACCEPT_COUNTER" }), call("PATCH", `/offers/${other}`, SELLER, { action: "ACCEPT" })]);
    assert.deepEqual(race.map((item) => item.status).sort(), [200, 409], "chỉ chốt được một giá");
    await listing.reload();
    const agreed = race[0].status === 200 ? 56000 : 40000;
    assert.equal(Number(listing.Price), agreed);
    const drops = await notes(BUYER, "PRICE_DROP");
    await alertPriceDrops();
    assert.equal(await notes(BUYER, "PRICE_DROP"), drops, "giá chốt riêng không báo giảm giá");

    await db.ListingOffers.update({ ExpiresAt: new Date(Date.now() - 1000) }, { where: { Status: "ACCEPTED" } });
    await listing.update({ Status: "RESERVED" });
    await settleOffers();
    assert.equal(await db.ListingOffers.count({ where: { Status: "ACCEPTED" } }), 1, "đang giữ chỗ thì chưa hết hạn");
    await listing.update({ Status: "ACTIVE" });
    await settleOffers();
    await listing.reload();
    assert.equal(Number(listing.Price), 62000, "hết hạn thì trả lại giá cũ");
    assert.equal((await call("GET", "/offers?as=seller", SELLER)).data.length, 2);
  },

  async "theo dõi, tìm kiếm đã lưu và báo tin mới"(listing) {
    assert.equal((await call("PUT", `/follows/${SELLER}`, SELLER)).status, 400);
    for (let i = 0; i < 2; i += 1) assert.equal((await call("PUT", `/follows/${SELLER}`, BUYER)).status, 200);
    assert.equal((await call("GET", `/follows/${SELLER}`)).data.followers, 1);
    assert.equal((await call("POST", "/saved-searches", BUYER, {})).status, 400);
    assert.equal((await call("POST", "/saved-searches", BUYER, { minPrice: 5, maxPrice: 1 })).status, 400);
    for (const user of [BUYER, OTHER]) assert.equal((await call("POST", "/saved-searches", user, { keyword: "kiem_tra 100%", maxPrice: 200000 })).status, 201);
    const before = [await notes(BUYER, "NEW_LISTING"), await notes(OTHER, "NEW_LISTING")];
    const { ListingId, ...rest } = listing.get({ plain: true });
    await db.Listings.create({ ...rest, Title: "Tin kiem_tra 100% mới", Price: 100000, Status: "ACTIVE" });
    await Promise.all([alertNewListings(), alertNewListings()]);
    assert.deepEqual([await notes(BUYER, "NEW_LISTING"), await notes(OTHER, "NEW_LISTING")], [before[0] + 1, before[1] + 1], "mỗi người chỉ nhận một thông báo");
    const [search] = (await call("GET", "/saved-searches", OTHER)).data;
    assert.equal(search.MatchCount, 1);
    assert.equal((await call("GET", `/saved-searches/${search.SavedSearchId}/listings`, OTHER)).data.length, 1);
    assert.equal((await call("DELETE", `/saved-searches/${search.SavedSearchId}`, BUYER)).status, 404);
    assert.equal((await call("GET", "/follows", BUYER)).data.sellers.length, 1);
    assert.equal((await call("DELETE", `/follows/${SELLER}`, BUYER)).data.following, false);
  },

  async "hỏi đáp công khai"(listing) {
    const path = `/market/listings/${listing.ListingId}/questions`;
    assert.equal((await call("POST", path, SELLER, { question: "Tự hỏi tự trả lời" })).status, 400);
    const { data } = await call("POST", path, BUYER, { question: "Đồng hồ còn bảo hành không?" });
    assert.equal((await call("PATCH", `/questions/${data.QuestionId}/answer`, OTHER, { answer: "Không phải tôi" })).status, 403);
    assert.equal((await call("PATCH", `/questions/${data.QuestionId}/answer`, SELLER, { answer: "Còn 6 tháng" })).status, 200);
    assert.equal((await call("GET", path)).data[0].Answer, "Còn 6 tháng");
    assert.equal((await call("GET", "/questions?as=seller", SELLER)).data.length, 1);
    assert.equal((await call("DELETE", `/questions/${data.QuestionId}`, OTHER)).status, 403);
    assert.equal((await call("DELETE", `/questions/${data.QuestionId}`, ADMIN)).status, 200);
    assert.equal((await call("GET", path)).data.length, 0);
  },

  async "tin đã xem và thông tin tin đăng"(listing) {
    await call("POST", "/listing-views/4", BUYER);
    await call("POST", `/listing-views/${listing.ListingId}`, BUYER);
    await call("POST", `/listing-views/${listing.ListingId}`, BUYER);
    assert.equal((await call("GET", "/listing-views", BUYER)).data.length, 2);
    assert.equal((await call("POST", "/listing-views/3", BUYER)).status, 404, "không lộ tin bị ẩn");
    assert.equal((await call("GET", "/market/listings/3", BUYER)).status, 404);
    const context = (await call("GET", `/market/listings/${listing.ListingId}`, BUYER)).data;
    assert.equal(context.saved, true);
    assert.equal((await call("GET", `/market/listings/${listing.ListingId}`)).data.saved, undefined);
    assert.equal((await call("GET", "/market/summary", BUYER)).status, 200);
    await call("DELETE", "/listing-views", BUYER);
    assert.equal((await call("GET", "/listing-views", BUYER)).data.length, 0);
  },

  async "thông báo chung"() {
    const body = { title: "Bảo trì", message: "Website bảo trì tối nay" };
    assert.equal((await call("POST", "/admin/announcements", BUYER, body)).status, 403);
    assert.equal((await call("POST", "/admin/announcements", ADMIN, { ...body, linkUrl: "javascript:alert(1)" })).status, 400);
    assert.equal((await call("POST", "/admin/announcements", ADMIN, { ...body, startsAt: "2027-02-01", endsAt: "2027-01-01" })).status, 400);
    const { data } = await call("POST", "/admin/announcements", ADMIN, body);
    await call("POST", "/admin/announcements", ADMIN, { ...body, startsAt: "2099-01-01" });
    await call("POST", "/admin/announcements", ADMIN, { ...body, endsAt: "2020-01-01" });
    assert.equal((await call("GET", "/announcements")).data.length, 1, "chỉ hiện thông báo đang trong hạn");
    assert.equal((await call("PATCH", `/admin/announcements/${data.AnnouncementId}`, ADMIN, { ...body, isActive: false })).status, 200);
    assert.equal((await call("GET", "/announcements")).data.length, 0);
    assert.equal((await call("DELETE", `/admin/announcements/${data.AnnouncementId}`, ADMIN)).status, 200);
  },

  async "yêu cầu hỗ trợ"() {
    const { data } = await call("POST", "/support-tickets", BUYER, { topic: "ORDER", subject: "Đơn chưa giao", content: "Đơn của tôi chưa được giao hàng" });
    const path = `/support-tickets/${data.TicketId}`;
    assert.equal((await call("GET", path, OTHER)).status, 404);
    assert.equal((await call("GET", "/admin/support-tickets", BUYER)).status, 403);
    assert.equal((await call("GET", "/admin/pending-counts", ADMIN)).data.openSupportTickets, 1);
    assert.equal((await call("POST", `/admin${path}/messages`, ADMIN, { content: "Chúng tôi đang kiểm tra" })).status, 201);
    const ticket = (await call("GET", path, BUYER)).data;
    assert.deepEqual([ticket.Status, ticket.Messages.length, Boolean(ticket.Messages[1].IsStaff)], ["ANSWERED", 2, true]);
    assert.equal((await call("POST", `${path}/messages`, BUYER, { content: "Cảm ơn" })).status, 201);
    assert.equal((await call("GET", "/admin/support-tickets?status=OPEN", ADMIN)).data.length, 1);
    assert.equal((await call("POST", `/admin${path}/close`, ADMIN)).status, 200);
    assert.equal((await call("POST", `${path}/messages`, BUYER, { content: "Còn nữa" })).status, 409);
  },
};

(async () => {
  assert.match(db.sequelize.config.database, /_test$/);
  const server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api/v1`;
  let failed = 0;
  try {
    const listing = await db.Listings.findOne({ where: { SellerId: SELLER, Status: "ACTIVE" } });
    assert.ok(listing, "Cần dữ liệu demo gốc trong cơ sở dữ liệu *_test");
    for (const [name, check] of Object.entries(checks)) {
      try {
        await check(listing);
        console.log(`ĐẠT  ${name}`);
      } catch (error) {
        failed += 1;
        console.log(`LỖI  ${name}\n     ${error.stack}`);
      }
    }
  } finally {
    server.close();
    await db.sequelize.close();
  }
  process.exitCode = failed ? 1 : 0;
})();
