const Organization = require("../models/Organization");
const User = require("../models/User");
const Document = require("../models/Document");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const AuditLog = require("../models/AuditLog");

const overview = async (req, res, next) => {
  try {
    const organizationFilter = req.role.roleName === "SUPER_ADMIN" ? {} : { organizationId: req.organizationId };
    const [organizations, users, documents, processedDocuments, conversations, messages, failedJobs] = await Promise.all([
      Organization.countDocuments(req.role.roleName === "SUPER_ADMIN" ? {} : { _id: req.organizationId }),
      User.countDocuments(organizationFilter),
      Document.countDocuments(organizationFilter),
      Document.countDocuments({ ...organizationFilter, processingStatus: "Completed" }),
      Conversation.countDocuments(organizationFilter),
      Message.countDocuments({ role: "assistant", ...(req.role.roleName === "SUPER_ADMIN" ? {} : { conversationId: { $in: await Conversation.distinct("_id", organizationFilter) } }) }),
      Document.countDocuments({ ...organizationFilter, processingStatus: "Failed" })
    ]);

    res.json({
      success: true,
      data: {
        totalOrganizations: organizations,
        totalUsers: users,
        totalDocuments: documents,
        totalProcessedDocuments: processedDocuments,
        totalAIQueries: messages,
        totalConversations: conversations,
        failedProcessingJobs: failedJobs
      }
    });
  } catch (error) {
    next(error);
  }
};

const usage = async (req, res, next) => {
  try {
    const filter = req.role.roleName === "SUPER_ADMIN" ? {} : { organizationId: req.organizationId };
    const result = await Message.aggregate([
      { $match: { role: "assistant" } },
      { $lookup: { from: "conversations", localField: "conversationId", foreignField: "_id", as: "conversation" } },
      { $unwind: "$conversation" },
      { $match: req.role.roleName === "SUPER_ADMIN" ? {} : { "conversation.organizationId": req.organizationId } },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, queries: { $sum: 1 }, tokens: { $sum: "$tokenUsage" }, averageResponseTime: { $avg: "$responseTime" } } },
      { $sort: { _id: -1 } },
      { $limit: 90 },
      { $sort: { _id: 1 } }
    ]);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

const auditLogs = async (req, res, next) => {
  try {
    const filter = req.role.roleName === "SUPER_ADMIN" ? {} : { organizationId: req.organizationId };
    const rows = await AuditLog.find(filter).sort({ timestamp: -1 }).limit(200).populate("userId", "name email");
    res.json({ success: true, data: rows });
  } catch (error) {
    next(error);
  }
};

module.exports = { overview, usage, auditLogs };
