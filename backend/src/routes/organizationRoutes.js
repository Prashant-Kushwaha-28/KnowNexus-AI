const express = require("express");

const {
  listDepartments,
  createDepartment,
  overview,
  listOrganizations,
  createOrganization,
  getOrganization,
  updateOrganization,
} = require("../controllers/organizationController");

const {
  authenticate,
  authorize,
  requireOrganization,
} = require("../middleware/auth");

const router = express.Router();
const recordRoute = (req, res, next) => {
  req.metricRoute = req.baseUrl + req.route.path;
  next();
};

router.use(authenticate);

router.post("/", recordRoute, authorize("organizations:create"), createOrganization);

router.get("/", recordRoute, authorize("organizations:read"), listOrganizations);

router.use(requireOrganization);

router.get(
  "/departments/list", recordRoute,
  authorize("organizations:read"),
  listDepartments,
);

router.post("/departments", recordRoute, authorize("settings:update"), createDepartment);

router.get("/analytics/overview", recordRoute, authorize("analytics:read"), overview);

router.get("/:id", recordRoute, authorize("organizations:read"), getOrganization);

router.put("/:id", recordRoute, authorize("organizations:update"), updateOrganization);

module.exports = router;
