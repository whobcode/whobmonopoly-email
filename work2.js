import { EmailMessage } from "cloudflare:email";
// Helper function to create MIME message (no external packages needed)
function createMimeMessage(from, fromName, to, subject, textBody) {
  const boundary = `----=_Part_${Date.now()}_${Math.random().toString(36).substring(2)}`;

  const headers = [
    `From: ${fromName} <${from}>`,
    `To: ${to}`,
    `Subject: ${subject}`,
    `MIME-Version: 1.0`,
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${Date.now()}.${Math.random().toString(36).substring(2)}@hwmnbn.me>`,
  ].join("\r\n");

  const body = [
    "",
    `--${boundary}`,
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: 7bit",
    "",
    textBody,
    "",
    `--${boundary}--`,
  ].join("\r\n");

  return headers + "\r\n" + body;
}

export default {
  async email(message, env, ctx) {
    const ADMIN_EMAIL = "tru.bone@icloud.com"; // Change to your verified destination
    const FROM_EMAIL = "noreply@hwmnbn.me";
    const FROM_NAME = "whoBmonopoly";

    // Extract recipient local part (e.g., "support" from "support@hwmnbn.me")
    const toAddress = message.to.toLowerCase();
    const localPart = toAddress.split("@")[0];

    // Define which addresses to handle and their auto-reply messages
    const handlers = {
      support: {
        subject: "We received your support request",
        body: "Thank you for contacting whoBmonopoly support! We've received your message and will respond within 24-48 hours."
      },
      info: {
        subject: "Thanks for your inquiry",
        body: "Thank you for your interest in whoBmonopoly! We've received your message and will get back to you soon."
      },
      contact: {
        subject: "Message received",
        body: "Thank you for reaching out to whoBmonopoly! Your message has been received and we'll respond shortly."
      }
    };

    const handler = handlers[localPart];

    if (!handler) {
      // Unknown address - reject
      message.setReject("Address not recognized");
      return;
    }

    // 1. Forward email to admin
    try {
      await message.forward(ADMIN_EMAIL);
      console.log(`Forwarded email from ${message.from} to ${ADMIN_EMAIL}`);
    } catch (error) {
      console.error("Failed to forward email:", error);
    }

    // 2. Send auto-reply
    try {
      const msg = createMimeMessage();
      msg.setSender({ name: FROM_NAME, addr: FROM_EMAIL });
      msg.setRecipient(message.from);
      msg.setSubject(handler.subject);
      msg.addMessage({
        contentType: "text/plain",
        data: `${handler.body}\n\n---\nOriginal message received at: ${new Date().toISOString()}\nFrom: ${message.from}\nTo: ${toAddress}\n\n- The whoBmonopoly Team`
      });

      const reply = new EmailMessage(FROM_EMAIL, message.from, msg.asRaw());
      await message.reply(reply);
      console.log(`Sent auto-reply to ${message.from}`);
    } catch (error) {
      console.error("Failed to send auto-reply:", error);
    }
  }
};