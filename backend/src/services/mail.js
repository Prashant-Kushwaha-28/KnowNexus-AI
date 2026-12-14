const nodemailer = require("nodemailer");

const sendMail = async (to, subject, text) => {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    throw new Error("SMTP is not configured");
  }

  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",

    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },

    connectionTimeout: 10000,
    socketTimeout: 15000,
  });

  const info = await transport.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to,
    subject,
    text,
  });

  if (!info.accepted.length || info.rejected.length) {
    throw new Error("SMTP rejected one or more recipients");
  }

  console.log("====================================");
  console.log("Email Accepted Successfully");
  console.log("Subject:", subject);
  console.log("Message ID:", info.messageId);
  console.log("Accepted Count:", info.accepted.length);
  console.log("SMTP Response:", info.response);
  console.log("====================================");

  return info;
};

const notify = async (to, subject, text) => {
  try {
    await sendMail(to, subject, text);
    return true;

  } catch (error) {
    console.log("====================================");
    console.log("Email Sending Failed");
    console.log("Subject:", subject);
    console.log("Error Code:", error.code);
    console.log("Error Message:", error.message);
    console.log("====================================");

    return false;
  }
};

module.exports = { sendMail, notify };