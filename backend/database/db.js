'use strict';

const Database = require('better-sqlite3-multiple-ciphers');
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');

// ─── Database Path ─────────────────────────────────────────────────────────────
const DB_DIR = path.join(__dirname, '..', 'data');
const DB_PATH = path.join(DB_DIR, 'nexus_ai.db');

if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });

const db = new Database(DB_PATH);

// Enable WAL for better concurrency & performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ─── Schema Initialization ─────────────────────────────────────────────────────
function initDb() {
  db.exec(`
    -- Users table
    CREATE TABLE IF NOT EXISTS users (
      id          TEXT PRIMARY KEY,
      name        TEXT NOT NULL,
      email       TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role        TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('user', 'admin')),
      plan        TEXT NOT NULL DEFAULT 'free' CHECK(plan IN ('free', 'starter', 'pro', 'enterprise')),
      avatar      TEXT,
      created_at  TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at  TEXT NOT NULL DEFAULT (datetime('now')),
      last_login  TEXT
    );

    -- Contact messages table
    CREATE TABLE IF NOT EXISTS contact_messages (
      id          TEXT PRIMARY KEY,
      name        TEXT NOT NULL,
      email       TEXT NOT NULL,
      subject     TEXT NOT NULL,
      message     TEXT NOT NULL,
      is_read     INTEGER NOT NULL DEFAULT 0,
      is_replied  INTEGER NOT NULL DEFAULT 0,
      ip_address  TEXT,
      created_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- CMS Features table
    CREATE TABLE IF NOT EXISTS cms_features (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      icon        TEXT NOT NULL,
      title       TEXT NOT NULL,
      description TEXT NOT NULL,
      badge       TEXT,
      order_index INTEGER NOT NULL DEFAULT 0,
      is_active   INTEGER NOT NULL DEFAULT 1,
      updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- CMS Testimonials table
    CREATE TABLE IF NOT EXISTS cms_testimonials (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      name        TEXT NOT NULL,
      role        TEXT NOT NULL,
      company     TEXT NOT NULL,
      avatar_url  TEXT,
      content     TEXT NOT NULL,
      rating      INTEGER NOT NULL DEFAULT 5 CHECK(rating BETWEEN 1 AND 5),
      is_visible  INTEGER NOT NULL DEFAULT 1,
      order_index INTEGER NOT NULL DEFAULT 0,
      created_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Newsletter subscribers
    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      email      TEXT NOT NULL UNIQUE,
      is_active  INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Audit log
    CREATE TABLE IF NOT EXISTS audit_log (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id    TEXT,
      action     TEXT NOT NULL,
      details    TEXT,
      ip_address TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  seedDefaultData();
  seedAdminUser();

  console.log('✅ Database initialized:', DB_PATH);
}

// ─── Seed Default CMS Data ─────────────────────────────────────────────────────
function seedDefaultData() {
  const featureCount = db.prepare('SELECT COUNT(*) as c FROM cms_features').get().c;
  if (featureCount > 0) return;

  const insertFeature = db.prepare(`
    INSERT INTO cms_features (icon, title, description, badge, order_index)
    VALUES (@icon, @title, @description, @badge, @order_index)
  `);

  const features = [
    { icon: '⚡', title: 'Lightning Fast AI', description: 'Sub-100ms inference powered by our proprietary neural processing units. 10× faster than industry standard.', badge: '10× Speed', order_index: 1 },
    { icon: '🧠', title: 'Adaptive Intelligence', description: 'Continuously learns from your workflow patterns to provide hyper-personalized insights and automations.', badge: 'Self-Learning', order_index: 2 },
    { icon: '🔒', title: 'Enterprise Security', description: 'SOC 2 Type II certified. End-to-end encryption, zero-knowledge architecture, and full data sovereignty.', badge: 'SOC 2', order_index: 3 },
    { icon: '🌐', title: 'Global Infrastructure', description: '28 data centers across 5 continents. 99.99% uptime SLA. Latency under 50ms worldwide.', badge: '99.99% Uptime', order_index: 4 },
    { icon: '🔗', title: 'Universal Integrations', description: 'One-click connect to 200+ tools: Slack, Notion, Salesforce, GitHub, Jira, and every API you rely on.', badge: '200+ Apps', order_index: 5 },
    { icon: '📊', title: 'Real-Time Analytics', description: 'Stunning dashboards with predictive analytics, ROI tracking, and actionable intelligence delivered instantly.', badge: 'Predictive', order_index: 6 },
  ];

  for (const f of features) insertFeature.run(f);

  const insertTestimonial = db.prepare(`
    INSERT INTO cms_testimonials (name, role, company, avatar_url, content, rating, order_index)
    VALUES (@name, @role, @company, @avatar_url, @content, @rating, @order_index)
  `);

  const testimonials = [
    { name: 'Sarah Chen', role: 'CTO', company: 'Vercel', avatar_url: null, content: 'Nexus AI has transformed how our engineering teams operate. We shipped 40% faster in Q1 and our incident response time dropped by 70%. Genuinely world-class software.', rating: 5, order_index: 1 },
    { name: 'Marcus Rodriguez', role: 'VP of Product', company: 'Stripe', avatar_url: null, content: 'The intelligence behind this platform is staggering. It predicted three customer churn events before they happened and suggested exactly the right interventions. ROI was evident in week one.', rating: 5, order_index: 2 },
    { name: 'Aiko Tanaka', role: 'CEO', company: 'Figma', avatar_url: null, content: 'We evaluated 12 AI platforms. Nexus was in a category of its own — the design, the depth, the reliability. Our team productivity has increased by 3.2× since adoption.', rating: 5, order_index: 3 },
    { name: 'James O\'Sullivan', role: 'Head of Data', company: 'Shopify', avatar_url: null, content: 'Migrated from a legacy BI stack to Nexus in 48 hours. The onboarding was seamless, the dashboards are gorgeous, and the AI insights surface things we never would have found manually.', rating: 5, order_index: 4 },
    { name: 'Priya Mehta', role: 'Director of Engineering', company: 'Linear', avatar_url: null, content: "The API is a dream to work with. Clear docs, consistent responses, webhooks that actually work. It's the infrastructure backbone of our entire intelligent workflow layer.", rating: 5, order_index: 5 },
    { name: 'David Park', role: 'Founder', company: 'Raycast', avatar_url: null, content: 'Nexus AI feels like it was built by people who deeply understand enterprise pain points. The security model is airtight, the performance is exceptional, and the support team is legendary.', rating: 5, order_index: 6 },
  ];

  for (const t of testimonials) insertTestimonial.run(t);
  console.log('✅ CMS seed data inserted.');
}

// ─── Seed Admin User ───────────────────────────────────────────────────────────
function seedAdminUser() {
  const { v4: uuidv4 } = require('uuid');
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(process.env.ADMIN_EMAIL);
  if (existing) return;

  const passwordHash = bcrypt.hashSync(process.env.ADMIN_PASSWORD, parseInt(process.env.BCRYPT_ROUNDS) || 12);
  db.prepare(`
    INSERT INTO users (id, name, email, password_hash, role, plan)
    VALUES (?, ?, ?, ?, 'admin', 'enterprise')
  `).run(uuidv4(), process.env.ADMIN_NAME, process.env.ADMIN_EMAIL, passwordHash);

  console.log(`✅ Admin user created: ${process.env.ADMIN_EMAIL}`);
}

module.exports = { db, initDb };
