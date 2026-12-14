const JoinRequest = require("../models/JoinRequest");
const Organization = require("../models/Organization");
const User = require("../models/User");
const Role = require("../models/Role");
const RoleAssignment = require("../models/RoleAssignment");
const Department = require("../models/Department");

const { createError } = require("../utils/response");
const { notify } = require("../services/mail");


// ==========================================
// CHECK EMPLOYEE ACCESS
// ==========================================

const employee = (req) => {
  if (
    req.role.roleName !== "EMPLOYEE" ||
    req.organizationId
  ) {
    throw createError(
      403,
      "Only unassigned employees can apply"
    );
  }
};


// ==========================================
// CHECK ADMIN ACCESS
// ==========================================

const admin = (req) => {
  if (
    req.role.roleName !== "ORGANIZATION_ADMIN" ||
    !req.organizationId
  ) {
    throw createError(
      403,
      "Organization admin required"
    );
  }
};


// ==========================================
// GET ALL AVAILABLE ORGANIZATIONS
// ==========================================

const directory = async (req, res, next) => {
  try {
    employee(req);

    const organizations = await Organization.find({
      status: "Active",
    })
      .select("organizationName")
      .sort({ organizationName: 1 });

    res.json({
      success: true,
      data: organizations,
    });

  } catch (error) {
    next(error);
  }
};


// ==========================================
// APPLY FOR ORGANIZATION
// ==========================================

const apply = async (req, res, next) => {
  try {
    employee(req);

    const { organizationId } = req.body;

    if (!organizationId) {
      throw createError(
        400,
        "Organization is required"
      );
    }


    // CHECK ORGANIZATION

    const organization = await Organization.findOne({
      _id: organizationId,
      status: "Active",
    });

    if (!organization) {
      throw createError(
        404,
        "Organization unavailable"
      );
    }


    // CHECK EXISTING PENDING REQUEST

    const existingRequest = await JoinRequest.findOne({
      userId: req.user._id,
      organizationId,
      status: "Pending",
    });

    if (existingRequest) {
      throw createError(
        409,
        "You already have a pending request for this organization"
      );
    }


    // CREATE JOIN REQUEST

    const data = await JoinRequest.create({
      userId: req.user._id,
      organizationId,
    });


    // FIND ORGANIZATION ADMIN ROLE

    const adminRole = await Role.findOne({
      roleName: "ORGANIZATION_ADMIN",
    });


    let emailSent = false;
    let emailsAccepted = 0;
    let emailsAttempted = 0;


    if (adminRole) {

      // GET ADMIN ROLE ASSIGNMENTS

      const assignments = await RoleAssignment.find({
        roleId: adminRole._id,
        organizationId,
        status: "Active",
      });


      // GET ACTIVE ADMIN USERS

      const admins = await User.find({
        _id: {
          $in: assignments.map(
            (assignment) => assignment.userId
          ),
        },
        organizationId,
        status: "Active",
      }).select("name email");


      const frontendURL =
        process.env.PUBLIC_FRONTEND_URL ||
        "http://localhost:5173";


      // SEND EMAIL TO ORGANIZATION ADMINS

      emailsAttempted = admins.length;

      for (const organizationAdmin of admins) {
        const sent = await notify(
          organizationAdmin.email,

          "New Organization Join Request",

          `Hello ${organizationAdmin.name},

A new employee has requested to join your organization.

Employee Details:

Name: ${req.user.name}
Email: ${req.user.email}
Organization: ${organization.organizationName || organization.name || "Your organization"}

Request Status: Pending

Please sign in to your admin dashboard to approve or reject this request.

${frontendURL}

Regards,
Enterprise RAG Platform Team`
        );

        if (sent) {
          emailsAccepted++;
        }
      }

      emailSent = emailsAccepted > 0;
    }


    // RESPONSE

    res.status(201).json({
      success: true,
      message: "Join request submitted successfully",
      data,
      emailSent,
      emailsAttempted,
      emailsAccepted,
    });

  } catch (error) {
    next(error);
  }
};


// ==========================================
// GET JOIN REQUESTS
// ==========================================

const list = async (req, res, next) => {
  try {
    let filter;

    if (req.role.roleName === "ORGANIZATION_ADMIN") {
      admin(req);

      filter = {
        organizationId: req.organizationId,
      };

    } else {
      employee(req);

      filter = {
        userId: req.user._id,
      };
    }


    const requests = await JoinRequest.find(filter)
      .populate("userId", "name email")
      .populate("organizationId", "organizationName")
      .sort({ createdAt: -1 });


    res.json({
      success: true,
      data: requests,
    });

  } catch (error) {
    next(error);
  }
};


// ==========================================
// APPROVE OR REJECT JOIN REQUEST
// ==========================================

const decide = async (req, res, next) => {
  let session;

  try {
    admin(req);

    const { status, departmentId } = req.body;


    // VALIDATE STATUS

    if (!["Approved", "Rejected"].includes(status)) {
      throw createError(
        400,
        "Invalid decision"
      );
    }


    // START MONGODB SESSION

    session = await User.startSession();

    let user;
    let organization;


    // START TRANSACTION

    await session.withTransaction(async () => {

      // CHECK ORGANIZATION

      organization = await Organization.findOne({
        _id: req.organizationId,
        status: "Active",
      }).session(session);

      if (!organization) {
        throw createError(
          404,
          "Organization unavailable"
        );
      }


      // FIND PENDING REQUEST

      const request = await JoinRequest.findOne({
        _id: req.params.id,
        organizationId: req.organizationId,
        status: "Pending",
      }).session(session);

      if (!request) {
        throw createError(
          404,
          "Pending request not found"
        );
      }


      // FIND EMPLOYEE

      user = await User.findOne({
        _id: request.userId,
        organizationId: null,
        status: "Active",
      }).session(session);

      if (!user) {
        throw createError(
          409,
          "Employee already joined or inactive"
        );
      }


      // APPROVE REQUEST

      if (status === "Approved") {

        // VALIDATE DEPARTMENT

        if (departmentId) {
          const department = await Department.exists({
            _id: departmentId,
            organizationId: req.organizationId,
          }).session(session);

          if (!department) {
            throw createError(
              400,
              "Invalid department"
            );
          }
        }


        // FIND EMPLOYEE ROLE

        const employeeRole = await Role.findOne({
          roleName: "EMPLOYEE",
        }).session(session);

        if (!employeeRole) {
          throw createError(
            409,
            "Employee role unavailable"
          );
        }


        // UPDATE ROLE ASSIGNMENT

        const assignment = await RoleAssignment.updateOne(
          {
            userId: user._id,
            roleId: employeeRole._id,
            organizationId: null,
            status: "Active",
          },
          {
            $set: {
              organizationId: req.organizationId,
              assignedBy: req.user._id,
            },
          },
          { session }
        );

        if (!assignment.modifiedCount) {
          throw createError(
            409,
            "Role assignment unavailable"
          );
        }


        // UPDATE EMPLOYEE ORGANIZATION

        user.organizationId = req.organizationId;

        user.departmentId = departmentId || null;

        await user.save({ session });


        // REJECT OTHER PENDING JOIN REQUESTS

        await JoinRequest.updateMany(
          {
            _id: { $ne: request._id },
            userId: user._id,
            status: "Pending",
          },
          {
            $set: {
              status: "Rejected",
            },
          },
          { session }
        );
      }


      // UPDATE CURRENT REQUEST STATUS

      request.status = status;

      await request.save({ session });
    });


    // END SESSION BEFORE SENDING EMAIL

    await session.endSession();

    session = null;


    // SEND APPROVAL OR REJECTION EMAIL

    const frontendURL =
      process.env.PUBLIC_FRONTEND_URL ||
      "http://localhost:5173";

    const organizationName =
      organization.organizationName ||
      organization.name ||
      "Your organization";


    let subject;
    let message;


    if (status === "Approved") {
      subject = "Organization Join Request Approved";

      message = `Hello ${user.name},

Congratulations!

Your request to join ${organizationName} has been approved.

You can now access your organization workspace and authorized knowledge bases.

Please sign in again to access your updated workspace.

Login: ${frontendURL}

Regards,
Enterprise RAG Platform Team`;

    } else {
      subject = "Organization Join Request Rejected";

      message = `Hello ${user.name},

Your request to join ${organizationName} has been rejected.

Please contact the organization administrator for more information.

You can also apply to another available organization.

Login: ${frontendURL}

Regards,
Enterprise RAG Platform Team`;
    }


    const emailSent = await notify(
      user.email,
      subject,
      message
    );


    // RESPONSE

    res.json({
      success: true,

      message: emailSent
        ? `Join request ${status.toLowerCase()} and email accepted successfully`
        : `Join request ${status.toLowerCase()} but email sending failed`,

      emailSent,
    });

  } catch (error) {
    next(error);

  } finally {
    if (session) {
      await session.endSession();
    }
  }
};


module.exports = {
  directory,
  apply,
  list,
  decide,
};