const express = require("express");
const { authenticate } = require("../middleware/auth");
const {
  directory,
  apply,
  list,
  decide,
} = require("../controllers/joinController");
const router = express.Router();
const recordRoute = (req, res, next) => {
  req.metricRoute = req.baseUrl + req.route.path;
  next();
};
router.use(authenticate);
router.get("/directory", recordRoute, directory);
router.get("/", recordRoute, list);
router.post("/", recordRoute, apply);
router.patch("/:id", recordRoute, decide);

module.exports = router;
