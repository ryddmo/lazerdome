require("dotenv").config();
const express = require("express");
const path = require("path");
const fs = require("fs");
const nodemailer = require("nodemailer");
const QRCode = require("qrcode");
const { v4: uuidv4 } = require("uuid");
const { createJiraIssueFromRegistration } = require("./jiraIntegration");

const app = express();
const PORT = 3000;
const DATA_FILE = path.join(__dirname, "data", "participants.json");

// Swish-konfiguration
const SWISH_CONFIG = {
  businessNumber: process.env.SWISH_BUSINESS_NUMBER || "1234567890", // Din Swish-affärsnummer
  amount: 300,
  phoneNumber: process.env.SWISH_PHONE_NUMBER || "1234567890", // Swish-telefonnummer
};

// Middleware
app.use(express.static("public"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Kontrollera att data-mappen finns
if (!fs.existsSync("data")) {
  fs.mkdirSync("data");
}
if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, JSON.stringify([]));
}

// Email-konfiguration (använd dina egna email-settings)
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER || "din-email@gmail.com",
    pass: process.env.EMAIL_PASS || "din-app-password",
  },
});

// Hjälpfunktioner
function readParticipants() {
  const data = fs.readFileSync(DATA_FILE, "utf-8");
  return JSON.parse(data);
}

function writeParticipants(participants) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(participants, null, 2));
}

function sendConfirmationEmail(name, email) {
  const mailOptions = {
    from: process.env.EMAIL_USER || "din-email@gmail.com",
    to: email,
    subject: "✅ Bekräftelse: Du är anmäld till Lazerdome-eventen!",
    html: `
      <h2>Tack för anmälan!</h2>
      <p>Hej <strong>${name}</strong>,</p>
      <p>Du är nu anmäld till klassens <strong>Lazerdome-event</strong>!</p>
      <p><strong>Belopp att betala via Swish:</strong> 300 kr</p>
      <p>Om du behöver avboka kan du göra det här: <a href="http://localhost:3000/avboka.html">Avboka här</a></p>
      <p>Ses på eventen! 🎯</p>
    `,
  };

  transporter.sendMail(mailOptions, (error, info) => {
    if (error) {
      console.log("Email error:", error);
    } else {
      console.log("Email sent:", info.response);
    }
  });
}

// API Routes

// GET - Hämta alla anmälda
app.get("/api/participants", async (req, res) => {
  const participants = readParticipants();
  res.json(participants);
});

// POST - Ny anmälan
app.post("/api/register", (req, res) => {
  const { name, email } = req.body;

  if (!name || !email) {
    return res.status(400).json({ error: "Namn och email är obligatoriska" });
  }

  const participants = readParticipants();

  // Kontrollera om personen redan är anmäld
  if (participants.find((p) => p.email === email && !p.cancelled)) {
    return res.status(400).json({ error: "Du är redan anmäld!" });
  }

  const newParticipant = {
    id: Date.now(),
    name,
    email,
    registeredAt: new Date().toISOString(),
    cancelled: false,
    cancellationReason: null,
    paymentId: uuidv4(),
    paymentStatus: "pending", // pending, completed, failed
    paymentDate: null,
  };

  participants.push(newParticipant);
  writeParticipants(participants);

  // Skicka bekräftelseemail
  sendConfirmationEmail(name, email);

  // 🎯 Skapa Jira-issue för denna registrering
  try {
    await createJiraIssueFromRegistration({
      name,
      email,
      date: newParticipant.registeredAt,
    });
  } catch (error) {
    console.error("Varning: Kunde inte skapa Jira-issue, men registreringen genomfördes:", error.message);
    await createJiraIssueFromRegistration({
      name,
      email,
      date: newParticipant.registeredAt,
    });

  res.json({
    success: true,
    message: "Anmälan lyckad! Gå till betalningssidan.",
    paymentId: newParticipant.paymentId,
  });
});

// POST - Avboka
app.post("/api/cancel", (req, res) => {
  const { email, reason } = req.body;

  if (!email || !reason) {
    return res
      .status(400)
      .json({ error: "Email och anledning är obligatoriska" });
  }

  const participants = readParticipants();
  const participant = participants.find(
    (p) => p.email === email && !p.cancelled,
  );

  if (!participant) {
    return res
      .status(404)
      .json({ error: "Ingen aktiv anmälan hittad för denna email" });
  }

  participant.cancelled = true;
  participant.cancellationReason = reason;
  participant.cancelledAt = new Date().toISOString();

  writeParticipants(participants);

  res.json({ success: true, message: "Din anmälan har ställts in." });
});

// GET - Admin-statistik (enkelt, utan lösenord för nu)
app.get("/api/stats", (req, res) => {
  const participants = readParticipants();
  const active = participants.filter((p) => !p.cancelled).length;
  const cancelled = participants.filter((p) => p.cancelled).length;
  const paidCount = participants.filter(
    (p) => p.paymentStatus === "completed" && !p.cancelled,
  ).length;

  res.json({
    totalRegistrations: participants.length,
    activeParticipants: active,
    cancelledSignups: cancelled,
    paidParticipants: paidCount,
    expectedRevenue: active * SWISH_CONFIG.amount + " kr",
    collectedRevenue: paidCount * SWISH_CONFIG.amount + " kr",
  });
});

// POST - Generera Swish-betalningslänk
app.post("/api/payment/generate", async (req, res) => {
  const { paymentId, email } = req.body;

  if (!paymentId || !email) {
    return res.status(400).json({ error: "paymentId och email krävs" });
  }

  const participants = readParticipants();
  const participant = participants.find(
    (p) => p.paymentId === paymentId && p.email === email,
  );

  if (!participant) {
    return res.status(404).json({ error: "Anmälan inte hittad" });
  }

  if (participant.paymentStatus === "completed") {
    return res.status(400).json({ error: "Betalningen är redan genomförd" });
  }

  // Generera Swish-betalningsreferens
  const message = `Lazerdome${participant.id}`;
  const swishText = `swish://paymentrequest?phonenumber=${SWISH_CONFIG.phoneNumber}&amount=${SWISH_CONFIG.amount}&message=${encodeURIComponent(message)}`;

  try {
    // Generera QR-kod
    const qrCode = await QRCode.toDataURL(swishText, {
      errorCorrectionLevel: "H",
      type: "image/png",
      quality: 0.92,
      margin: 1,
      width: 300,
    });

    res.json({
      success: true,
      paymentId: paymentId,
      paymentLink: swishText,
      qrCode: qrCode,
      amount: SWISH_CONFIG.amount,
      message: message,
      phoneNumber: SWISH_CONFIG.phoneNumber,
    });
  } catch (error) {
    res.status(500).json({ error: "Kunde inte generera QR-kod" });
  }
});

// POST - Bekräfta betalning (för manuell bekräftelse eller webhook)
app.post("/api/payment/confirm", (req, res) => {
  const { paymentId, email } = req.body;

  if (!paymentId || !email) {
    return res.status(400).json({ error: "paymentId och email krävs" });
  }

  const participants = readParticipants();
  const participant = participants.find(
    (p) => p.paymentId === paymentId && p.email === email,
  );

  if (!participant) {
    return res.status(404).json({ error: "Anmälan inte hittad" });
  }

  if (participant.paymentStatus === "completed") {
    return res.status(400).json({ error: "Betalningen är redan bekräftad" });
  }

  participant.paymentStatus = "completed";
  participant.paymentDate = new Date().toISOString();
  writeParticipants(participants);

  // Skicka bekräftelseemail med betalningsinfo
  sendPaymentConfirmationEmail(participant.name, participant.email);

  res.json({
    success: true,
    message: "Betalningen är bekräftad! Du är registrerad till eventen.",
  });
});

// Hjälpfunktion för betalningsbekräftelsemail
function sendPaymentConfirmationEmail(name, email) {
  const mailOptions = {
    from: process.env.EMAIL_USER || "din-email@gmail.com",
    to: email,
    subject: "💰 Betalning mottagen - Du är helt registrerad!",
    html: `
      <h2>Betalning mottagen!</h2>
      <p>Hej <strong>${name}</strong>,</p>
      <p>Vi har mottagit din betalning på <strong>300 kr</strong>. 🎉</p>
      <p>Du är nu helt registrerad till klassens <strong>Lazerdome-event</strong>!</p>
      <p>Vi ses snart! 🎯</p>
      <p style="color: #666; font-size: 0.9em; margin-top: 20px;">
        Om du behöver avboka kan du göra det här: <a href="http://localhost:3000/avboka.html">Avboka här</a>
      </p>
    `,
  };

  transporter.sendMail(mailOptions, (error, info) => {
    if (error) {
      console.log("Email error:", error);
    } else {
      console.log("Payment confirmation email sent:", info.response);
    }
  });
}

// Start server
app.listen(PORT, () => {
  console.log(`✅ Server running på http://localhost:${PORT}`);
  console.log("📝 Anmälan: http://localhost:${PORT}");
  console.log("👨‍💼 Admin: http://localhost:${PORT}/admin.html");
});
