const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../../.env") });
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const connectDB = require("../src/config/database");
const User = require("../src/models/User");
const Role = require("../src/models/Role");
const RoleAssignment = require("../src/models/RoleAssignment");
const { createDefaultRoles } = require("../src/services/role");

async function seedSuperAdmin() {
  const name = process.env.SUPER_ADMIN_NAME?.trim();
  const email = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SUPER_ADMIN_PASSWORD;
  if (!name || !email || !password || password.length < 12) {
    throw new Error("Set admin name, email and password (minimum 12 characters)");
  }
  await connectDB();
  await createDefaultRoles();
  const role = await Role.findOne({ roleName: "SUPER_ADMIN" });
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const existing = await User.findOne({ email }).session(session);
      if (existing) {
        const assignment = await RoleAssignment.findOne({ userId: existing._id, organizationId: null, roleId: role._id, status: "Active" }).session(session);
        if (!assignment || existing.organizationId || existing.status !== "Active") throw new Error("Email already belongs to another or inactive account");
        return;
      }
      const [user] = await User.create([{ name, email, password: await bcrypt.hash(password, 12), organizationId: null }], { session });
      await RoleAssignment.create([{ userId: user._id, roleId: role._id, organizationId: null, assignedBy: user._id }], { session });
    });
    console.log("Super Admin is ready");
  } finally { await session.endSession(); }
}
seedSuperAdmin().catch(error => { console.error(error.message); process.exitCode = 1; }).finally(() => mongoose.disconnect());
