<div align="center">
  <br />
  <img src="apps/web/public/logo.png" alt="Quartz Control Center Logo" width="120" height="120" />
  <br />
  <h1 align="center">Quartz Control Center</h1>

  <p align="center">
    <strong>Enterprise-grade web management interface for Quartz Scheduler</strong>
  </p>

  <p align="center">
    <a href="https://github.com/mesutpiskin/quartz-control-center/releases">
      <img src="https://img.shields.io/github/v/release/mesutpiskin/quartz-control-center?style=flat-square&color=2563EB" alt="Release" />
    </a>
    <a href="https://github.com/mesutpiskin/quartz-control-center/blob/main/LICENSE">
      <img src="https://img.shields.io/badge/License-MIT-yellow?style=flat-square" alt="License" />
    </a>
    <a href="https://www.typescriptlang.org/">
      <img src="https://img.shields.io/badge/TypeScript-Ready-blue?style=flat-square&logo=typescript" alt="TypeScript" />
    </a>
    <a href="https://nextjs.org/">
      <img src="https://img.shields.io/badge/Next.js-Web-black?style=flat-square&logo=next.js" alt="Next.js" />
    </a>
  </p>
  
  <br />
</div>

## 📋 Overview

**Quartz Control Center** is a robust, enterprise-ready web management interface designed for applications using **Quartz Scheduler**. 

It eliminates the need for maintaining custom-built management UIs or running heavy Java-based tools just to inspect your scheduled tasks. By connecting directly to your persistence layer, it provides a centralized dashboard to visualize, monitor, and control your job execution environment in real-time.

### Key Capabilities
*   **Authentication & Profiles:** Secure login with user-specific database connection profiles
*   **Centralized Management:** Manage jobs and triggers across multiple environments (Dev, Test, Prod)
*   **Real-time Observability:** Monitor currently executing jobs and visualize load
*   **Cross-Database Support:** Native support for PostgreSQL, Microsoft SQL Server, and MySQL
*   **OpenShift Ready:** Deploy with single DeploymentConfig, embedded SQLite for user data

## Screenshots

<div align="center">
  <img src="/docs/images/quartz_dashboard_ss.png" alt="Quartz Control Center Dashboard" width="800" style="border-radius: 12px; box-shadow: 0 20px 40px rgba(0,0,0,0.1); border: 1px solid rgba(0,0,0,0.1);" />
</div>


## Installation

### Docker (Recommended)
Ideal for shared team environments or hosted deployments.

```bash
git clone https://github.com/mesutpiskin/quartz-control-center.git
cd quartz-control-center
docker-compose up -d
```
Access the dashboard at `http://localhost:3000`.

### Development
```bash
npm install
npm run dev
```
Open http://localhost:3000 in your browser.

---

## Architecture & Tech Stack

The project is built as a monorepo using modern web technologies, ensuring performance and extensibility.

| Component | Technology | Description |
| :--- | :--- | :--- |
| **Frontend** | [Next.js 16](https://nextjs.org/) | React framework for the UI |
| **Backend** | [Express.js](https://expressjs.com/) | API layer handling database connections |
| **Auth DB** | [SQLite](https://www.sqlite.org/) | Embedded database for users & profiles |
| **Styling** | [Tailwind CSS](https://tailwindcss.com/) | Utility-first CSS framework |
| **State** | [React Query](https://tanstack.com/query) | Server state management and caching |

---

## Configuration

### Environment Variables

**API (`apps/api/.env`)**
```env
PORT=3001
CORS_ORIGIN=http://localhost:3000
NODE_ENV=production
JWT_SECRET=your-secret-key-change-in-production
DATA_DIR=/data  # For persistent SQLite storage
```

**Web (`apps/web/.env`)**
```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```

---

## OpenShift Deployment

For OpenShift deployment, you'll need:
- **PersistentVolumeClaim** mounted at `/data` for SQLite database
- **Secret** for `JWT_SECRET` environment variable
- Single container running both API (port 3001) and Web (port 3000)

---

<div align="center">
<p>  if you like this project, please give a star on GitHub. </p>
<p><i>Special thanks to Quartz Community</i></p>
</div>
