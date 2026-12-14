const { getAuthorizedKnowledgeBaseIds } = require("../services/knowledgeAccess");
const fs = require("node:fs/promises");
const path = require("node:path");
const Document = require("../models/Document");
const DocumentChunk = require("../models/DocumentChunk");
const KnowledgeBase = require("../models/KnowledgeBase");
const { addDocumentJob } = require("../queues/documents");
const { createError } = require("../utils/response");
const { createAuditLog } = require("../services/audit");

async function checkKnowledgeBase(req, knowledgeBaseId) {
  const filter = { _id: knowledgeBaseId };
  if (req.role.roleName !== "SUPER_ADMIN") filter.organizationId = req.organizationId;
  const knowledgeBase = await KnowledgeBase.findOne(filter);
  if (!knowledgeBase) throw createError(404, "Knowledge base not found");
  if (req.role.roleName === "EMPLOYEE") throw createError(403, "Document upload is not allowed");
  return knowledgeBase;
}

const uploadDocuments = async (req, res, next) => {
  try {
    if (!req.files || !req.files.length) throw createError(400, "Select at least one document");
    let knowledgeBase;
    try {
      knowledgeBase = await checkKnowledgeBase(req, req.body.knowledgeBaseId);
    } catch (error) {
      await Promise.all(req.files.map(file => fs.unlink(file.path).catch(() => {})));
      throw error;
    }

    const created = [];

    for (const file of req.files) {
      const document = await Document.create({
        organizationId: knowledgeBase.organizationId,
        knowledgeBaseId: knowledgeBase._id,
        uploadedBy: req.user._id,
        originalName: path.basename(file.originalname),
        storagePath: file.path,
        fileType: path.extname(file.originalname).toLowerCase().slice(1),
        fileSize: file.size,
        category: String(req.body.category || ""),
        processingStatus: "Queued"
      });
      try {
        await addDocumentJob(document._id);
      } catch (error) {
        document.processingStatus = "Failed";
        document.processingError = "Unable to queue document";
        await document.save();
        throw createError(503, "Document queue unavailable; retry using Reprocess");
      }
      const publicDocument = document.toObject();
      delete publicDocument.storagePath;
      created.push(publicDocument);
      await createAuditLog(req, "document.uploaded", document._id.toString());
    }

    res.status(202).json({ success: true, data: created });
  } catch (error) {
    next(error);
  }
};

const listDocuments = async (req, res, next) => {
  try {
    const accessibleKnowledgeBaseIds = await getAuthorizedKnowledgeBaseIds(req);

    const filter = { knowledgeBaseId: { $in: accessibleKnowledgeBaseIds } };
    if (req.query.knowledgeBaseId) {
      if (!accessibleKnowledgeBaseIds.some(id => String(id) === String(req.query.knowledgeBaseId))) {
        throw createError(403, "Knowledge base access denied");
      }
      filter.knowledgeBaseId = req.query.knowledgeBaseId;
    }
    if (req.query.status) filter.processingStatus = req.query.status;

    const documents = await Document.find(filter).select("-storagePath").sort({ createdAt: -1 });
    res.json({ success: true, data: documents });
  } catch (error) {
    next(error);
  }
};

const getDocument = async (req, res, next) => {
  try {
    const filter = { _id: req.params.id };
    if (req.role.roleName !== "SUPER_ADMIN") filter.organizationId = req.organizationId;

    const document = await Document.findOne(filter).select("-storagePath");
    if (!document) throw createError(404, "Document not found");

    const knowledgeBase = await KnowledgeBase.findById(document.knowledgeBaseId);
    if (!knowledgeBase) throw createError(404, "Knowledge base not found");

    if (req.role.roleName === "EMPLOYEE") {
      const departmentAllowed = !knowledgeBase.departmentIds.length ||
        knowledgeBase.departmentIds.some(id => String(id) === String(req.user.departmentId));
      const userAllowed = !knowledgeBase.allowedUserIds.length ||
        knowledgeBase.allowedUserIds.some(id => String(id) === String(req.user._id));

      if (!departmentAllowed || !userAllowed) throw createError(403, "Document access denied");
    }

    const chunks = await DocumentChunk.find({
      documentId: document._id,
      organizationId: document.organizationId
    }).select("content pageNumber chunkIndex");

    res.json({ success: true, data: { document, chunks } });
  } catch (error) {
    next(error);
  }
};

const deleteDocument = async (req, res, next) => {
  try {
    const filter = { _id: req.params.id };
    if (req.role.roleName !== "SUPER_ADMIN") filter.organizationId = req.organizationId;
    const document = await Document.findOne(filter).select("+storagePath");
    if (!document) throw createError(404, "Document not found");
    if (!["Completed", "Failed"].includes(document.processingStatus)) {
      throw createError(409, "Wait until document processing finishes before deleting it");
    }
    await DocumentChunk.deleteMany({ documentId: document._id, organizationId: document.organizationId });
    await fs.unlink(document.storagePath).catch(() => {});
    await document.deleteOne();
    await createAuditLog(req, "document.deleted", document._id.toString());
    res.json({ success: true, message: "Document deleted" });
  } catch (error) {
    next(error);
  }
};

const reprocessDocument = async (req, res, next) => {
  try {
    const filter = { _id: req.params.id };
    if (req.role.roleName !== "SUPER_ADMIN") filter.organizationId = req.organizationId;
    const document = await Document.findOne(filter);
    if (!document) throw createError(404, "Document not found");
    if (!["Completed", "Failed"].includes(document.processingStatus)) {
      throw createError(409, "Document is already being processed");
    }
    const claimed = await Document.findOneAndUpdate({ ...filter, processingStatus: { $in: ["Completed", "Failed"] } }, {
      $set: { processingStatus: "Queued", processingError: "" }, $inc: { version: 1 }
    }, { new: true });
    if (!claimed) throw createError(409, "Document is already being processed");
    try {
        await addDocumentJob(document._id);
      } catch (error) {
        claimed.processingStatus = "Failed";
        claimed.processingError = "Unable to queue document";
        await claimed.save();
        throw createError(503, "Document queue unavailable; retry using Reprocess");
      }
    res.status(202).json({ success: true, message: "Document queued for reprocessing" });
  } catch (error) {
    next(error);
  }
};

module.exports = { uploadDocuments, listDocuments, getDocument, deleteDocument, reprocessDocument };
