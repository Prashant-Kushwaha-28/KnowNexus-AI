const Feedback = require("../models/Feedback");
const { getAuthorizedKnowledgeBaseIds, checkMessageAccess } = require("../services/knowledgeAccess");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const KnowledgeBase = require("../models/KnowledgeBase");
const { createError, requireText } = require("../utils/response");

const listConversations = async (req, res, next) => {
  try {
    const conversations = await Conversation.find({
      organizationId: req.organizationId,
      userId: req.user._id
    }).sort({ updatedAt: -1 });
    res.json({ success: true, data: conversations });
  } catch (error) {
    next(error);
  }
};

const createConversation = async (req, res, next) => {
  try {
    const knowledgeBaseIds = Array.isArray(req.body.knowledgeBaseIds) ? req.body.knowledgeBaseIds : [];
    if (knowledgeBaseIds.length) {
      const count = (await getAuthorizedKnowledgeBaseIds(req, knowledgeBaseIds)).length;
      if (count !== knowledgeBaseIds.length) throw createError(403, "One or more knowledge bases are not accessible");
    }

    const conversation = await Conversation.create({
      organizationId: req.organizationId,
      userId: req.user._id,
      title: String(req.body.title || "New conversation"),
      knowledgeBaseIds
    });
    res.status(201).json({ success: true, data: conversation });
  } catch (error) {
    next(error);
  }
};

const getConversation = async (req, res, next) => {
  try {
    const conversation = await Conversation.findOne({
      _id: req.params.id, organizationId: req.organizationId, userId: req.user._id
    });
    if (!conversation) throw createError(404, "Conversation not found");
    const messages = await Message.find({ conversationId: conversation._id }).sort({ createdAt: 1 });
    if (!(await checkMessageAccess(req, messages))) throw createError(403, "Conversation contains sources you can no longer access");
    res.json({ success: true, data: { conversation, messages } });
  } catch (error) {
    next(error);
  }
};

const updateConversation = async (req, res, next) => {
  try {
    const conversation = await Conversation.findOne({
      _id: req.params.id, organizationId: req.organizationId, userId: req.user._id
    });
    if (!conversation) throw createError(404, "Conversation not found");
    if (req.body.title) conversation.title = requireText(req.body.title, "Title");
    if (req.body.knowledgeBaseIds !== undefined) {
      if (!Array.isArray(req.body.knowledgeBaseIds)) throw createError(400, "Knowledge bases must be an array");
      const count = (await getAuthorizedKnowledgeBaseIds(req, req.body.knowledgeBaseIds)).length;
      if (count !== req.body.knowledgeBaseIds.length) throw createError(403, "One or more knowledge bases are not accessible");
      conversation.knowledgeBaseIds = req.body.knowledgeBaseIds;
    }
    await conversation.save();
    res.json({ success: true, data: conversation });
  } catch (error) {
    next(error);
  }
};

const deleteConversation = async (req, res, next) => {
  try {
    const conversation = await Conversation.findOneAndDelete({
      _id: req.params.id, organizationId: req.organizationId, userId: req.user._id
    });
    if (!conversation) throw createError(404, "Conversation not found");
    const messageIds = await Message.distinct("_id", { conversationId: conversation._id });
    await Feedback.deleteMany({ messageId: { $in: messageIds } });
    await Message.deleteMany({ conversationId: conversation._id });
    res.json({ success: true, message: "Conversation deleted" });
  } catch (error) {
    next(error);
  }
};

module.exports = { listConversations, createConversation, getConversation, updateConversation, deleteConversation };
