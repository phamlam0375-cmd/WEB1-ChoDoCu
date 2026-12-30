"use strict";

// Yêu cầu hỗ trợ: người dùng gửi, quản trị viên trả lời, trao đổi qua lại tới khi đóng.
const { Op, fn, col } = require("sequelize");
const { sequelize, Users, SupportTickets, SupportMessages } = require("../models");
const { conflict, notFound } = require("../utils/httpError");
const { parsePagination, pagedResponse, parseId, text, oneOf } = require("../utils/request");
const { logAdminAction } = require("../services/auditLog.service");
const { notify } = require("../services/notification.service");

const TOPICS = ["ACCOUNT", "ORDER", "PAYMENT", "LISTING", "SAFETY", "OTHER"];
const STATUSES = ["OPEN", "ANSWERED", "CLOSED"];
const MAX_OPEN = 5;

const isAdminRoute = (req) => req.baseUrl.endsWith("/admin");

const createTicket = async (req, res) => {
  const topic = oneOf(req.body.topic, TOPICS, "Chủ đề");
  const subject = text(req.body.subject, "tiêu đề", { required: true, min: 5, max: 150 });
  const content = text(req.body.content, "nội dung", { required: true, min: 10, max: 2000 });
  const open = await SupportTickets.count({ where: { UserId: req.user.UserId, Status: { [Op.ne]: "CLOSED" } } });
  if (open >= MAX_OPEN) throw conflict(`Bạn đang có ${MAX_OPEN} yêu cầu chưa đóng. Vui lòng trao đổi tiếp trong các yêu cầu đó.`);
  const ticket = await sequelize.transaction(async (transaction) => {
    const row = await SupportTickets.create({ UserId: req.user.UserId, Topic: topic, Subject: subject }, { transaction });
    await SupportMessages.create({ TicketId: row.TicketId, SenderId: req.user.UserId, Content: content }, { transaction });
    return row;
  });
  return res.status(201).json({ success: true, message: "Đã gửi yêu cầu hỗ trợ", data: ticket });
};

const listTickets = async (req, res) => {
  const admin = isAdminRoute(req);
  const paging = parsePagination(req.query, 20);
  const where = admin ? {} : { UserId: req.user.UserId };
  if (req.query.status) where.Status = oneOf(req.query.status, STATUSES, "Trạng thái");
  const { count, rows } = await SupportTickets.findAndCountAll({
    where,
    order: admin ? [[fn("FIELD", col("Status"), "OPEN", "ANSWERED", "CLOSED"), "ASC"], ["UpdatedAt", "DESC"]] : [["UpdatedAt", "DESC"]],
    limit: paging.limit,
    offset: paging.offset,
    raw: true,
  });
  if (!admin) return pagedResponse(res, { rows, count }, paging);
  const people = await Users.findAll({ where: { UserId: { [Op.in]: rows.map((row) => row.UserId) } }, attributes: ["UserId", "FullName", "Email"], raw: true });
  const personOf = new Map(people.map((person) => [person.UserId, person]));
  const counts = await SupportTickets.findAll({ attributes: ["Status", [fn("COUNT", col("TicketId")), "total"]], group: ["Status"], raw: true });
  return pagedResponse(res, { rows: rows.map((row) => ({ ...row, User: personOf.get(row.UserId) || null })), count }, paging, {
    counts: Object.fromEntries(counts.map((item) => [item.Status, Number(item.total)])),
  });
};

const findTicket = async (req, options = {}) => {
  const where = { TicketId: parseId(req.params.id, "Mã yêu cầu"), ...(isAdminRoute(req) ? {} : { UserId: req.user.UserId }) };
  const ticket = await SupportTickets.findOne({ where, ...options });
  if (!ticket) throw notFound("Không tìm thấy yêu cầu hỗ trợ");
  return ticket;
};

const getTicket = async (req, res) => {
  const ticket = await findTicket(req);
  const [messages, user] = await Promise.all([
    SupportMessages.findAll({ where: { TicketId: ticket.TicketId }, order: [["MessageId", "ASC"]], raw: true }),
    Users.findByPk(ticket.UserId, { attributes: ["UserId", "FullName", "Email"], raw: true }),
  ]);
  return res.status(200).json({ success: true, data: { ...ticket.get({ plain: true }), User: user, Messages: messages } });
};

const replyTicket = async (req, res) => {
  const content = text(req.body.content, "nội dung", { required: true, min: 2, max: 2000 });
  const admin = isAdminRoute(req);
  await sequelize.transaction(async (transaction) => {
    const ticket = await findTicket(req, { transaction, lock: transaction.LOCK.UPDATE });
    if (ticket.Status === "CLOSED") throw conflict("Yêu cầu đã đóng. Vui lòng tạo yêu cầu mới.");
    await SupportMessages.create({ TicketId: ticket.TicketId, SenderId: req.user.UserId, IsStaff: admin, Content: content }, { transaction });
    await ticket.update({ Status: admin ? "ANSWERED" : "OPEN", UpdatedAt: new Date() }, { transaction });
    if (admin) {
      await logAdminAction(req, { action: "SUPPORT_REPLY", targetType: "SUPPORT_TICKET", targetId: ticket.TicketId }, { transaction });
      await notify(ticket.UserId, { type: "SUPPORT", title: "Yêu cầu hỗ trợ có trả lời", message: `"${ticket.Subject}": ${content.slice(0, 250)} Xem ở mục Trợ giúp trong trang tài khoản.`, referenceType: "SUPPORT_TICKET", referenceId: ticket.TicketId }, { transaction });
    }
  });
  return res.status(201).json({ success: true, message: "Đã gửi trả lời" });
};

const closeTicket = async (req, res) => {
  const admin = isAdminRoute(req);
  await sequelize.transaction(async (transaction) => {
    const ticket = await findTicket(req, { transaction, lock: transaction.LOCK.UPDATE });
    if (ticket.Status === "CLOSED") throw conflict("Yêu cầu đã đóng");
    const oldStatus = ticket.Status;
    await ticket.update({ Status: "CLOSED", UpdatedAt: new Date() }, { transaction });
    if (admin) {
      await logAdminAction(req, { action: "SUPPORT_CLOSE", targetType: "SUPPORT_TICKET", targetId: ticket.TicketId, oldValue: { Status: oldStatus }, newValue: { Status: "CLOSED" } }, { transaction });
      await notify(ticket.UserId, { type: "SUPPORT", title: "Yêu cầu hỗ trợ đã đóng", message: `"${ticket.Subject}" đã được xử lý xong.`, referenceType: "SUPPORT_TICKET", referenceId: ticket.TicketId }, { transaction });
    }
  });
  return res.status(200).json({ success: true, message: "Đã đóng yêu cầu" });
};

module.exports = { createTicket, listTickets, getTicket, replyTicket, closeTicket };
