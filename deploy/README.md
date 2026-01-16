# Quartz Control Center - Deployment Guide

## Overview

This directory contains deployment configurations for running Quartz Control Center on Kubernetes and OpenShift. The application runs as a **single pod** containing:

- **API Server** (Express.js) - Port 3001
- **Web Application** (Next.js) - Port 3000
- **SQLite Database** - Persisted via PVC at `/data`

## Architecture

```
┌─────────────────────────────────────────────────┐
│              Quartz Control Center              │
│                   (Single Pod)                  │
├─────────────────────────────────────────────────┤
│  ┌───────────────┐     ┌───────────────────┐   │
│  │   Next.js     │     │    Express API    │   │
│  │   (Port 3000) │────▶│    (Port 3001)    │   │
│  └───────────────┘     └─────────┬─────────┘   │
│                                  │              │
│                          ┌───────▼───────┐     │
│                          │    SQLite     │     │
│                          │   (/data)     │     │
│                          └───────────────┘     │
│                                  │              │
└──────────────────────────────────│──────────────┘
                                   │
                           ┌───────▼───────┐
                           │     PVC       │
                           │   (1Gi)       │
                           └───────────────┘
```

## Quick Start

### Kubernetes

```bash
# Create namespace and deploy
kubectl apply -f kubernetes/deployment.yaml

# Verify deployment
kubectl -n quartz-control-center get pods
kubectl -n quartz-control-center get svc

# Access via port-forward (for testing)
kubectl -n quartz-control-center port-forward svc/quartz-control-center 3000:80
```

### OpenShift

```bash
# Create namespace and deploy
oc apply -f openshift/deployment.yaml

# Start build (if using BuildConfig)
oc -n quartz-control-center start-build quartz-control-center

# Monitor build
oc -n quartz-control-center logs -f bc/quartz-control-center

# Get route URL
oc -n quartz-control-center get route
```

## Configuration

### Required Configuration

Before deploying, update the following:

1. **Secret**: Change `jwt-secret` in the Secret resource
   ```yaml
   stringData:
     jwt-secret: "your-secure-random-string"
   ```

2. **Domain**: Update the Ingress/Route host
   ```yaml
   # Kubernetes Ingress
   host: quartz.your-domain.com
   
   # OpenShift Route
   host: quartz.apps.your-cluster.com
   ```

3. **Image**: Set your container registry
   ```yaml
   image: your-registry/quartz-control-center:latest
   ```

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `JWT_SECRET` | (required) | Secret key for JWT signing |
| `DATA_DIR` | `/data` | SQLite database directory |
| `API_PORT` | `3001` | API server port |
| `WEB_PORT` | `3000` | Web server port |
| `CORS_ORIGIN` | `http://localhost:3000` | CORS allowed origin |
| `NODE_ENV` | `production` | Node environment |

## Building the Image

### Local Build

```bash
# From project root
docker build -t quartz-control-center:latest .

# Push to registry
docker tag quartz-control-center:latest your-registry/quartz-control-center:latest
docker push your-registry/quartz-control-center:latest
```

### OpenShift Build

OpenShift can build directly from Git using the included BuildConfig:

```bash
# Start build from source
oc start-build quartz-control-center --from-dir=. --follow
```

## Persistence

The SQLite database is stored in a **PersistentVolumeClaim** (PVC):

- **Size**: 1Gi (adjustable)
- **Access Mode**: ReadWriteOnce
- **Mount Path**: `/data`

> ⚠️ **Important**: The deployment uses `Recreate` strategy to ensure only one pod accesses the SQLite database at a time.

## Scaling

Due to SQLite limitations, this deployment is designed for **single replica** operation. For high availability:

1. Consider using PostgreSQL instead of SQLite for user data
2. Deploy API and Web as separate scaled deployments
3. Use external database for session/user management

## Troubleshooting

### Check logs
```bash
# Kubernetes
kubectl -n quartz-control-center logs deployment/quartz-control-center

# OpenShift
oc -n quartz-control-center logs dc/quartz-control-center
```

### Check PVC status
```bash
kubectl -n quartz-control-center get pvc
kubectl -n quartz-control-center describe pvc quartz-data-pvc
```

### Health check
```bash
# Port forward and check health
kubectl -n quartz-control-center port-forward svc/quartz-control-center 3001:3001
curl http://localhost:3001/api/health
```
