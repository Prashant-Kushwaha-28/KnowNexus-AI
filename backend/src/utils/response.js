function createError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function requireText(value, fieldName = "Value") {
  if (typeof value !== "string" || !value.trim()) {
    throw createError(400, `${fieldName} is required`);
  }
  return value.trim();
}

function publicUser(user, roleName) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone || "",
    organizationId: user.organizationId,
    departmentId: user.departmentId,
    role: roleName || null,
    status: user.status
  };
}

module.exports = { createError, requireText, publicUser };
