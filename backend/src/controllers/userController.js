const bcrypt = require("bcryptjs");

const User = require("../models/User");
const Role = require("../models/Role");
const RoleAssignment = require("../models/RoleAssignment");
const Department = require("../models/Department");
const Organization = require("../models/Organization");

const { assignRole } = require("../services/role");
const { notify } = require("../services/mail");
const { createAuditLog } = require("../services/audit");

const {
  createError,
  requireText,
  publicUser,
} = require("../utils/response");


// ==========================================
// GET ALL USERS
// ==========================================

const listUsers = async (req, res, next) => {
  try {
    const filter =
      req.role.roleName === "SUPER_ADMIN"
        ? {}
        : { organizationId: req.organizationId };

    const users = await User.find(filter).sort({
      createdAt: -1,
    });

    const assignments = await RoleAssignment.find({
      userId: { $in: users.map((user) => user._id) },
      status: "Active",
    }).populate("roleId");

    const roleByUser = new Map(
      assignments.map((item) => [
        `${item.userId}:${item.organizationId}`,
        item.roleId?.roleName,
      ])
    );

    res.json({
      success: true,
      data: users.map((user) =>
        publicUser(
          user,
          roleByUser.get(
            `${user._id}:${user.organizationId}`
          )
        )
      ),
    });

  } catch (error) {
    next(error);
  }
};


// ==========================================
// CREATE USER
// ==========================================

const createUser = async (req, res, next) => {
  try {
    const name = requireText(req.body.name, "Name");

    const email = requireText(
      req.body.email,
      "Email"
    ).toLowerCase();

    const password = req.body.password;

    const roleName = requireText(
      req.body.roleName,
      "Role"
    ).toUpperCase();


    // PASSWORD VALIDATION

    if (
      typeof password !== "string" ||
      password.length < 8 ||
      !password.trim() ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      throw createError(
        400,
        "Password must contain at least 8 characters and maximum 72 bytes"
      );
    }


    // ROLE VALIDATION

    if (
      ![
        "SUPER_ADMIN",
        "ORGANIZATION_ADMIN",
        "KNOWLEDGE_MANAGER",
        "EMPLOYEE",
      ].includes(roleName)
    ) {
      throw createError(400, "Invalid role");
    }

    if (
      roleName === "SUPER_ADMIN" ||
      (
        req.role.roleName !== "SUPER_ADMIN" &&
        roleName === "ORGANIZATION_ADMIN"
      )
    ) {
      throw createError(
        403,
        "Role assignment is not allowed"
      );
    }

    if (roleName === "KNOWLEDGE_MANAGER") {
      throw createError(
        400,
        "Promote an existing employee to knowledge manager"
      );
    }


    // EMAIL VALIDATION

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      throw createError(400, "Enter a valid email");
    }

    if (await User.exists({ email })) {
      throw createError(409, "Email is already registered");
    }


    // ORGANIZATION VALIDATION

    const organizationId =
      req.role.roleName === "SUPER_ADMIN"
        ? req.body.organizationId
        : req.organizationId;

    if (!organizationId) {
      throw createError(
        400,
        "Organization is required for this role"
      );
    }

    const organization = await Organization.findOne({
      _id: organizationId,
      status: "Active",
    });

    if (!organization) {
      throw createError(400, "Organization not found");
    }

    if (!(await Role.exists({ roleName }))) {
      throw createError(400, "Invalid role");
    }


    // DEPARTMENT VALIDATION

    let departmentId = null;

    if (req.body.departmentId) {
      const department = await Department.findOne({
        _id: req.body.departmentId,
        organizationId,
      });

      if (!department) {
        throw createError(
          400,
          "Department does not belong to this organization"
        );
      }

      departmentId = department._id;
    }


    // CREATE USER

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      organizationId,
      departmentId,
    });


    // ASSIGN ROLE

    await assignRole({
      userId: user._id,
      roleName,
      organizationId,
      assignedBy: req.user._id,
    });


    // AUDIT LOG

    await createAuditLog(
      req,
      "user.created",
      user._id.toString(),
      { roleName }
    );


    // SEND ACCOUNT CREATION EMAIL

    const frontendURL =
      process.env.PUBLIC_FRONTEND_URL ||
      "http://localhost:5173";

    const emailSent = await notify(
      user.email,

      "Welcome to Enterprise RAG Platform",

      `Hello ${user.name},

Your Enterprise RAG Platform account has been created successfully.

Account Details:

Name: ${user.name}
Email: ${user.email}
Organization: ${organization.organizationName || organization.name || "Your organization"}
Role: ${roleName.replace(/_/g, " ")}

You can access your account using the following link:

${frontendURL}

Please use the credentials provided by your administrator.

You can also use the Forgot Password option to set your password.

Regards,
Enterprise RAG Platform Team`
    );


    // RESPONSE

    res.status(201).json({
      success: true,

      message: emailSent
        ? "User created and email accepted successfully"
        : "User created but email sending failed",

      data: publicUser(user, roleName),
      emailSent,
    });

  } catch (error) {
    next(error);
  }
};


// ==========================================
// UPDATE USER
// ==========================================

const updateUser = async (req, res, next) => {
  try {
    const filter = {
      _id: req.params.id,
    };

    if (req.role.roleName !== "SUPER_ADMIN") {
      filter.organizationId = req.organizationId;
    }

    const user = await User.findOne(filter);

    if (!user) {
      throw createError(404, "User not found");
    }


    // CHECK CURRENT ROLE

    const current = await RoleAssignment.findOne({
      userId: user._id,
      organizationId: user.organizationId,
      status: "Active",
    }).populate("roleId");

    if (
      current?.roleId?.roleName === "SUPER_ADMIN" ||
      (
        req.role.roleName !== "SUPER_ADMIN" &&
        current?.roleId?.roleName === "ORGANIZATION_ADMIN"
      )
    ) {
      throw createError(403, "Protected account");
    }


    // VALIDATE NEW ROLE

    let nextRoleName = null;

    if (req.body.roleName) {
      nextRoleName = String(
        req.body.roleName
      ).toUpperCase();

      if (
        nextRoleName === "SUPER_ADMIN" ||
        (
          req.role.roleName !== "SUPER_ADMIN" &&
          nextRoleName === "ORGANIZATION_ADMIN"
        )
      ) {
        throw createError(
          403,
          "Role assignment is not allowed"
        );
      }

      if (!(await Role.exists({ roleName: nextRoleName }))) {
        throw createError(400, "Invalid role");
      }

      if (!user.organizationId) {
        throw createError(
          400,
          "A tenant organization is required for this role"
        );
      }
    }


    // UPDATE NAME

    if (req.body.name !== undefined) {
      user.name = requireText(req.body.name, "Name");
    }


    // UPDATE DEPARTMENT

    if (req.body.departmentId !== undefined) {
      if (
        req.body.departmentId === null ||
        req.body.departmentId === ""
      ) {
        user.departmentId = null;

      } else {
        const department = await Department.findOne({
          _id: req.body.departmentId,
          organizationId: user.organizationId,
        });

        if (!department) {
          throw createError(
            400,
            "Department does not belong to this organization"
          );
        }

        user.departmentId = department._id;
      }
    }


    // UPDATE STATUS

    if (req.body.status !== undefined) {
      if (!["Active", "Inactive"].includes(req.body.status)) {
        throw createError(400, "Invalid status");
      }

      user.status = req.body.status;
    }


    // UPDATE PASSWORD

    if (
      req.body.password !== undefined &&
      req.body.password !== ""
    ) {
      const password = req.body.password;

      if (
        typeof password !== "string" ||
        password.length < 8 ||
        !password.trim() ||
        Buffer.byteLength(password, "utf8") > 72
      ) {
        throw createError(
          400,
          "Password must contain at least 8 characters and maximum 72 bytes"
        );
      }

      user.password = await bcrypt.hash(password, 12);

      user.refreshTokenHash = null;
      user.refreshTokenExpiresAt = null;

      user.resetTokenHash = undefined;
      user.resetTokenExpiresAt = undefined;

      user.passwordChangedAt = new Date();
    }


    await user.save();


    // UPDATE ROLE ASSIGNMENT

    if (nextRoleName) {
      await assignRole({
        userId: user._id,
        roleName: nextRoleName,
        organizationId: user.organizationId,
        assignedBy: req.user._id,
      });
    }


    const assignment = await RoleAssignment.findOne({
      userId: user._id,
      organizationId: user.organizationId,
      status: "Active",
    }).populate("roleId");


    await createAuditLog(
      req,
      "user.updated",
      user._id.toString()
    );


    res.json({
      success: true,
      message: "User updated successfully",

      data: publicUser(
        user,
        assignment?.roleId?.roleName
      ),
    });

  } catch (error) {
    next(error);
  }
};


// ==========================================
// DELETE USER
// ==========================================

const deleteUser = async (req, res, next) => {
  try {
    if (String(req.params.id) === String(req.user._id)) {
      throw createError(
        400,
        "You cannot delete your own account"
      );
    }

    const filter = {
      _id: req.params.id,
    };

    if (req.role.roleName !== "SUPER_ADMIN") {
      filter.organizationId = req.organizationId;
    }

    const user = await User.findOne(filter);

    if (!user) {
      throw createError(404, "User not found");
    }


    // PROTECTED ACCOUNT VALIDATION

    const current = await RoleAssignment.findOne({
      userId: user._id,
      organizationId: user.organizationId,
      status: "Active",
    }).populate("roleId");

    if (
      current?.roleId?.roleName === "SUPER_ADMIN" ||
      (
        req.role.roleName !== "SUPER_ADMIN" &&
        current?.roleId?.roleName === "ORGANIZATION_ADMIN"
      )
    ) {
      throw createError(403, "Protected account");
    }


    // DELETE USER

    await user.deleteOne();


    // DELETE ROLE ASSIGNMENTS

    await RoleAssignment.deleteMany({
      userId: user._id,
    });


    // AUDIT LOG

    await createAuditLog(
      req,
      "user.deleted",
      user._id.toString()
    );


    res.json({
      success: true,
      message: "User deleted successfully",
    });

  } catch (error) {
    next(error);
  }
};


// ==========================================
// GET AVAILABLE ROLES
// ==========================================

const listRoles = async (req, res, next) => {
  try {
    const allowed =
      req.role.roleName === "SUPER_ADMIN"
        ? [
            "ORGANIZATION_ADMIN",
            "KNOWLEDGE_MANAGER",
            "EMPLOYEE",
          ]
        : [
            "KNOWLEDGE_MANAGER",
            "EMPLOYEE",
          ];

    const roles = await Role.find({
      roleName: { $in: allowed },
    }).select("roleName description permissions");

    res.json({
      success: true,
      data: roles,
    });

  } catch (error) {
    next(error);
  }
};


module.exports = {
  listUsers,
  createUser,
  updateUser,
  deleteUser,
  listRoles,
};