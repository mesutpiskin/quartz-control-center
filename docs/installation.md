# Installation Guide

This guide covers all deployment options for Quartz Control Center, from local development to enterprise Kubernetes clusters.

---

## Table of Contents

- [Quick Start (Local Development)](#quick-start-local-development)
- [Docker Compose](#docker-compose)
- [Kubernetes](#kubernetes)
- [OpenShift](#openshift)
- [Google Cloud Platform](#google-cloud-platform)
- [AWS (EC2 / EKS)](#aws-ec2--eks)
- [Azure (AKS)](#azure-aks)
- [VPS / Bare Metal Server](#vps--bare-metal-server)
- [Configuration Reference](#configuration-reference)

---

## Quick Start (Local Development)

For developers who want to run the application locally.

### Prerequisites
- Node.js 18+ 
- npm 9+

### Steps

```bash
# Clone the repository
git clone https://github.com/mesutpiskin/quartz-control-center.git
cd quartz-control-center

# Install dependencies
npm install

# Start development server
npm run dev
```

Access the application:
- **Web UI**: http://localhost:3000
- **API**: http://localhost:3001

---

## Docker Compose

Ideal for single-server deployments and testing.

### Prerequisites
- Docker 20+
- Docker Compose v2+

### Steps

```bash
# Clone and start
git clone https://github.com/mesutpiskin/quartz-control-center.git
cd quartz-control-center

# Start all services
docker-compose up -d

# View logs
docker-compose logs -f
```

### Custom Configuration

Create a `.env` file in the project root:

```env
JWT_SECRET=your-secure-secret-key
CORS_ORIGIN=https://your-domain.com
```

Then restart:
```bash
docker-compose down && docker-compose up -d
```

---

## Kubernetes

For production deployments on any Kubernetes cluster.

### Prerequisites
- Kubernetes 1.24+
- kubectl configured
- Persistent storage provisioner

### Steps

```bash
# Apply all resources
kubectl apply -f deploy/kubernetes/deployment.yaml

# Verify deployment
kubectl -n quartz-control-center get all

# Check PVC is bound
kubectl -n quartz-control-center get pvc
```

### Access

```bash
# Port forward for testing
kubectl -n quartz-control-center port-forward svc/quartz-control-center 3000:80

# Or update Ingress host and apply
# Edit deploy/kubernetes/deployment.yaml -> Ingress -> host
kubectl apply -f deploy/kubernetes/deployment.yaml
```

### Configuration

1. **Update JWT Secret**:
   ```bash
   kubectl -n quartz-control-center create secret generic quartz-secrets \
     --from-literal=jwt-secret='your-production-secret' \
     --dry-run=client -o yaml | kubectl apply -f -
   ```

2. **Update Ingress Domain**:
   Edit `deploy/kubernetes/deployment.yaml` and change:
   ```yaml
   host: quartz.your-domain.com
   ```

---

## OpenShift

For Red Hat OpenShift Container Platform deployments.

### Prerequisites
- OpenShift 4.x
- `oc` CLI configured
- Cluster admin access (for initial setup)

### Steps

```bash
# Login to OpenShift
oc login --server=https://api.your-cluster.com:6443

# Apply deployment config
oc apply -f deploy/openshift/deployment.yaml

# Start build from source
oc -n quartz-control-center start-build quartz-control-center --follow

# Get route URL
oc -n quartz-control-center get route
```

### Using Container Registry

If you prefer to use a pre-built image:

```bash
# Pull and tag image
docker pull ghcr.io/mesutpiskin/quartz-control-center:latest
docker tag ghcr.io/mesutpiskin/quartz-control-center:latest \
  image-registry.openshift-image-registry.svc:5000/quartz-control-center/quartz-control-center:latest

# Push to internal registry
docker push image-registry.openshift-image-registry.svc:5000/quartz-control-center/quartz-control-center:latest
```

### Configuration

1. **Update Route Domain**:
   ```bash
   oc -n quartz-control-center patch route quartz-control-center \
     -p '{"spec":{"host":"quartz.apps.your-cluster.com"}}'
   ```

2. **Update Secret**:
   ```bash
   oc -n quartz-control-center create secret generic quartz-secrets \
     --from-literal=jwt-secret='your-production-secret' \
     --dry-run=client -o yaml | oc apply -f -
   ```

---

## Google Cloud Platform

### Option 1: Google Kubernetes Engine (GKE)

```bash
# Create GKE cluster
gcloud container clusters create quartz-cluster \
  --zone us-central1-a \
  --num-nodes 2 \
  --machine-type e2-standard-2

# Get credentials
gcloud container clusters get-credentials quartz-cluster --zone us-central1-a

# Deploy
kubectl apply -f deploy/kubernetes/deployment.yaml
```

### Option 2: Cloud Run

```bash
# Build and push to GCR
gcloud builds submit --tag gcr.io/YOUR_PROJECT/quartz-control-center

# Deploy to Cloud Run
gcloud run deploy quartz-control-center \
  --image gcr.io/YOUR_PROJECT/quartz-control-center \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars "JWT_SECRET=your-secret,DATA_DIR=/data" \
  --port 3000
```

> ⚠️ **Note**: Cloud Run doesn't support persistent volumes. Use Cloud SQL or Firestore for production user data.

### Option 3: Compute Engine (VM)

```bash
# Create VM
gcloud compute instances create quartz-server \
  --zone us-central1-a \
  --machine-type e2-medium \
  --image-family ubuntu-2204-lts \
  --image-project ubuntu-os-cloud

# SSH and install Docker
gcloud compute ssh quartz-server --zone us-central1-a
# Then follow VPS instructions below
```

---

## AWS (EC2 / EKS)

### Option 1: Amazon EKS

```bash
# Create EKS cluster
eksctl create cluster \
  --name quartz-cluster \
  --region us-east-1 \
  --node-type t3.medium \
  --nodes 2

# Deploy
kubectl apply -f deploy/kubernetes/deployment.yaml
```

### Option 2: EC2 Instance

```bash
# Launch EC2 instance (Amazon Linux 2)
# Then SSH and run:
sudo yum update -y
sudo yum install -y docker git
sudo systemctl start docker
sudo usermod -a -G docker ec2-user

# Clone and deploy
git clone https://github.com/mesutpiskin/quartz-control-center.git
cd quartz-control-center
docker-compose up -d
```

### Option 3: AWS App Runner

```bash
# Create App Runner service via AWS Console or CLI
aws apprunner create-service \
  --service-name quartz-control-center \
  --source-configuration '{
    "ImageRepository": {
      "ImageIdentifier": "ghcr.io/mesutpiskin/quartz-control-center:latest",
      "ImageRepositoryType": "ECR_PUBLIC",
      "ImageConfiguration": {
        "Port": "3000",
        "RuntimeEnvironmentVariables": {
          "JWT_SECRET": "your-secret"
        }
      }
    }
  }'
```

---

## Azure (AKS)

### Option 1: Azure Kubernetes Service

```bash
# Create AKS cluster
az aks create \
  --resource-group myResourceGroup \
  --name quartz-cluster \
  --node-count 2 \
  --generate-ssh-keys

# Get credentials
az aks get-credentials --resource-group myResourceGroup --name quartz-cluster

# Deploy
kubectl apply -f deploy/kubernetes/deployment.yaml
```

### Option 2: Azure Container Instances

```bash
# Create container instance
az container create \
  --resource-group myResourceGroup \
  --name quartz-control-center \
  --image ghcr.io/mesutpiskin/quartz-control-center:latest \
  --dns-name-label quartz-demo \
  --ports 3000 3001 \
  --environment-variables JWT_SECRET=your-secret DATA_DIR=/data
```

---

## VPS / Bare Metal Server

For traditional server deployments (DigitalOcean, Linode, Hetzner, etc.)

### Prerequisites
- Ubuntu 22.04+ or similar Linux
- 1 GB RAM minimum
- 10 GB disk space

### Installation Steps

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
newgrp docker

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Clone repository
git clone https://github.com/mesutpiskin/quartz-control-center.git
cd quartz-control-center

# Configure environment
cat > .env << EOF
JWT_SECRET=$(openssl rand -base64 32)
CORS_ORIGIN=https://your-domain.com
NODE_ENV=production
EOF

# Start services
docker-compose up -d

# Enable auto-restart on boot
docker update --restart unless-stopped $(docker ps -q)
```

### Nginx Reverse Proxy (Optional)

```bash
# Install Nginx
sudo apt install -y nginx

# Create config
sudo tee /etc/nginx/sites-available/quartz << EOF
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_cache_bypass \$http_upgrade;
    }

    location /api {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
    }
}
EOF

# Enable site
sudo ln -s /etc/nginx/sites-available/quartz /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx

# Add SSL with Certbot
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

---

## Configuration Reference

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `JWT_SECRET` | *required* | Secret key for JWT token signing |
| `DATA_DIR` | `/data` | SQLite database directory path |
| `API_PORT` | `3001` | API server port |
| `WEB_PORT` | `3000` | Web server port |
| `CORS_ORIGIN` | `http://localhost:3000` | Allowed CORS origin |
| `NODE_ENV` | `development` | Node environment |

### Resource Requirements

| Resource | Minimum | Recommended |
|----------|---------|-------------|
| CPU | 0.5 cores | 1 core |
| Memory | 512 MB | 1 GB |
| Disk | 1 GB | 5 GB |

### Ports

| Port | Service | Protocol |
|------|---------|----------|
| 3000 | Web UI | HTTP |
| 3001 | API | HTTP |

---

## Troubleshooting

### Common Issues

**Container won't start**
```bash
docker logs quartz-control-center
# Check for port conflicts or missing environment variables
```

**Database errors**
```bash
# Ensure DATA_DIR has proper permissions
ls -la /data
chmod 755 /data
chown 1000:1000 /data
```

**Connection timeout**
```bash
# Check firewall rules
sudo ufw status
sudo ufw allow 3000/tcp
sudo ufw allow 3001/tcp
```

### Getting Help

- [GitHub Issues](https://github.com/mesutpiskin/quartz-control-center/issues)
- [Documentation](https://github.com/mesutpiskin/quartz-control-center/tree/main/docs)
