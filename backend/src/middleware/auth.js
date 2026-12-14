const Role = require("../models/Role");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const RoleAssignment = require("../models/RoleAssignment");
const Organization = require("../models/Organization");
const { createError } = require("../utils/response");

const authenticate = async (req, res, next) => {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";

    if (!token) throw createError(401, "Authentication required");

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
      throw createError(401, "Invalid or expired access token");
    }

    const user = await User.findById(decoded.sub);
    if (!user || user.status !== "Active") {
      throw createError(401, "User account is inactive or unavailable");
    }

    if (user.passwordChangedAt && decoded.iat < Math.floor(user.passwordChangedAt.getTime()/1000)) throw createError(401,"Password changed; sign in again");
    const assignment = await RoleAssignment.findOne({
      userId: user._id,
      organizationId: user.organizationId || null,
      status: "Active"
    }).populate("roleId");

    if (!assignment || !assignment.roleId) {
      throw createError(403, "No active role assigned");
    }

    req.user = user;
    req.roleAssignment = assignment;
    req.role = assignment.roleId;
    req.organizationId = assignment.organizationId;
    req.permissions = require("../config/permissions")[assignment.roleId.roleName] || [];

    if (assignment.roleId.roleName !== "SUPER_ADMIN" && !(assignment.roleId.roleName === "EMPLOYEE" && !user.organizationId)) {
      if (!user.organizationId || String(user.organizationId) !== String(assignment.organizationId)) {
        throw createError(403, "Organization access denied");
      }
    }

    if (user.organizationId && !(await Organization.exists({ _id: user.organizationId, status: "Active" }))) {
      throw createError(403, "Organization is inactive or unavailable");
    }
    if (!user.organizationId && assignment.roleId.roleName === "EMPLOYEE") {
      req.permissions = ["organizations:create", "organizations:read"];
    }
    next();
  } catch (error) {
    next(error);
  }
};

function authorize(permission) {
  return function (req, res, next) {
    if (!req.permissions || !req.permissions.includes(permission)) {
      return next(createError(403, "You do not have permission to perform this action"));
    }
    next();
  };
}

function requireOrganization(req, res, next) {
  if (req.role.roleName === "SUPER_ADMIN") return next();
  if (!req.organizationId) return next(createError(403, "Organization context missing"));
  next();
}

module.exports = { authenticate, authorize, requireOrganization };
