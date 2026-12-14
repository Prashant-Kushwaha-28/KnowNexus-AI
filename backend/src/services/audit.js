const AuditLog = require("../models/AuditLog");

async function createAuditLog(req, action, resource, details = {}) {
  return AuditLog.create({
    organizationId: req.organizationId || null,
    userId: req.user ? req.user._id : null,
    action,
    resource,
    details
  });
}

module.exports = { createAuditLog };
