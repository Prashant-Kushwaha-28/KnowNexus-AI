require("dotenv").config({ path: "../.env" });

const { notify } = require("./src/services/mail");

const testMail = async () => {
  const result = await notify(
    process.env.SMTP_USER,
    "RAG Platform Mail Service Test",
    "Our project mail service is working successfully."
  );

  console.log("Mail Status:", result);
};

testMail();