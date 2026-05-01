'use strict';

const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const validator = require('validator');
const { db } = require('../database/db');

// ─── Optional Email Transport (plug in SMTP later) ─────────────────────────────
let transporter = null;

if (process.env.SMTP_ENABLED === 'true') {
  const nodemailer = require('nodemailer');
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
  console.log('📧 SMTP email transport enabled.');
} else {
  console.log('📧 SMTP disabled — contact messages saved to DB only. Configure .env to enable email.');
}

// ─── POST /api/contact ─────────────────────────────────────────────────────────
router.post('/', async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;

    // Validate
    const errors = [];
    if (!name || name.trim().length < 2) errors.push('Name must be at least 2 characters.');
    if (!email || !validator.isEmail(email)) errors.push('A valid email address is required.');
    if (!subject || subject.trim().length < 3) errors.push('Subject must be at least 3 characters.');
    if (!message || message.trim().length < 10) errors.push('Message must be at least 10 characters.');
    if (message && message.length > 2000) errors.push('Message must not exceed 2000 characters.');

    if (errors.length) {
      return res.status(400).json({ success: false, message: errors.join(' '), errors });
    }

    const id = uuidv4();
    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || null;
    const sanitizedName = validator.escape(name.trim());
    const sanitizedSubject = validator.escape(subject.trim());
    const sanitizedMessage = validator.escape(message.trim());
    const normalizedEmail = validator.normalizeEmail(email);

    // Save to database
    db.prepare(`
      INSERT INTO contact_messages (id, name, email, subject, message, ip_address)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, sanitizedName, normalizedEmail, sanitizedSubject, sanitizedMessage, ip);

    // Attempt email if SMTP is configured
    if (transporter) {
      try {
        // Notify admin
        await transporter.sendMail({
          from: `"${process.env.SMTP_FROM_NAME}" <${process.env.SMTP_FROM_EMAIL}>`,
          to: process.env.SMTP_ADMIN_NOTIFY,
          subject: `[Nexus AI Contact] ${sanitizedSubject}`,
          html: `
            <h2>New Contact Message</h2>
            <p><strong>From:</strong> ${sanitizedName} &lt;${normalizedEmail}&gt;</p>
            <p><strong>Subject:</strong> ${sanitizedSubject}</p>
            <p><strong>Message:</strong></p>
            <p>${sanitizedMessage.replace(/\n/g, '<br>')}</p>
            <hr>
            <small>Submitted at ${new Date().toISOString()} | IP: ${ip}</small>
          `,
        });

        // Auto-reply to sender
        await transporter.sendMail({
          from: `"${process.env.SMTP_FROM_NAME}" <${process.env.SMTP_FROM_EMAIL}>`,
          to: normalizedEmail,
          subject: `We received your message — Nexus AI`,
          html: `
            <h2>Thanks for reaching out, ${sanitizedName}!</h2>
            <p>We've received your message and will get back to you within 24 hours.</p>
            <p>Your message reference: <strong>${id.slice(0, 8).toUpperCase()}</strong></p>
            <br>
            <p>— The Nexus AI Team</p>
          `,
        });
      } catch (emailErr) {
        // Email failed but message is saved — non-fatal
        console.warn('⚠️  Email send failed (message is still saved in DB):', emailErr.message);
      }
    }

    return res.status(201).json({
      success: true,
      message: 'Your message has been received. We\'ll be in touch within 24 hours.',
      referenceId: id.slice(0, 8).toUpperCase(),
    });
  } catch (err) {
    console.error('Contact route error:', err);
    res.status(500).json({ success: false, message: 'Failed to submit message. Please try again.' });
  }
});

module.exports = router;
