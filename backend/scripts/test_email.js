require("dotenv").config({ path: require("path").resolve(__dirname, "../.env") });
const nodemailer = require("nodemailer");

const testEmail = async () => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS || !process.env.EMAIL_FROM || (!process.env.EMAIL_SERVICE && !process.env.EMAIL_HOST)) {
    console.log("MISSING_CONFIGURATION: Set EMAIL_USER, EMAIL_PASS, EMAIL_FROM, and EMAIL_SERVICE or EMAIL_HOST in backend/.env.");
    process.exit(1);
  }

  const transporter = nodemailer.createTransport({
    ...(process.env.EMAIL_SERVICE ? { service: process.env.EMAIL_SERVICE } : {
      host: process.env.EMAIL_HOST,
      port: Number(process.env.EMAIL_PORT || 587),
      secure: process.env.EMAIL_SECURE === "true",
    }),
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
  });

  const mailOptions = {
    from: process.env.EMAIL_FROM,
    to: process.argv[2] || process.env.TEST_EMAIL_TO || process.env.EMAIL_USER,
    subject: "Inventory App - SMTP Test",
    text: "If you see this, your email configuration is working correctly!",
  };

  try {
    console.log(`Attempting SMTP delivery using ${process.env.EMAIL_SERVICE || process.env.EMAIL_HOST}...`);
    await transporter.sendMail(mailOptions);
    console.log("SUCCESS: Email sent successfully!");
  } catch (error) {
    console.error("FAILED: Could not send email.");
    console.error(error.message);
  }
};

testEmail();
