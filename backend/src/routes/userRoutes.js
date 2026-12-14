const express = require("express");

const {
  listUsers,
  createUser,
  updateUser,
  deleteUser,
  listRoles,
} = require("../controllers/userController");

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
router.use(requireOrganization);

router.get("/roles", recordRoute, authorize("users:read"), listRoles);

router.get("/", recordRoute, authorize("users:read"), listUsers);

router.post("/", recordRoute, authorize("users:create"), createUser);

router.put("/:id", recordRoute, authorize("users:update"), updateUser);

router.delete("/:id", recordRoute, authorize("users:delete"), deleteUser);

module.exports = router;
