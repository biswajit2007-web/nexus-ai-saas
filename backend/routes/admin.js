'use strict';

const express = require('express');
const router = express.Router();
const { db } = require('../database/db');
const { authenticateToken } = require('../middleware/auth');
const { adminOnly } = require('../middleware/adminOnly');

// All admin routes require authentication + admin role
router.use(authenticateToken, adminOnly);

// ─── GET /api/admin/stats ──────────────────────────────────────────────────────
router.get('/stats', (req, res) => {
  try {
    const totalUsers = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
    const totalMessages = db.prepare('SELECT COUNT(*) as c FROM contact_messages').get().c;
    const unreadMessages = db.prepare('SELECT COUNT(*) as c FROM contact_messages WHERE is_read = 0').get().c;
    const newsletterSubs = db.prepare('SELECT COUNT(*) as c FROM newsletter_subscribers WHERE is_active = 1').get().c;
    const proUsers = db.prepare("SELECT COUNT(*) as c FROM users WHERE plan = 'pro' OR plan = 'enterprise'").get().c;
    const recentUsers = db.prepare(
      "SELECT COUNT(*) as c FROM users WHERE created_at >= datetime('now', '-7 days')"
    ).get().c;

    res.json({
      success: true,
      data: {
        totalUsers,
        totalMessages,
        unreadMessages,
        newsletterSubs,
        proUsers,
        recentUsers,
        mrr: proUsers * 49, // illustrative MRR estimate
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch stats.' });
  }
});

// ─── GET /api/admin/users ──────────────────────────────────────────────────────
router.get('/users', (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, parseInt(req.query.limit) || 20);
    const offset = (page - 1) * limit;
    const search = req.query.search ? `%${req.query.search}%` : '%';

    const users = db.prepare(`
      SELECT id, name, email, role, plan, created_at, last_login
      FROM users
      WHERE name LIKE ? OR email LIKE ?
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `).all(search, search, limit, offset);

    const total = db.prepare(`
      SELECT COUNT(*) as c FROM users WHERE name LIKE ? OR email LIKE ?
    `).get(search, search).c;

    res.json({
      success: true,
      data: users,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch users.' });
  }
});

// ─── GET /api/admin/messages ───────────────────────────────────────────────────
router.get('/messages', (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, parseInt(req.query.limit) || 20);
    const offset = (page - 1) * limit;
    const unreadOnly = req.query.unread === 'true';

    const whereClause = unreadOnly ? 'WHERE is_read = 0' : '';
    const messages = db.prepare(`
      SELECT id, name, email, subject, message, is_read, is_replied, created_at
      FROM contact_messages
      ${whereClause}
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `).all(limit, offset);

    const total = db.prepare(`SELECT COUNT(*) as c FROM contact_messages ${whereClause}`).get().c;

    res.json({
      success: true,
      data: messages,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch messages.' });
  }
});

// ─── PATCH /api/admin/messages/:id/read ───────────────────────────────────────
router.patch('/messages/:id/read', (req, res) => {
  try {
    const result = db.prepare('UPDATE contact_messages SET is_read = 1 WHERE id = ?').run(req.params.id);
    if (result.changes === 0) return res.status(404).json({ success: false, message: 'Message not found.' });
    res.json({ success: true, message: 'Marked as read.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to update message.' });
  }
});

// ─── DELETE /api/admin/messages/:id ───────────────────────────────────────────
router.delete('/messages/:id', (req, res) => {
  try {
    const result = db.prepare('DELETE FROM contact_messages WHERE id = ?').run(req.params.id);
    if (result.changes === 0) return res.status(404).json({ success: false, message: 'Message not found.' });
    res.json({ success: true, message: 'Message deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to delete message.' });
  }
});

// ─── PUT /api/admin/users/:id/role ────────────────────────────────────────────
router.put('/users/:id/role', (req, res) => {
  try {
    const { role } = req.body;
    if (!['user', 'admin'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role. Must be user or admin.' });
    }
    if (req.params.id === req.user.id) {
      return res.status(400).json({ success: false, message: 'Cannot change your own role.' });
    }
    const result = db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, req.params.id);
    if (result.changes === 0) return res.status(404).json({ success: false, message: 'User not found.' });
    res.json({ success: true, message: `User role updated to ${role}.` });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to update user role.' });
  }
});

module.exports = router;
