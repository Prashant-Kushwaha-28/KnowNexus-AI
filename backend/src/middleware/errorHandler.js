function errorHandler(error, req, res, next) {
  console.error(error);
  let statusCode = error.statusCode || 500;
  let message = statusCode === 500 ? "Internal server error" : error.message;

  if (error.code === 11000) {
    statusCode = 409;
    message = "A record with this value already exists";
  }

  if (error.name === "ValidationError" || error.name === "CastError" ||
      error.name === "MulterError" || error.type === "entity.parse.failed") {
    statusCode = 400;
    message = error.message;
  }

  res.status(statusCode).json({ success: false, message });
}

module.exports = errorHandler;
