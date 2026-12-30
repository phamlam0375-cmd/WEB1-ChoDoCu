"use strict";

// Thông báo chung hiện trên đầu mọi trang, do quản trị viên đăng.
const { Op } = require("sequelize");
const { sequelize, Announcements } = require("../models");
const { badRequest, notFound } = require("../utils/httpError");
const { parsePagination, pagedResponse, parseId, text, oneOf, parseDate, optionalUrl } = require("../utils/request");
const { logAdminAction } = require("../services/auditLog.service");

const TONES = ["INFO", "SUCCESS", "WARNING"];

const listActive = async (_req, res) => {
  const now = new Date();
  const data = await Announcements.findAll({
    where: {
      IsActive: true,
      StartsAt: { [Op.or]: [null, { [Op.lte]: now }] },
      EndsAt: { [Op.or]: [null, { [Op.gte]: now }] },
    },
    attributes: ["AnnouncementId", "Title", "Message", "LinkUrl", "Tone", "UpdatedAt"],
    order: [["AnnouncementId", "DESC"]],
    limit: 3,
  });
  return res.status(200).json({ success: true, data });
};

const listAll = async (req, res) => {
  const paging = parsePagination(req.query, 20);
  const result = await Announcements.findAndCountAll({ order: [["AnnouncementId", "DESC"]], limit: paging.limit, offset: paging.offset });
  return pagedResponse(res, result, paging);
};

const readBody = (body) => {
  const values = {
    Title: text(body.title, "tiêu đề", { required: true, max: 120 }),
    Message: text(body.message, "nội dung", { required: true, max: 500 }),
    LinkUrl: optionalUrl(body.linkUrl, "Đường dẫn"),
    Tone: oneOf(body.tone || "INFO", TONES, "Kiểu thông báo"),
    StartsAt: parseDate(body.startsAt, "Ngày bắt đầu"),
    EndsAt: parseDate(body.endsAt, "Ngày kết thúc", { endOfDay: true }),
    IsActive: body.isActive !== false,
  };
  if (values.StartsAt && values.EndsAt && values.StartsAt > values.EndsAt) throw badRequest("Ngày kết thúc phải sau ngày bắt đầu");
  return values;
};

const summary = (row) => ({ Title: row.Title, IsActive: Boolean(row.IsActive) });

const create = async (req, res) => {
  const values = readBody(req.body);
  const created = await sequelize.transaction(async (transaction) => {
    const row = await Announcements.create({ ...values, CreatedBy: req.user.UserId }, { transaction });
    await logAdminAction(req, { action: "ANNOUNCEMENT_CREATE", targetType: "ANNOUNCEMENT", targetId: row.AnnouncementId, newValue: summary(row) }, { transaction });
    return row;
  });
  return res.status(201).json({ success: true, message: "Đã đăng thông báo", data: created });
};

const find = async (req) => {
  const row = await Announcements.findByPk(parseId(req.params.id, "Mã thông báo"));
  if (!row) throw notFound("Không tìm thấy thông báo");
  return row;
};

const update = async (req, res) => {
  const row = await find(req);
  const values = readBody(req.body);
  const oldValue = summary(row);
  await sequelize.transaction(async (transaction) => {
    await row.update({ ...values, UpdatedAt: new Date() }, { transaction });
    await logAdminAction(req, { action: "ANNOUNCEMENT_UPDATE", targetType: "ANNOUNCEMENT", targetId: row.AnnouncementId, oldValue, newValue: summary(row) }, { transaction });
  });
  return res.status(200).json({ success: true, message: "Đã lưu thông báo", data: row });
};

const remove = async (req, res) => {
  const row = await find(req);
  await sequelize.transaction(async (transaction) => {
    await logAdminAction(req, { action: "ANNOUNCEMENT_DELETE", targetType: "ANNOUNCEMENT", targetId: row.AnnouncementId, oldValue: summary(row) }, { transaction });
    await row.destroy({ transaction });
  });
  return res.status(200).json({ success: true, message: "Đã xóa thông báo" });
};

module.exports = { listActive, listAll, create, update, remove };
