<div align="center">
  <img src="apps/web/public/logo.png" alt="Quartz Control Center" width="120" height="120" />

  <h1>Quartz Control Center</h1>

  <p><strong>Enterprise-grade web management interface for Quartz Scheduler</strong></p>

  <p>
    Inspect, monitor, and operate Quartz jobs across PostgreSQL, SQL Server, MySQL,
    and Oracle &mdash; without building custom admin dashboards into every service.
  </p>

  <p>
    <a href="https://mesutpiskin.github.io/quartz-control-center/">Website</a> &middot;
    <a href="#screenshots">Screenshots</a> &middot;
    <a href="#quick-start">Quick Start</a> &middot;
    <a href="docs/architecture.md">Architecture</a> &middot;
    <a href="docs/api.md">API</a>
  </p>

  <p>
    <a href="https://github.com/mesutpiskin/quartz-control-center/releases">
      <img src="https://img.shields.io/github/v/release/mesutpiskin/quartz-control-center?style=flat-square&color=2563EB" alt="Release" />
    </a>
    <a href="LICENSE">
      <img src="https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square" alt="License: MIT" />
    </a>
    <img src="https://img.shields.io/badge/Node.js-%E2%89%A518-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js >= 18" />
    <img src="https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Next.js-14-000000?style=flat-square&logo=next.js" alt="Next.js 14" />
    <a href="https://github.com/mesutpiskin/quartz-control-center/stargazers">
      <img src="https://img.shields.io/github/stars/mesutpiskin/quartz-control-center?style=flat-square&color=yellow" alt="GitHub stars" />
    </a>
  </p>
</div>

---

## Overview

Quartz Control Center is a standalone, web-based operations console for applications powered by [Quartz Scheduler](http://www.quartz-scheduler.org/). It connects directly to your Quartz persistence layer and provides a unified interface to inspect, monitor, and control scheduled work across every environment you run.

Instead of embedding bespoke admin pages into each service that uses Quartz, point Control Center at the same database your scheduler uses and get a production-grade dashboard in minutes.

## Features

### Job and Trigger Management
- Browse, search, and filter jobs and triggers across the cluster
- Pause, resume, and update triggers on demand
- Validate cron expressions before scheduling
- Inspect currently executing jobs in real time

### Scheduler Operations
- Live status for every scheduler instance in the cluster
- Per-instance health, uptime, and metadata
- Raw Quartz table browser for low-level inspection

### Multi-Environment, Multi-Database
- First-class support for **PostgreSQL**, **Microsoft SQL Server**, **MySQL**, and **Oracle** Quartz schemas
- Per-user connection profiles for Dev / Test / Prod isolation
- Switch contexts without restarting the application

### Security and Deployment
- Username/password authentication backed by JWT sessions
- Embedded SQLite for user accounts and connection profiles &mdash; no external database required for the app itself
- Container-first: Docker Compose, Kubernetes, and OpenShift manifests included
- Single-image deployment bundles both the API and web tiers

## Screenshots

<div align="center">
  <img src="docs/website/assets/quartz_dashboard.png" alt="Dashboard overview" width="820" />
  <p><sub><em>Cluster overview with job, trigger, and execution metrics</em></sub></p>
</div>

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/website/assets/quartz_jobs.png" alt="Jobs view" /><br/>
      <sub><b>Jobs</b> &mdash; list, filter, and manage scheduled work</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/website/assets/quartz_executing_jobs.png" alt="Executing jobs view" /><br/>
      <sub><b>Executing</b> &mdash; live view of currently running jobs</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="docs/website/assets/quartz_scheduler_information.png" alt="Scheduler info view" /><br/>
      <sub><b>Scheduler</b> &mdash; cluster instances and runtime metadata</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/website/assets/quartz_data_view.png" alt="Data view" /><br/>
      <sub><b>Data</b> &mdash; raw Quartz table browser</sub>
    </td>
  </tr>
</table>

## Quick Start

### Prerequisites
- **Node.js** &ge; 18 and **npm** &ge; 9 (for local development)
- **Docker** &ge; 20.10 and **Docker Compose** (for containerized deployment)
- An existing Quartz database (PostgreSQL, SQL Server, MySQL, or Oracle)

### Docker Compose (recommended)
```bash
git clone https://github.com/mesutpiskin/quartz-control-center.git
cd quartz-control-center
docker compose up -d
```
Open <http://localhost:3000>, register an admin account, then add a connection profile pointing at your Quartz database.

### Local development
```bash
git clone https://github.com/mesutpiskin/quartz-control-center.git
cd quartz-control-center
npm install
npm run dev
```
The web UI runs on <http://localhost:3000> and the API on <http://localhost:3001>.

## Configuration

Two `.env` files drive runtime configuration.

### API &mdash; `apps/api/.env`
| Variable      | Default                    | Description                                              |
| ------------- | -------------------------- | -------------------------------------------------------- |
| `PORT`        | `3001`                     | API listen port                                          |
| `CORS_ORIGIN` | `http://localhost:3000`    | Allowed origin for the web client                        |
| `NODE_ENV`    | `production`               | Set to `development` for verbose logging                 |
| `JWT_SECRET`  | _(required in production)_ | Signing key for JWT sessions &mdash; use a strong random value |
| `DATA_DIR`    | `./data`                   | Mount path for the embedded SQLite store                 |

### Web &mdash; `apps/web/.env`
| Variable               | Default                 | Description  |
| ---------------------- | ----------------------- | ------------ |
| `NEXT_PUBLIC_API_URL`  | `http://localhost:3001` | API base URL |

## Deployment

### Kubernetes and OpenShift
Production-ready manifests live in [`deploy/kubernetes/`](deploy/kubernetes/) and [`deploy/openshift/`](deploy/openshift/). The application ships as a single image bundling both the API and the web UI, so a typical install needs:

- One `Deployment` (single replica, or HPA-driven for horizontal scale)
- One `Service` exposing ports `3000` (web) and `3001` (api)
- One `PersistentVolumeClaim` mounted at `/data` for the SQLite store
- One `Secret` carrying `JWT_SECRET`
- A `Route` (OpenShift) or `Ingress` (Kubernetes) terminating TLS

## Project Structure

```
quartz-control-center/
├── apps/
│   ├── api/                  # Express + TypeScript REST API
│   └── web/                  # Next.js 14 App Router UI
├── packages/
│   └── shared-types/         # Cross-package TypeScript models
├── docker/                   # Production Dockerfiles
├── deploy/
│   ├── kubernetes/           # Kubernetes manifests
│   └── openshift/            # OpenShift manifests
├── docs/                     # Architecture, API, and website source
└── package.json              # npm workspaces root
```

## Tech Stack
- **Frontend** &mdash; Next.js 14, React 18, TypeScript, Tailwind CSS, React Query
- **Backend** &mdash; Node.js, Express, TypeScript
- **Persistence** &mdash; better-sqlite3 (app state); pg / mssql / mysql2 / oracledb adapters (Quartz)
- **Auth** &mdash; JWT
- **Tooling** &mdash; npm workspaces, Docker, Kubernetes, OpenShift

## Documentation
- [Architecture overview](docs/architecture.md)
- [API reference](docs/api.md)
- [Desktop build notes](docs/desktop.md)

## Contributing
Issues, feature requests, and pull requests are welcome. For substantial changes, please open an issue first so we can align on direction before code is written.

## License
Released under the [MIT License](LICENSE). &copy; Mesut Piskin and contributors.

---

<div align="center">
  <sub>Built for teams running Quartz at scale. If this project helps you, please &#9733; the repo.</sub>
</div>
