# Nexus AI — Premium SaaS Platform

A fully-functional, production-ready AI SaaS landing platform with a stunning glassmorphism design system, interactive animations, and a secure Node.js backend.

## Features

*   **Frontend**: 
    *   Responsive Landing Page (Hero, Features, Dashboard Demo, Pricing, Testimonials, FAQ, Contact).
    *   Auth flow & Admin dashboard.
    *   CSS-only animations, Intersection Observer reveal effects.
*   **Backend**: 
    *   Node.js & Express REST API.
    *   SQLite Database (`better-sqlite3`) for zero-config data storage.
    *   JWT Authentication, BCrypt password hashing.
    *   Security: Helmet, CORS, Rate-Limiting.
    *   CMS API to serve dynamic features and testimonials.

## Getting Started

### 1. Setup Backend
1. Open a terminal and navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the server (runs on `http://localhost:3001`):
   ```bash
   npm start
   ```
   *Note: On first run, it will auto-create the `data/nexus_ai.db` SQLite database and seed initial CMS records and the Admin user.*

### 2. Setup Frontend
You can serve the frontend using any static file server like Live Server (VS Code extension) or the built-in python server.
1. Open a new terminal in the `frontend` folder.
2. Run a local server:
   ```bash
   npx serve . 
   # or
   python -m http.server 5500
   ```
3. Open the provided localhost URL (e.g., `http://localhost:5500`) in your browser.

## Admin Access
To access the admin dashboard, open the `admin.html` file or click the "Login" button on the site.
- **Email:** `admin@nexusai.com`
- **Password:** `Admin@NexusAI2024!`
*(This seed user is auto-generated on the first backend boot. Change it in a real production environment!)*

## Project Structure
*   `backend/server.js`: API entry point and global middleware.
*   `backend/database/db.js`: SQLite schema definition and initial data seed.
*   `backend/routes/`: Organized API routes (auth, contact, cms, admin).
*   `frontend/css/main.css`: The entire design system (glassmorphism, variables, animations).
*   `frontend/js/main.js`: Interaction logic, scroll animations, dynamic CMS loading.
*   `frontend/js/auth.js`: Connects frontend to backend APIs.
