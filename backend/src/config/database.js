const mongoose = require("mongoose");
const dns = require("node:dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);
if (process.env.MONGO_DNS_SERVERS)
  dns.setServers(process.env.MONGO_DNS_SERVERS.split(","));

const connectDB = async () => {
  await mongoose.connect(process.env.MONGODB_URI);

  console.log("MongoDB connected successfully");
};

module.exports = connectDB;
