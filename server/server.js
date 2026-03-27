// server/server.js
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { WebClient } = require("@slack/web-api");
const axios = require("axios");

const app = express();
app.use(cors());
app.use(express.json());

// ─── Slack Client ───
const slack = new WebClient(process.env.SLACK_BOT_TOKEN);

// ─── Health Check ───
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// ─── Book Appointment Endpoint ───
app.post("/api/book", async (req, res) => {
  try {
    const { treatment, date, name, phone, email } = req.body;

    // Validate required fields
    if (!treatment || !date || !name || !phone || !email) {
      return res.status(400).json({ error: "All fields are required." });
    }

    console.log("📅 New booking request:", { treatment, date, name, phone, email });

    // ─── 1. Send Slack Notification ───
    let slackResult = null;
    try {
      slackResult = await slack.chat.postMessage({
        channel: process.env.SLACK_CHANNEL_ID,
        text: `🦷 *New Appointment Booking!*`,
        blocks: [
          {
            type: "header",
            text: { type: "plain_text", text: "🦷 New Appointment Booking!", emoji: true },
          },
          { type: "divider" },
          {
            type: "section",
            fields: [
              { type: "mrkdwn", text: `*🏥 Treatment:*\n${treatment}` },
              { type: "mrkdwn", text: `*📅 Date/Time:*\n${date}` },
              { type: "mrkdwn", text: `*👤 Patient:*\n${name}` },
              { type: "mrkdwn", text: `*📱 Phone:*\n${phone}` },
              { type: "mrkdwn", text: `*📧 Email:*\n${email}` },
            ],
          },
          { type: "divider" },
          {
            type: "context",
            elements: [
              {
                type: "mrkdwn",
                text: `📌 Booked via Smile Dental Clinic Bot • ${new Date().toLocaleString()}`,
              },
            ],
          },
        ],
      });
      console.log("✅ Slack notification sent!");
    } catch (slackErr) {
      console.error("⚠️ Slack notification failed:", slackErr.message);
      // Don't fail the entire booking if Slack fails
    }

    // ─── 2. Create Calendly Event (if configured) ───
    let calendlyResult = null;
    if (
      process.env.CALENDLY_API_TOKEN &&
      process.env.CALENDLY_EVENT_TYPE_URI &&
      process.env.CALENDLY_API_TOKEN !== "your-calendly-personal-access-token-here"
    ) {
      try {
        calendlyResult = await createCalendlyBooking({
          treatment,
          date,
          name,
          phone,
          email,
        });
        console.log("✅ Calendly scheduling link created!");
      } catch (calErr) {
        console.error("⚠️ Calendly booking failed:", calErr.message);
      }
    }

    res.json({
      success: true,
      message: "Booking created successfully!",
      slack: slackResult ? "sent" : "skipped",
      calendly: calendlyResult ? "created" : "skipped",
      schedulingUrl: calendlyResult?.schedulingUrl || null,
    });
  } catch (err) {
    console.error("❌ Booking error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ─── Calendly Booking Helper ───
async function createCalendlyBooking({ treatment, date, name, phone, email }) {
  const token = process.env.CALENDLY_API_TOKEN;

  // Create a single-use scheduling link
  const linkResponse = await axios.post(
    "https://api.calendly.com/scheduling_links",
    {
      max_event_count: 1,
      owner: process.env.CALENDLY_EVENT_TYPE_URI,
      owner_type: "EventType",
    },
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }
  );

  const schedulingUrl = linkResponse.data.resource.booking_url;
  console.log("📎 Calendly scheduling link:", schedulingUrl);

  return {
    schedulingUrl,
    treatment,
    date,
    name,
    email,
  };
}

// ─── Calendly Webhook Handler (for confirmed bookings) ───
app.post("/api/calendly-webhook", async (req, res) => {
  const event = req.body;
  console.log("📅 Calendly webhook received:", event.event);

  if (event.event === "invitee.created") {
    const invitee = event.payload;
    const inviteeName = invitee.name;
    const inviteeEmail = invitee.email;
    const eventName = invitee.scheduled_event?.name || "Dental Appointment";
    const startTime = invitee.scheduled_event?.start_time;

    // Send Slack notification for confirmed booking
    try {
      await slack.chat.postMessage({
        channel: process.env.SLACK_CHANNEL_ID,
        text: `✅ *Booking Confirmed via Calendly!*\n\n👤 ${inviteeName}\n📧 ${inviteeEmail}\n📅 ${eventName}\n⏰ ${new Date(startTime).toLocaleString()}`,
      });
      console.log("✅ Slack notification sent for Calendly confirmation!");
    } catch (err) {
      console.error("Slack notification error:", err.message);
    }
  }

  res.status(200).json({ received: true });
});

// ─── Start Server ───
const PORT = process.env.PORT || 3001;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`\n🚀 Smile Dental Backend running on http://localhost:${PORT}`);
  console.log(`   Health: http://localhost:${PORT}/api/health\n`);
});
