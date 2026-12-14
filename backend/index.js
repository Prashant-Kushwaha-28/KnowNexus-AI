require("dotenv").config({
  path: require("path").join(__dirname, "../.env"),
});

if (!process.env.JWT_SECRET) {
  throw new Error("Configure a random JWT_SECRET");
}
const app = require("./src/app");
const connectDB = require("./src/config/database");
const { createDefaultRoles } = require("./src/services/role");

const PORT = process.env.PORT;

async function startServer() {
  try {
    await connectDB();

    await createDefaultRoles();

    app.listen(PORT, () => {
      console.log(`Backend server is running on port ${PORT}`);
    });
  } catch (error) {
    console.log("Server startup failed:", error.message);
    process.exit(1);
  }
}

startServer();
