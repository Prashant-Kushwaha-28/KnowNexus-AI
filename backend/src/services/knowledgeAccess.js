const KnowledgeBase = require("../models/KnowledgeBase");
const Document = require("../models/Document");

async function getAuthorizedKnowledgeBaseIds(req, requestedIds = null) {
  if (!req.organizationId && req.role.roleName !== "SUPER_ADMIN") return [];
  if (Array.isArray(requestedIds) && requestedIds.length === 0) return [];

  const filter = req.role.roleName === "SUPER_ADMIN"
    ? {}
    : { organizationId: req.organizationId };
  if (Array.isArray(requestedIds)) filter._id = { $in: requestedIds };

  const rows = await KnowledgeBase.find(filter).select("_id departmentIds allowedUserIds");
  const ids = [];
  for (const row of rows) {
    if (req.role.roleName === "EMPLOYEE") {
      const departmentAllowed = !row.departmentIds.length || row.departmentIds.some(id => String(id) === String(req.user.departmentId));
      const userAllowed = !row.allowedUserIds.length || row.allowedUserIds.some(id => String(id) === String(req.user._id));
      if (!departmentAllowed || !userAllowed) continue;
    }
    ids.push(row._id);
  }
  return ids;
}

async function checkMessageAccess(req, messages) {
  const ids = [];
  for (const message of messages) {
    for (const source of message.sources || []) {
      if (!ids.includes(String(source.documentId))) ids.push(String(source.documentId));
    }
  }
  if (!ids.length) return true;
  const knowledgeBaseIds = await getAuthorizedKnowledgeBaseIds(req);
  const count = await Document.countDocuments({
    _id: { $in: ids }, knowledgeBaseId: { $in: knowledgeBaseIds }
  });
  return count === ids.length;
}
module.exports = { getAuthorizedKnowledgeBaseIds, checkMessageAccess };
