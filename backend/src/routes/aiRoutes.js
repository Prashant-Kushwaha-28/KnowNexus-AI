const express = require("express");

const {
  chat,
  search,
  feedback,
  sources
} = require("../controllers/aiController");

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

router.post("/chat", recordRoute, authorize("ai:chat"), chat);

router.post("/search", recordRoute, authorize("ai:search"), search);

router.post("/feedback", recordRoute, authorize("ai:chat"), feedback);

router.get("/sources/:messageId", recordRoute, authorize("ai:chat"), sources);

module.exports = router;