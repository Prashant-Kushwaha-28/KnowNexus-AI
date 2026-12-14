const crypto = require("node:crypto");
const jwt = require("jsonwebtoken");

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function createAccessToken(user) {
  return jwt.sign(
    { sub: user._id.toString() },
    process.env.JWT_SECRET,
    { expiresIn: process.env.ACCESS_TOKEN_EXPIRES || "15m" }
  );
}

function createRefreshToken() {
  return crypto.randomBytes(48).toString("hex");
}

module.exports = { hashToken, createAccessToken, createRefreshToken };
