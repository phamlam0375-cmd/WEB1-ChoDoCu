'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { stubModels, stubModule } = require('./helpers/bStubs');

let listing;
let live;
const created = [];
stubModels({
  Listings: { findByPk: async () => listing },
  ListingOffers: {
    findOne: async () => live,
    create: async (data) => {
      created.push(data);
      return { OfferId: 1, ...data };
    },
  },
});
const sent = [];
stubModule('services/notification.service.js', { notify: async (userId, data) => sent.push({ userId, ...data }) });
const { createOffer } = require('../src/services/offers.service');

test.beforeEach(() => {
  listing = { ListingId: 9, SellerId: 6, Title: 'Tai nghe', Price: '100000.00', Status: 'ACTIVE' };
  live = null;
  created.length = 0;
  sent.length = 0;
});

test('trả giá hợp lệ: lưu đúng người bán và báo cho người bán', async () => {
  await createOffer(1, 9, { amount: 80000 });
  assert.equal(created[0].SellerId, 6);
  assert.equal(created[0].Amount, 80000);
  assert.equal(sent[0].userId, 6);
});

test('trả giá sai mức: dưới 30%, bằng giá bán, số lẻ, để trống', async () => {
  for (const amount of [29999, 100000, 1.5, '', null, -5]) {
    await assert.rejects(createOffer(1, 9, { amount }), `phải từ chối ${amount}`);
  }
  assert.equal(created.length, 0);
});

test('không trả giá hàng của mình, hàng đã giữ hoặc khi đang có đề nghị', async () => {
  await assert.rejects(createOffer(6, 9, { amount: 80000 }));
  listing.Status = 'RESERVED';
  await assert.rejects(createOffer(1, 9, { amount: 80000 }));
  listing.Status = 'ACTIVE';
  live = { OfferId: 3 };
  await assert.rejects(createOffer(1, 9, { amount: 80000 }));
  assert.equal(created.length, 0);
});
