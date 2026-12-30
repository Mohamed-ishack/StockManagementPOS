# Production-Ready Enterprise Stock & Inventory Management System

A high-performance, enterprise-grade Stock & Inventory Management System built with a modern multi-tier micro-service architecture: **Spring Boot 3 (Java 21)** backend, **React 19 + TypeScript (Vite + Nginx)** frontend, and **MySQL 8.0** relational database.

---

## Architecture Overview

```
                                      +---------------------------------------------+
                                      |            Docker Bridge Network            |
                                      |               (stock_network)               |
                                      +---------------------------------------------+
                                                             |
   [ Client Browser ]                                        |
          |                                                  |
          | HTTP (Port 3000)                                 |
          v                                                  v
+-------------------+                          +---------------------------+
|  Frontend (Nginx) | ---- Reverse Proxy ----> |  Backend (Spring Boot 21) |
|   Single-Page App |      (/api/* -> :8080)   |   REST APIs & JWT Engine  |
| Health: /health   |                          |   Health: /api/health     |
+-------------------+                          +---------------------------+
                                                             |
                                                             | JDBC (Port 3306)
                                                             v
                                               +---------------------------+
                                               |       MySQL 8.0 RDBMS     |
                                               |   Volume: mysql_data      |
                                               |   Health: mysqladmin ping |
                                               +---------------------------+
```

### Key Architectural Highlights
- **Full Container Isolation**: Services communicate internally over Docker's secure bridge network (`stock_network`).
- **Nginx Reverse Proxy**: Single-origin architecture eliminates cross-origin resource sharing (CORS) friction in production. Static assets and SPA routing are served with Gzip compression and security headers.
- **Ordered Health Checks**: Service orchestration guarantees that MySQL is healthy before Spring Boot boots, and Spring Boot is healthy before Nginx accepts client traffic.
- **Minimal Attack Surface**: Multi-stage Docker builds produce lightweight Alpine-based runtime containers with non-root security principles (`appuser`).
- **Zero-Secret Defaults**: All sensitive configuration parameters are managed via environment variables and `.env`.

---

## Quick Start with Docker

### Prerequisites
- [Docker](https://docs.docker.com/get-docker/) (v24.0+ recommended)
- [Docker Compose](https://docs.docker.com/compose/) (v2.20+ recommended)

### 1. Initialize Environment Configuration
Copy the environment template:
```bash
cp .env.example .env
```
*(Optionally modify `.env` to customize passwords, ports, or JWT settings).*

### 2. Build and Launch the Stack
Build the production Docker images:
```bash
docker compose build
```

Start all services in detached mode:
```bash
docker compose up -d
```

### 3. Verify Service Health
Check the container status and health checks:
```bash
docker compose ps
```
All services (`mysql`, `backend`, `frontend`) will report `healthy`.

---

## Service Endpoints & Access

| Service | Host URL | Description | Health Check |
| :--- | :--- | :--- | :--- |
| **Frontend Application** | `http://localhost:3000` | Enterprise Management Portal (UI) | `GET http://localhost:3000/health` |
| **Backend REST API** | `http://localhost:8080/api` | Spring Boot REST API Service | `GET http://localhost:8080/api/health` |
| **Reverse Proxy API** | `http://localhost:3000/api` | Nginx reverse-proxied backend API | `GET http://localhost:3000/api/health` |
| **MySQL Database** | `localhost:3308` | MySQL 8.0 External Host Port | `mysqladmin ping` |

---

## Default Seeded Credentials

Upon the initial boot, the database is automatically seeded with essential roles, catalogs, and a system administrator account:

| Role | Username | Password | Access Scope |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin` | `Admin@12345` | Full administrative control, settings, user management, audit logs |

> [!IMPORTANT]
> Immediately change the default administrator password upon initial production deployment via the Profile or User Management settings.

---

## Environment Variables Configuration

Configure these parameters in your `.env` file:

### Database (MySQL)
| Variable | Default | Description |
| :--- | :--- | :--- |
| `DB_ROOT_PASSWORD` | *(required)* | MySQL `root` administrator password |
| `DB_NAME` | `stock_management_db` | Application database catalog |
| `DB_USERNAME` | `stock_user` | Application service database user |
| `DB_PASSWORD` | *(required)* | Application service user password |
| `MYSQL_PORT` | `3308` | Published host port for external database inspection |

### Backend Service (Spring Boot)
| Variable | Default | Description |
| :--- | :--- | :--- |
| `BACKEND_PORT` | `8080` | Published host port for direct backend API access |
| `DB_POOL_MAX_SIZE` | `15` | HikariCP maximum connection pool size |
| `JWT_SECRET` | *(256-bit hex/base64)* | Cryptographic HMAC secret key for JWT token signing |
| `JWT_EXPIRATION_MS` | `900000` (15m) | JWT Access Token expiration duration |
| `JWT_REFRESH_EXPIRATION_MS` | `604800000` (7d) | JWT Refresh Token expiration duration |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:3000` | Permitted browser origins for direct API access |

### Frontend Service (React + Nginx)
| Variable | Default | Description |
| :--- | :--- | :--- |
| `FRONTEND_PORT` | `3000` | Published host port for the web application UI |

---

## Common Operational Commands

### View Service Logs
Stream logs across all services:
```bash
docker compose logs -f
```

Stream logs for a specific service:
```bash
docker compose logs -f backend
docker compose logs -f frontend
docker compose logs -f mysql
```

### Stopping the Stack
Stop running containers without removing data:
```bash
docker compose stop
```

Stop and remove containers, networks:
```bash
docker compose down
```

Reset the entire database (removes persistent volume):
```bash
docker compose down -v
```

### Rebuilding After Code Changes
Rebuild and recreate modified containers:
```bash
docker compose build
docker compose up -d
```

---

## Troubleshooting Guide

### 1. Host Port Conflict (`address already in use`)
If port `3308`, `8080`, or `3000` is already in use by another application on your host machine:
1. Open `.env`.
2. Modify `MYSQL_PORT`, `BACKEND_PORT`, or `FRONTEND_PORT` to an available port (e.g. `FRONTEND_PORT=8081`).
3. Re-run `docker compose up -d`.

### 2. Backend Fails to Connect to Database
- Verify that the `mysql` service is in `healthy` state (`docker compose ps`).
- Check database logs with `docker compose logs mysql`.
- Ensure `DB_USERNAME` and `DB_PASSWORD` in `.env` match between MySQL and the backend.

### 3. Client Routing 404s on Refresh
- The Nginx configuration in [`frontend/nginx.conf`](file:///Users/mohamedishack/Desktop/Desktop/projects/stock-management-system/frontend/nginx.conf) is pre-configured with `try_files $uri $uri/ /index.html;` to properly handle client-side routing.
