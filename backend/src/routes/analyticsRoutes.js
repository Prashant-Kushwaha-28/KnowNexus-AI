const express = require("express");

const {
  overview,
  usage,
  auditLogs
} = require("../controllers/analyticsController");

const {
  authenticate,
  authorize,
  requireOrganization
} = require("../middleware/auth");

const router = express.Router();
const recordRoute = (req, res, next) => {
  req.metricRoute = req.baseUrl + req.route.path;
  next();
};

router.use(authenticate);
router.use(requireOrganization);

router.get("/overview", recordRoute, authorize("analytics:read"), overview);

router.get("/usage", recordRoute, authorize("analytics:read"), usage);

router.get("/token-consumption", recordRoute, authorize("analytics:read"), usage);

router.get("/audit", recordRoute, authorize("audit:read"), auditLogs);

module.exports = router;