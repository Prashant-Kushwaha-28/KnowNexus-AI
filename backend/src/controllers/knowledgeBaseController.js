const { getAuthorizedKnowledgeBaseIds } = require("../services/knowledgeAccess");
const fs = require("node:fs/promises");
const KnowledgeBase = require("../models/KnowledgeBase");
const Department = require("../models/Department");
const User = require("../models/User");
const Organization = require("../models/Organization");
const Document = require("../models/Document");
const DocumentChunk = require("../models/DocumentChunk");
const { createError, requireText } = require("../utils/response");
const { createAuditLog } = require("../services/audit");

const listKnowledgeBases = async (req, res, next) => {
  try {
    const ids = await getAuthorizedKnowledgeBaseIds(req);
    const visible = await KnowledgeBase.find({ _id: { $in: ids } }).populate("departmentIds", "departmentName").sort({ createdAt: -1 });
    res.json({ success: true, data: visible });
  } catch (error) {
    next(error);
  }
};

const createKnowledgeBase = async (req, res, next) => {
  try {
    const organizationId = req.role.roleName === "SUPER_ADMIN" ? req.body.organizationId : req.organizationId;
    if (!organizationId || !(await Organization.exists({ _id: organizationId }))) {
      throw createError(400, "Select a valid organization");
    }

    const departmentIds = Array.isArray(req.body.departmentIds) ? req.body.departmentIds : [];
    if (departmentIds.length) {
      const count = await Department.countDocuments({ _id: { $in: departmentIds }, organizationId });
      if (count !== departmentIds.length) throw createError(400, "One or more departments are invalid");
    }
    const allowedUserIds = Array.isArray(req.body.allowedUserIds) ? req.body.allowedUserIds : [];
    if (allowedUserIds.length) {
      const userCount = await User.countDocuments({ _id: { $in: allowedUserIds }, organizationId });
      if (userCount !== allowedUserIds.length) throw createError(400, "One or more allowed users are invalid");
    }

    const knowledgeBase = await KnowledgeBase.create({
      organizationId,
      name: requireText(req.body.name, "Knowledge base name"),
      description: String(req.body.description || ""),
      departmentIds,
      allowedUserIds,
      createdBy: req.user._id
    });
    await createAuditLog(req, "knowledgebase.created", knowledgeBase._id.toString());
    res.status(201).json({ success: true, data: knowledgeBase });
  } catch (error) {
    next(error);
  }
};

const getKnowledgeBase = async (req, res, next) => {
  try {
    const filter = { _id: req.params.id };
    if (req.role.roleName !== "SUPER_ADMIN") filter.organizationId = req.organizationId;
    const knowledgeBase = await KnowledgeBase.findOne(filter);
    if (!knowledgeBase) throw createError(404, "Knowledge base not found");
    if (req.role.roleName === "EMPLOYEE") {
      const departmentAllowed = !knowledgeBase.departmentIds.length ||
        knowledgeBase.departmentIds.some(id => String(id) === String(req.user.departmentId));
      const userAllowed = !knowledgeBase.allowedUserIds.length ||
        knowledgeBase.allowedUserIds.some(id => String(id) === String(req.user._id));
      if (!departmentAllowed || !userAllowed) throw createError(403, "Knowledge base access denied");
    }
    res.json({ success: true, data: knowledgeBase });
  } catch (error) {
    next(error);
  }
};

const updateKnowledgeBase = async (req, res, next) => {
  try {
    const filter = { _id: req.params.id };
    if (req.role.roleName !== "SUPER_ADMIN") filter.organizationId = req.organizationId;
    const knowledgeBase = await KnowledgeBase.findOne(filter);
    if (!knowledgeBase) throw createError(404, "Knowledge base not found");
    if (req.body.name) knowledgeBase.name = requireText(req.body.name, "Knowledge base name");
    if (req.body.description !== undefined) knowledgeBase.description = String(req.body.description);
    if (req.body.departmentIds) {
      const count = await Department.countDocuments({
        _id: { $in: req.body.departmentIds },
        organizationId: knowledgeBase.organizationId
      });
      if (count !== req.body.departmentIds.length) throw createError(400, "One or more departments are invalid");
      knowledgeBase.departmentIds = req.body.departmentIds;
    }
    if (req.body.allowedUserIds) {
      const count = await User.countDocuments({
        _id: { $in: req.body.allowedUserIds },
        organizationId: knowledgeBase.organizationId
      });
      if (count !== req.body.allowedUserIds.length) throw createError(400, "One or more allowed users are invalid");
      knowledgeBase.allowedUserIds = req.body.allowedUserIds;
    }
    await knowledgeBase.save();
    res.json({ success: true, data: knowledgeBase });
  } catch (error) {
    next(error);
  }
};

const deleteKnowledgeBase = async (req, res, next) => {
  try {
    const filter = { _id: req.params.id };
    if (req.role.roleName !== "SUPER_ADMIN") filter.organizationId = req.organizationId;
    const knowledgeBase = await KnowledgeBase.findOne(filter);
    if (!knowledgeBase) throw createError(404, "Knowledge base not found");
    const documents = await Document.find({ knowledgeBaseId: knowledgeBase._id }).select("+storagePath");
    if (documents.some(document => !["Completed", "Failed"].includes(document.processingStatus))) {
      throw createError(409, "Wait until all documents finish processing before deleting this knowledge base");
    }
    await DocumentChunk.deleteMany({ knowledgeBaseId: knowledgeBase._id });
    for (const document of documents) {
      await fs.unlink(document.storagePath).catch(() => {});
    }
    await Document.deleteMany({ knowledgeBaseId: knowledgeBase._id });
    await knowledgeBase.deleteOne();
    res.json({ success: true, message: "Knowledge base deleted" });
  } catch (error) {
    next(error);
  }
};

module.exports = { listKnowledgeBases, createKnowledgeBase, getKnowledgeBase, updateKnowledgeBase, deleteKnowledgeBase };
