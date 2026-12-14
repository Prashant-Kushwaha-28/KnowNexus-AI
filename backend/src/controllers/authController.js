const bcrypt = require("bcryptjs");
const Role = require("../models/Role");
const User = require("../models/User");
const RoleAssignment = require("../models/RoleAssignment");
const { assignRole } = require("../services/role");
const { createAccessToken, createRefreshToken, hashToken } = require("../utils/tokens");
const { createError, requireText, publicUser } = require("../utils/response");

const register = async (req, res, next) => {
  try {
    const name = requireText(req.body.name, "Name");
    const email = requireText(req.body.email, "Email").toLowerCase();
    const password = req.body.password;
    if (typeof password !== "string" || !password.trim()) throw createError(400, "Password is required");


    if (!/^\S+@\S+\.\S+$/.test(email)) throw createError(400, "Enter a valid email");
    if (password.length < 8) throw createError(400, "Password must contain at least 8 characters");
    if (await User.exists({ email })) throw createError(409, "Email is already registered");


    const user = await User.create({
      name,
      email,
      password: await bcrypt.hash(password, 12),
      organizationId: null
    });

    await assignRole({
      userId: user._id,
      roleName: "EMPLOYEE",
      organizationId: null,
      assignedBy: user._id
    });

    const refreshToken = createRefreshToken();
    user.refreshTokenHash = hashToken(refreshToken);
    user.refreshTokenExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await user.save();

    res.status(201).json({
      success: true,
      accessToken: createAccessToken(user),
      refreshToken,
      user: publicUser(user, "EMPLOYEE"),
      permissions: ["organizations:create", "organizations:read"]
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const email = requireText(req.body.email, "Email").toLowerCase();
    const password = req.body.password;
    if (typeof password !== "string" || !password.trim()) throw createError(400, "Password is required");
    const user = await User.findOne({ email }).select("+password +refreshTokenHash");

    if (!user || user.status !== "Active" || !(await bcrypt.compare(password, user.password))) {
      throw createError(401, "Invalid email or password");
    }

    const assignment = await RoleAssignment.findOne({ userId: user._id, organizationId: user.organizationId || null, status: "Active" }).populate("roleId");
    if (!assignment || !assignment.roleId) throw createError(403, "No active role assigned");

    const refreshToken = createRefreshToken();
    user.refreshTokenHash = hashToken(refreshToken);
    user.refreshTokenExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    user.lastLoginAt = new Date();
    await user.save();

    res.json({
      success: true,
      accessToken: createAccessToken(user),
      refreshToken,
      user: publicUser(user, assignment.roleId.roleName),
      permissions: !user.organizationId && assignment.roleId.roleName === "EMPLOYEE" ? ["organizations:create", "organizations:read"] : require("../config/permissions")[assignment.roleId.roleName] || []
    });
  } catch (error) {
    next(error);
  }
};

const refresh = async (req, res, next) => {
  try {
    const refreshToken = requireText(req.body.refreshToken, "Refresh token");
    const nextRefreshToken = createRefreshToken();
    const user = await User.findOneAndUpdate({
      refreshTokenHash: hashToken(refreshToken),
      refreshTokenExpiresAt: { $gt: new Date() },
      status: "Active"
    }, {
      $set: { refreshTokenHash: hashToken(nextRefreshToken), refreshTokenExpiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) }
    }, { new: true });
    if (!user) throw createError(401, "Invalid or expired refresh token");

    res.json({
      success: true,
      accessToken: createAccessToken(user),
      refreshToken: nextRefreshToken
    });
  } catch (error) {
    next(error);
  }
};

const logout = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select("+refreshTokenHash");
    user.refreshTokenHash = null;
    user.refreshTokenExpiresAt = null;
    await user.save();
    res.json({ success: true, message: "Logged out successfully" });
  } catch (error) {
    next(error);
  }
};

const me = async (req, res, next) => {
  try {
    res.json({
      success: true,
      user: publicUser(req.user, req.role.roleName),
      permissions: req.permissions
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login, refresh, logout, me };
