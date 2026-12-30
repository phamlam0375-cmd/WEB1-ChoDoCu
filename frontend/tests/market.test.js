import test from 'node:test'
import assert from 'node:assert/strict'
import { listingImage, savedChanges, timeLeft } from '../src/lib/market.js'

test('đồng bộ tin đã lưu: tách đúng tin mới bấm tim và tin vừa bỏ', () => {
  assert.deepEqual(savedChanges([1, '2', 3], [2, 4]), { added: [1, 3], removed: [4] })
  assert.deepEqual(savedChanges([5], [5]), { added: [], removed: [] })
})

test('ảnh tin đăng: đổi đúng ba dạng đường dẫn và có ảnh thay thế', () => {
  assert.equal(listingImage('/demo/listings/a.jpg'), '/api/v1/uploads/listings/a.jpg')
  assert.equal(listingImage('/listings/b.jpg'), '/api/v1/uploads/listings/b.jpg')
  assert.equal(listingImage('https://x.test/c.jpg'), 'https://x.test/c.jpg')
  assert.equal(listingImage(null), '/product-placeholder.svg')
})

test('thời gian còn lại của giá đề nghị', () => {
  const now = Date.parse('2026-01-01T00:00:00Z')
  const after = (minutes) => new Date(now + minutes * 60000).toISOString()
  assert.equal(timeLeft(after(30), now), 'còn 30 phút')
  assert.equal(timeLeft(after(47 * 60), now), 'còn 47 giờ')
  assert.equal(timeLeft(after(7 * 1440), now), 'còn 7 ngày')
  assert.equal(timeLeft(after(-1), now), 'đã hết hạn')
})
