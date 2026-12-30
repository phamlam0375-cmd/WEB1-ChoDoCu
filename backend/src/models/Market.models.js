"use strict";

// Các bảng tiện ích mua bán của phân hệ B (migration 20261230000100).
const { DataTypes } = require("sequelize");
const sequelize = require("../database");

const { STRING, DECIMAL, DATE, BOOLEAN, TEXT, NOW } = DataTypes;
const UINT = DataTypes.INTEGER.UNSIGNED;
const id = { type: UINT, primaryKey: true, autoIncrement: true, allowNull: false };
const required = (type) => ({ type, allowNull: false });
const optional = (type) => ({ type, allowNull: true });
const key = { type: UINT, primaryKey: true, allowNull: false };
const now = { type: DATE, allowNull: false, defaultValue: NOW };
// Sequelize ghi tên cột vào chính object định nghĩa nên mỗi cột phải là một bản sao riêng.
const define = (name, columns) => sequelize.define(name, Object.fromEntries(Object.entries(columns).map(([column, type]) => [column, { ...type }])), { tableName: name, timestamps: false });

const Favorites = define("Favorites", { UserId: key, ListingId: key, LastPrice: optional(DECIMAL(18, 2)), CreatedAt: now });

const ListingOffers = define("ListingOffers", {
  OfferId: id,
  ListingId: required(UINT),
  BuyerId: required(UINT),
  SellerId: required(UINT),
  Amount: required(DECIMAL(18, 2)),
  CounterAmount: optional(DECIMAL(18, 2)),
  AgreedAmount: optional(DECIMAL(18, 2)),
  OriginalPrice: required(DECIMAL(18, 2)),
  Message: optional(STRING(300)),
  Status: { ...required(STRING(20)), defaultValue: "PENDING" },
  ExpiresAt: required(DATE),
  CreatedAt: now,
  UpdatedAt: optional(DATE),
});

const SellerFollows = define("SellerFollows", { FollowerId: key, SellerId: key, CreatedAt: now });

const SavedSearches = define("SavedSearches", {
  SavedSearchId: id,
  UserId: required(UINT),
  Name: required(STRING(100)),
  Keyword: optional(STRING(100)),
  CategoryId: optional(UINT),
  MinPrice: optional(DECIMAL(18, 2)),
  MaxPrice: optional(DECIMAL(18, 2)),
  Location: optional(STRING(100)),
  CreatedAt: now,
});

const ListingQuestions = define("ListingQuestions", {
  QuestionId: id,
  ListingId: required(UINT),
  AskerId: required(UINT),
  Question: required(STRING(500)),
  Answer: optional(STRING(1000)),
  AnsweredAt: optional(DATE),
  Status: { ...required(STRING(20)), defaultValue: "VISIBLE" },
  CreatedAt: now,
});

const ListingViews = define("ListingViews", { UserId: key, ListingId: key, ViewedAt: now });
const ListingAlerts = define("ListingAlerts", { ListingId: key, CreatedAt: now });

const Announcements = define("Announcements", {
  AnnouncementId: id,
  Title: required(STRING(120)),
  Message: required(STRING(500)),
  LinkUrl: optional(STRING(255)),
  Tone: { ...required(STRING(20)), defaultValue: "INFO" },
  StartsAt: optional(DATE),
  EndsAt: optional(DATE),
  IsActive: { ...required(BOOLEAN), defaultValue: true },
  CreatedBy: required(UINT),
  CreatedAt: now,
  UpdatedAt: optional(DATE),
});

const SupportTickets = define("SupportTickets", {
  TicketId: id,
  UserId: required(UINT),
  Topic: required(STRING(30)),
  Subject: required(STRING(150)),
  Status: { ...required(STRING(20)), defaultValue: "OPEN" },
  CreatedAt: now,
  UpdatedAt: now,
});

const SupportMessages = define("SupportMessages", {
  MessageId: id,
  TicketId: required(UINT),
  SenderId: required(UINT),
  IsStaff: { ...required(BOOLEAN), defaultValue: false },
  Content: required(TEXT),
  CreatedAt: now,
});

module.exports = {
  Favorites,
  ListingOffers,
  SellerFollows,
  SavedSearches,
  ListingQuestions,
  ListingViews,
  ListingAlerts,
  Announcements,
  SupportTickets,
  SupportMessages,
};
