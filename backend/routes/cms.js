'use strict';

const express = require('express');
const router = express.Router();
const { db } = require('../database/db');
const { authenticateToken } = require('../middleware/auth');
const { adminOnly } = require('../middleware/adminOnly');

// ─── GET /api/cms/features (public) ───────────────────────────────────────────
router.get('/features', (req, res) => {
  try {
    const features = db.prepare(
      'SELECT id, icon, title, description, badge FROM cms_features WHERE is_active = 1 ORDER BY order_index ASC'
    ).all();
    res.json({ success: true, data: features });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch features.' });
  }
});

// ─── PUT /api/cms/features/:id (admin) ────────────────────────────────────────
router.put('/features/:id', authenticateToken, adminOnly, (req, res) => {
  try {
    const { icon, title, description, badge, is_active, order_index } = req.body;
    const existing = db.prepare('SELECT id FROM cms_features WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: 'Feature not found.' });

    db.prepare(`
      UPDATE cms_features SET
        icon = COALESCE(?, icon),
        title = COALESCE(?, title),
        description = COALESCE(?, description),
        badge = COALESCE(?, badge),
        is_active = COALESCE(?, is_active),
        order_index = COALESCE(?, order_index),
        updated_at = datetime('now')
      WHERE id = ?
    `).run(icon, title, description, badge, is_active, order_index, req.params.id);

    const updated = db.prepare('SELECT * FROM cms_features WHERE id = ?').get(req.params.id);
    res.json({ success: true, message: 'Feature updated.', data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to update feature.' });
  }
});

// ─── GET /api/cms/testimonials (public) ───────────────────────────────────────
router.get('/testimonials', (req, res) => {
  try {
    const testimonials = db.prepare(
      'SELECT id, name, role, company, avatar_url, content, rating FROM cms_testimonials WHERE is_visible = 1 ORDER BY order_index ASC'
    ).all();
    res.json({ success: true, data: testimonials });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch testimonials.' });
  }
});

// ─── POST /api/cms/testimonials (admin) ───────────────────────────────────────
router.post('/testimonials', authenticateToken, adminOnly, (req, res) => {
  try {
    const { name, role, company, avatar_url, content, rating } = req.body;
    if (!name || !role || !company || !content) {
      return res.status(400).json({ success: false, message: 'Name, role, company, and content are required.' });
    }
    const result = db.prepare(`
      INSERT INTO cms_testimonials (name, role, company, avatar_url, content, rating)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(name, role, company, avatar_url || null, content, rating || 5);

    const created = db.prepare('SELECT * FROM cms_testimonials WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ success: true, message: 'Testimonial added.', data: created });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to add testimonial.' });
  }
});

// ─── DELETE /api/cms/testimonials/:id (admin) ─────────────────────────────────
router.delete('/testimonials/:id', authenticateToken, adminOnly, (req, res) => {
  try {
    const result = db.prepare('DELETE FROM cms_testimonials WHERE id = ?').run(req.params.id);
    if (result.changes === 0) return res.status(404).json({ success: false, message: 'Testimonial not found.' });
    res.json({ success: true, message: 'Testimonial deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to delete testimonial.' });
  }
});

// ─── POST /api/cms/newsletter ─────────────────────────────────────────────────
router.post('/newsletter', (req, res) => {
  try {
    const { email } = req.body;
    const validator = require('validator');
    if (!email || !validator.isEmail(email)) {
      return res.status(400).json({ success: false, message: 'A valid email is required.' });
    }
    const normalized = validator.normalizeEmail(email);
    try {
      db.prepare('INSERT INTO newsletter_subscribers (email) VALUES (?)').run(normalized);
      res.status(201).json({ success: true, message: 'Successfully subscribed! Welcome aboard.' });
    } catch (e) {
      if (e.message.includes('UNIQUE')) {
        res.json({ success: true, message: "You're already subscribed — thanks!" });
      } else {
        throw e;
      }
    }
  } catch (err) {
    res.status(500).json({ success: false, message: 'Subscription failed. Please try again.' });
  }
});

module.exports = router;
