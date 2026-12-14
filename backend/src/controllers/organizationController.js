const mongoose = require("mongoose");
const Role = require("../models/Role");
const RoleAssignment = require("../models/RoleAssignment");
const Organization = require("../models/Organization");
const Department = require("../models/Department");
const User = require("../models/User");
const KnowledgeBase = require("../models/KnowledgeBase");
const Document = require("../models/Document");
const { createError, requireText } = require("../utils/response");
const { createAuditLog } = require("../services/audit");

const listOrganizations = async (req, res, next) => {
  try {
    const filter = req.role.roleName === "SUPER_ADMIN" ? {} : { _id: req.organizationId };
    const organizations = await Organization.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, data: organizations });
  } catch (error) {
    next(error);
  }
};

const getOrganization = async (req, res, next) => {
  try {
    if (req.role.roleName !== "SUPER_ADMIN" && String(req.params.id) !== String(req.organizationId)) {
      throw createError(404, "Organization not found");
    }
    const organization = await Organization.findById(req.params.id);
    if (!organization) throw createError(404, "Organization not found");
    res.json({ success: true, data: organization });
  } catch (error) {
    next(error);
  }
};

const updateOrganization = async (req, res, next) => {
  try {
    if (req.role.roleName !== "SUPER_ADMIN" && String(req.params.id) !== String(req.organizationId)) {
      throw createError(404, "Organization not found");
    }
    const organization = await Organization.findOneAndUpdate(
      { _id: req.params.id },
      { $set: { organizationName: requireText(req.body.organizationName, "Organization name"), settings: req.body.settings || {} } },
      { new: true, runValidators: true }
    );
    if (!organization) throw createError(404, "Organization not found");
    await createAuditLog(req, "organization.updated", organization._id.toString());
    res.json({ success: true, data: organization });
  } catch (error) {
    next(error);
  }
};

const createOrganization = async (req, res, next) => {
  let session;
  try {
    const organizationName = requireText(req.body.organizationName, "Organization name");
    const isSuperAdmin = req.role.roleName === "SUPER_ADMIN";
    if (!isSuperAdmin && (req.role.roleName !== "EMPLOYEE" || req.organizationId)) {
      throw createError(403, "Only employees without an organization can create their own organization");
    }
    let organization;
    if (isSuperAdmin) {
      organization = await Organization.create({ organizationName, domain: String(req.body.domain || "").toLowerCase() });
    } else {
      session = await mongoose.startSession();
      await session.withTransaction(async () => {
        const role = await Role.findOne({ roleName: "ORGANIZATION_ADMIN" }).session(session);
        if (!role) throw createError(500, "Admin role missing");
        [organization] = await Organization.create([{ organizationName }], { session });
        const result = await User.updateOne({ _id: req.user._id, organizationId: null, status: "Active" },
          { $set: { organizationId: organization._id, departmentId: null } }, { session });
        if (!result.modifiedCount) throw createError(409, "User already belongs to an organization");
        const assignment = await RoleAssignment.updateOne({ _id: req.roleAssignment._id, organizationId: null, status: "Active" },
          { $set: { organizationId: organization._id, roleId: role._id, assignedBy: req.user._id } }, { session });
        if (!assignment.modifiedCount) throw createError(409, "Role assignment changed");
        await require("../models/JoinRequest").updateMany({userId:req.user._id,status:"Pending"},{$set:{status:"Rejected"}},{session});
      });
    }
    await createAuditLog({ ...req, organizationId: organization._id }, "organization.created", organization._id.toString());
    res.status(201).json({ success: true, data: organization });
  } catch (error) {
    next(error);
  } finally {
    if (session) await session.endSession();
  }
};

const createDepartment = async (req, res, next) => {
  try {
    const organizationId = req.role.roleName === "SUPER_ADMIN" ? req.body.organizationId : req.organizationId;
    if (!organizationId || !(await Organization.exists({ _id: organizationId }))) {
      throw createError(400, "Select a valid organization");
    }
    const department = await Department.create({
      organizationId,
      departmentName: requireText(req.body.departmentName, "Department name")
    });
    res.status(201).json({ success: true, data: department });
  } catch (error) {
    next(error);
  }
};

const listDepartments = async (req, res, next) => {
  try {
    const filter = req.role.roleName === "SUPER_ADMIN"
      ? (req.query.organizationId ? { organizationId: req.query.organizationId } : {})
      : { organizationId: req.organizationId };
    const departments = await Department.find(filter).sort({ departmentName: 1 });
    res.json({ success: true, data: departments });
  } catch (error) {
    next(error);
  }
};

const overview = async (req, res, next) => {
  try {
    const orgFilter = req.role.roleName === "SUPER_ADMIN" ? {} : { organizationId: req.organizationId };
    const organizationCount = await Organization.countDocuments(req.role.roleName === "SUPER_ADMIN" ? {} : { _id: req.organizationId });
    const [users, documents, knowledgeBases] = await Promise.all([
      User.countDocuments(orgFilter),
      Document.countDocuments(orgFilter),
      KnowledgeBase.countDocuments(orgFilter)
    ]);
    res.json({ success: true, data: { organizations: organizationCount, users, documents, knowledgeBases } });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listOrganizations, getOrganization, updateOrganization, createOrganization,
  createDepartment, listDepartments, overview
};
