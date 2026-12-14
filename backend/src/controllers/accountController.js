const User = require("../models/User");
const bcrypt = require("bcryptjs");
const { createRefreshToken, hashToken } = require("../utils/tokens");
const { createError, publicUser } = require("../utils/response");
const { notify } = require("../services/mail");
async function profile(req, res, next) {
  try {
    const name = String(req.body.name || "").trim();
    if (!name || name.length > 120)
      throw createError(400, "Enter a valid name");
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { name, phone: String(req.body.phone || "").slice(0, 30) },
      { new: true, runValidators: true },
    );
    res.json({
      success: true,
      user: publicUser(user, req.role.roleName),
      permissions: req.permissions,
    });
  } catch (error) {
    next(error);
  }
}
const forgot = async (req, res, next) => {
  try {
    const email = String(req.body.email || "")
      .trim()
      .toLowerCase();

    const user = await User.findOne({
      email,
      status: "Active",
    });

    if (user) {
      const token = createRefreshToken();

      await User.updateOne(
        { _id: user._id },
        {
          $set: {
            resetTokenHash: hashToken(token),
            resetTokenExpiresAt: new Date(Date.now() + 15 * 60 * 1000),
          },
        },
      );

      const frontendURL = (
        process.env.PUBLIC_FRONTEND_URL || "http://localhost:5173"
      ).replace(/\/+$/, "");

      const resetLink = `${frontendURL}/reset-password?token=${encodeURIComponent(token)}`;

      const emailSent = await notify(
        user.email,
        "Reset Your Enterprise RAG Password",
        `Hello ${user.name},

We received a request to reset your password.

Open the following link to create a new password:

${resetLink}

This link will expire in 15 minutes.

If you did not request a password reset, ignore this email.

Regards,
Enterprise RAG Platform Team`,
      );

      if (!emailSent) {
        await User.updateOne(
          {
            _id: user._id,
            resetTokenHash: hashToken(token),
          },
          {
            $unset: {
              resetTokenHash: 1,
              resetTokenExpiresAt: 1,
            },
          },
        );
      }
    }

    res.json({
      success: true,
      message: "If the account exists, a password reset link will be sent.",
    });
  } catch (error) {
    next(error);
  }
};

async function reset(req, res, next) {
  try {
    const { token, password } = req.body;
    if (
      typeof token !== "string" ||
      typeof password !== "string" ||
      password.length < 8 ||
      Buffer.byteLength(password) > 72
    )
      throw createError(400, "Valid token and password (8–72 bytes) required");
    const user = await User.findOneAndUpdate(
      {
        resetTokenHash: hashToken(token),
        resetTokenExpiresAt: { $gt: new Date() },
        status: "Active",
      },
      {
        $set: {
          password: await bcrypt.hash(password, 12),
          refreshTokenHash: null,
          refreshTokenExpiresAt: null,
          passwordChangedAt: new Date(),
        },
        $unset: { resetTokenHash: 1, resetTokenExpiresAt: 1 },
      },
    );
    if (!user) throw createError(400, "Reset link invalid or expired");
    res.json({ success: true, message: "Password updated. Sign in again." });
  } catch (error) {
    next(error);
  }
}
async function change(req, res, next) {
  try {
    const user = await User.findById(req.user._id).select("+password");
    const { currentPassword, password } = req.body;
    if (
      typeof currentPassword !== "string" ||
      !(await bcrypt.compare(currentPassword, user.password))
    )
      throw createError(400, "Current password is incorrect");
    if (
      typeof password !== "string" ||
      password.length < 8 ||
      Buffer.byteLength(password) > 72
    )
      throw createError(400, "Password must be 8–72 bytes");
    await User.updateOne(
      { _id: user._id },
      {
        $set: {
          password: await bcrypt.hash(password, 12),
          refreshTokenHash: null,
          refreshTokenExpiresAt: null,
          passwordChangedAt: new Date(),
        },
        $unset: { resetTokenHash: 1, resetTokenExpiresAt: 1 },
      },
    );
    res.json({ success: true, message: "Password changed. Sign in again." });
  } catch (error) {
    next(error);
  }
}
module.exports = { profile, forgot, reset, change };
