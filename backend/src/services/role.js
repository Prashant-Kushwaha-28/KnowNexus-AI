const Role = require("../models/Role");
const RoleAssignment = require("../models/RoleAssignment");
const permissionMap = require("../config/permissions");

async function createDefaultRoles() {
  const roleDetails = [
    ["SUPER_ADMIN", "Manage every organization", permissionMap.SUPER_ADMIN],
    ["ORGANIZATION_ADMIN", "Manage one organization", permissionMap.ORGANIZATION_ADMIN],
    ["KNOWLEDGE_MANAGER", "Manage knowledge bases and documents", permissionMap.KNOWLEDGE_MANAGER],
    ["EMPLOYEE", "Search knowledge and use AI chat", permissionMap.EMPLOYEE]
  ];

  for (const [roleName, description, permissions] of roleDetails) {
    await Role.updateOne(
      { roleName },
      { $set: { description, permissions, isSystemRole: true } },
      { upsert: true }
    );
  }
}

async function assignRole({ userId, roleName, organizationId, assignedBy = null }) {
  const role = await Role.findOne({ roleName });
  if (!role) throw new Error(`Role ${roleName} was not found`);

  return RoleAssignment.findOneAndUpdate(
    { userId, organizationId: organizationId || null },
    { $set: { roleId: role._id, organizationId: organizationId || null, assignedBy, status: "Active" } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
}

module.exports = { createDefaultRoles, assignRole };
