"use strict";

// Nạp các model và khai báo quan hệ ở một chỗ để include giữa các bảng dùng được ở mọi controller.
const { DataTypes } = require("sequelize");
const sequelize = require("../database");
const DeliveryFeeRules = require('./D12_UocTinhPhiGiaoHang/DeliveryFeeRules.model');
const Users = require("./Users.model");
const Roles = require("./Roles.model");
const UserRoles = require("./UserRoles.model");
const PartnerApplications = require("./PartnerApplications.model");
const Categories = require("./Categories.model");
const ConditionOptions = require("./ConditionOptions.model");
const Listings = require("./Listings.model");
const ListingMedia = require("./ListingMedia.model");
const ListingPromotions = require("./ListingPromotions.model");
const Orders = require("./Orders.model");
const Payments = require("./Payments.model");
const RefundRequests = require("./RefundRequests.model");
const Commissions = require("./Commissions.model");
const Reports = require("./Reports.model");
const ListingAiReviews = require("./ListingAiReviews.model");
const Notifications = require("./Notifications.model");
const StatusHistories = require("./StatusHistories.model");
const AdminAuditLogs = require("./AdminAuditLogs.model");
const SystemSettings = require("./SystemSettings.model");
const VerificationCodes = require("./VerificationCodes.model");
const Store = require("./Store.model");
const DriverProfiles = require("./DriverProfiles.model");
const Deliveries = require("./Deliveries.model");
const Conversations = require("./Conversations.model");
const ConversationParticipants = require("./ConversationParticipants.model");
const Messages = require("./Messages.model");
const Reviews = require("./Reviews.model");
const marketModels = require("./Market.models");
const CreditPackages = require("./CreditPackaged.model")(sequelize, DataTypes);
const UserCredits = require("./UserCredit.model")(sequelize, DataTypes);
const PromotionOrders = require("./PromotionOrder.model")(sequelize, DataTypes);
const CreditTransactions = require("./CreditTransaction.model")(sequelize, DataTypes);

Users.belongsToMany(Roles, { through: UserRoles, foreignKey: "UserId", otherKey: "RoleId", as: "Roles" });
Roles.belongsToMany(Users, { through: UserRoles, foreignKey: "RoleId", otherKey: "UserId", as: "Users" });
UserRoles.belongsTo(Roles, { foreignKey: "RoleId" });
UserRoles.belongsTo(Users, { foreignKey: "UserId" });

PartnerApplications.belongsTo(Users, { foreignKey: "UserId", as: "Applicant" });
PartnerApplications.belongsTo(Users, { foreignKey: "ReviewedBy", as: "Reviewer" });

Listings.belongsTo(Users, { foreignKey: "SellerId", as: "Seller" });
Listings.belongsTo(Categories, { foreignKey: "CategoryId", as: "Category" });
Categories.hasMany(Listings, { foreignKey: "CategoryId", as: "Listings" });
Listings.hasMany(ListingMedia, { foreignKey: "ListingId", as: "Media" });
Listings.hasOne(ListingAiReviews, { foreignKey: "ListingId", as: "AiReview" });

ListingPromotions.belongsTo(Listings, { foreignKey: "ListingId", as: "Listing" });
ListingPromotions.belongsTo(Users, { foreignKey: "SellerId", as: "Seller" });
ListingPromotions.belongsTo(PromotionOrders, { foreignKey: "PromotionOrderId", as: "PromotionOrder" });
Listings.hasMany(ListingPromotions, { foreignKey: "ListingId", as: "Promotions" });

Orders.belongsTo(Users, { foreignKey: "BuyerId", as: "Buyer" });
Orders.belongsTo(Users, { foreignKey: "SellerId", as: "Seller" });
Orders.belongsTo(Listings, { foreignKey: "ListingId", as: "Listing" });
Orders.hasOne(Payments, { foreignKey: "OrderId", as: "Payment" });
Orders.hasOne(Commissions, { foreignKey: "OrderId", as: "Commission" });
Orders.hasMany(RefundRequests, { foreignKey: "OrderId", as: "RefundRequests" });
Orders.hasMany(Reviews, { foreignKey: "OrderId", as: "Reviews" });

Reviews.belongsTo(Users, { foreignKey: "ReviewerId", as: "Reviewer" });
Reviews.belongsTo(Users, { foreignKey: "TargetUserId", as: "Target" });

RefundRequests.belongsTo(Orders, { foreignKey: "OrderId", as: "Order" });
RefundRequests.belongsTo(Users, { foreignKey: "RequestedBy", as: "Requester" });
RefundRequests.belongsTo(Users, { foreignKey: "ReviewedBy", as: "Reviewer" });

Commissions.belongsTo(Orders, { foreignKey: "OrderId", as: "Order" });
Commissions.belongsTo(Users, { foreignKey: "SellerId", as: "Seller" });
Commissions.belongsTo(Users, { foreignKey: "ConfirmedBy", as: "Confirmer" });

Reports.belongsTo(Users, { foreignKey: "ReporterId", as: "Reporter" });
Reports.belongsTo(Users, { foreignKey: "ReportedUserId", as: "ReportedUser" });
Reports.belongsTo(Users, { foreignKey: "HandledBy", as: "Handler" });
Reports.belongsTo(Listings, { foreignKey: "ListingId", as: "Listing" });
Reports.belongsTo(Orders, { foreignKey: "OrderId", as: "Order" });

AdminAuditLogs.belongsTo(Users, { foreignKey: "AdminId", as: "Admin" });
SystemSettings.belongsTo(Users, { foreignKey: "UpdatedBy", as: "Updater" });
VerificationCodes.belongsTo(Users, { foreignKey: "UserId", as: "User" });

Conversations.belongsTo(Listings, { foreignKey: "ListingId", as: "Listing" });
Conversations.belongsTo(Orders, { foreignKey: "OrderId", as: "Order" });
Conversations.belongsTo(Users, { foreignKey: "BuyerId", as: "Buyer" });
Conversations.belongsTo(Users, { foreignKey: "CreatedBy", as: "Creator" });
Conversations.hasMany(Messages, { foreignKey: "ConversationId", as: "Messages" });
Conversations.hasMany(ConversationParticipants, { foreignKey: "ConversationId", as: "Participants" });

ConversationParticipants.belongsTo(Conversations, { foreignKey: "ConversationId", as: "Conversation" });
ConversationParticipants.belongsTo(Users, { foreignKey: "UserId", as: "User" });
ConversationParticipants.belongsTo(Messages, { foreignKey: "LastReadMessageId", as: "LastReadMessage" });

Messages.belongsTo(Conversations, { foreignKey: "ConversationId", as: "Conversation" });
Messages.belongsTo(Users, { foreignKey: "SenderId", as: "Sender" });

Store.belongsTo(Users, { foreignKey: "OwnerId", as: "Owner" });
Users.hasOne(Store, { foreignKey: "OwnerId", as: "Store" });

CreditPackages.hasMany(CreditTransactions, { foreignKey: "PackageId", as: "transactions" });
UserCredits.belongsTo(Users, { foreignKey: "UserId", as: "user" });
PromotionOrders.belongsTo(Users, { foreignKey: "BuyerId", as: "buyer" });
PromotionOrders.hasMany(ListingPromotions, { foreignKey: "PromotionOrderId", as: "items" });
PromotionOrders.hasMany(CreditTransactions, { foreignKey: "PromotionOrderId", as: "transactions" });
CreditTransactions.belongsTo(Users, { foreignKey: "UserId", as: "user" });
CreditTransactions.belongsTo(CreditPackages, { foreignKey: "PackageId", as: "package" });
CreditTransactions.belongsTo(PromotionOrders, { foreignKey: "PromotionOrderId", as: "promotionOrder" });

module.exports = {
  DeliveryFeeRules,
  sequelize,
  Users,
  Roles,
  UserRoles,
  PartnerApplications,
  Categories,
  ConditionOptions,
  Listings,
  ListingMedia,
  ListingPromotions,
  Orders,
  Payments,
  RefundRequests,
  Commissions,
  Reports,
  ListingAiReviews,
  Notifications,
  StatusHistories,
  AdminAuditLogs,
  SystemSettings,
  VerificationCodes,
  Store,
  DriverProfiles,
  Deliveries,
  Conversations,
  ConversationParticipants,
  Messages,
  Reviews,
  CreditPackages,
  UserCredits,
  PromotionOrders,
  CreditTransactions,
  ...marketModels,
};
