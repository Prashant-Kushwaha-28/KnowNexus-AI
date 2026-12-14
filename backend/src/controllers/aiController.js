const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const KnowledgeBase = require("../models/KnowledgeBase");
const Document = require("../models/Document");
const Feedback = require("../models/Feedback");
const { retrieveChunks } = require("../rag/retrieval");
const { generateAnswer } = require("../rag/generation");
const { createError, requireText } = require("../utils/response");

const {
  getAuthorizedKnowledgeBaseIds,
  checkMessageAccess,
} = require("../services/knowledgeAccess");

const search = async (req, res, next) => {
  try {
    const question = requireText(req.body.question, "Question");
    const requestedIds = Array.isArray(req.body.knowledgeBaseIds)
      ? req.body.knowledgeBaseIds
      : null;
    const knowledgeBaseIds = await getAuthorizedKnowledgeBaseIds(
      req,
      requestedIds,
    );
    if (requestedIds && knowledgeBaseIds.length !== requestedIds.length) {
      throw createError(403, "One or more knowledge bases are not accessible");
    }

    const sources = await retrieveChunks({
      question,
      organizationId: req.organizationId,
      knowledgeBaseIds,
      documentId: req.body.documentId,
      topK: 1,
    });

    const documentIds = [
      ...new Set(sources.map((source) => String(source.documentId))),
    ];
    const documents = await Document.find({ _id: { $in: documentIds } }).select(
      "originalName",
    );
    const names = new Map(
      documents.map((document) => [
        String(document._id),
        document.originalName,
      ]),
    );

    res.json({
      success: true,
      data: sources.map((source) => ({
        documentId: source.documentId,
        documentName: names.get(String(source.documentId)) || "Document",
        pageNumber: source.pageNumber,
        content: source.content,
        score: Number(source.score.toFixed(4)),
      })),
    });
  } catch (error) {
    next(error);
  }
};

const chat = async (req, res, next) => {
  try {
    const question = requireText(req.body.question, "Question");
    let conversation;

    if (req.body.conversationId) {
      conversation = await Conversation.findOne({
        _id: req.body.conversationId,
        organizationId: req.organizationId,
        userId: req.user._id,
      });
      if (!conversation) throw createError(404, "Conversation not found");
    }

    const requestedIds = Array.isArray(req.body.knowledgeBaseIds)
      ? req.body.knowledgeBaseIds
      : conversation
        ? conversation.knowledgeBaseIds.map(String)
        : null;

    const knowledgeBaseIds = await getAuthorizedKnowledgeBaseIds(
      req,
      requestedIds,
    );
    if (requestedIds && knowledgeBaseIds.length !== requestedIds.length) {
      throw createError(403, "One or more knowledge bases are not accessible");
    }

    if (!conversation) {
      conversation = await Conversation.create({
        organizationId: req.organizationId,
        userId: req.user._id,
        title: question.slice(0, 70),
        knowledgeBaseIds,
      });
    }

    const startTime = Date.now();
    const sources = await retrieveChunks({
      question,
      organizationId: req.organizationId,
      knowledgeBaseIds,
      documentId: req.body.documentId,
      topK: 5,
    });

    const documents = await Document.find({
      _id: { $in: [...new Set(sources.map((row) => row.documentId))] },
    }).select("originalName");
    const names = new Map(
      documents.map((document) => [
        String(document._id),
        document.originalName,
      ]),
    );
    const sourceList = sources.map((source) => ({
      documentId: String(source.documentId),
      documentName: names.get(String(source.documentId)) || "Document",
      pageNumber: source.pageNumber,
      content: source.content,
      score: Number(source.score.toFixed(4)),
    }));

    const answer = await generateAnswer(question, sourceList);

    const citations = [...answer.content.matchAll(/\[Source (\d+)\]/g)];

    const sourceIndexes = [
      ...new Set(citations.map((citation) => Number(citation[1]) - 1)),
    ];

    let finalSources = [];

    if (sourceIndexes.length === 1 && sourceList[sourceIndexes[0]]) {
      finalSources = [sourceList[sourceIndexes[0]]];

      answer.content = answer.content.replace(/\[Source \d+\]/g, "[Source 1]");
    } else {
      answer.content =
        "I could not find this information in the available documents.";
    }
    await Message.create({
      conversationId: conversation._id,
      role: "user",
      content: question,
    });
    const assistantMessage = await Message.create({
      conversationId: conversation._id,
      role: "assistant",
      content: answer.content,
      sources: finalSources,
      tokenUsage: answer.tokenUsage,
      responseTime: Date.now() - startTime,
    });
    conversation.knowledgeBaseIds = knowledgeBaseIds;
    conversation.updatedAt = new Date();
    await conversation.save();

    res.json({
      success: true,
      data: {
        conversationId: conversation._id,
        message: assistantMessage,
      },
    });
  } catch (error) {
    next(error);
  }
};

const feedback = async (req, res, next) => {
  try {
    const message = await Message.findOne({
      _id: req.body.messageId,
      role: "assistant",
    });
    if (!message) throw createError(404, "Message not found");

    const conversation = await Conversation.findOne({
      _id: message.conversationId,
      userId: req.user._id,
      organizationId: req.organizationId,
    });
    if (!conversation) throw createError(403, "Feedback access denied");

    const rating = req.body.rating;
    if (!["helpful", "not-helpful"].includes(rating))
      throw createError(400, "Invalid rating");

    await Feedback.findOneAndUpdate(
      { messageId: message._id },
      {
        messageId: message._id,
        userId: req.user._id,
        rating,
        comments: String(req.body.comments || ""),
      },
      { upsert: true, new: true },
    );
    message.feedback = rating;
    await message.save();
    res.json({ success: true, message: "Feedback saved" });
  } catch (error) {
    next(error);
  }
};

const sources = async (req, res, next) => {
  try {
    const message = await Message.findById(req.params.messageId);
    if (!message) throw createError(404, "Message not found");
    const conversation = await Conversation.findOne({
      _id: message.conversationId,
      organizationId: req.organizationId,
      userId: req.user._id,
    });
    if (!conversation) throw createError(403, "Source access denied");
    if (!(await checkMessageAccess(req, [message])))
      throw createError(403, "Source access revoked");
    res.json({ success: true, data: message.sources });
  } catch (error) {
    next(error);
  }
};

module.exports = { search, chat, feedback, sources };
