# Deployment Guide

This guide covers multiple deployment options for the Salesforce MCP project.

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Docker Compose Deployment (Recommended)](#docker-compose-deployment-recommended)
3. [Individual Docker Deployment](#individual-docker-deployment)
4. [Heroku Deployment](#heroku-deployment)
5. [Manual Deployment](#manual-deployment)
6. [Environment Variables](#environment-variables)
7. [Post-Deployment Configuration](#post-deployment-configuration)

---

## Prerequisites

Before deploying, ensure you have:

- **Node.js 18+** installed (for local/manual deployment)
- **Docker** and **Docker Compose** installed (for containerized deployment)
- **Salesforce CLI** installed and authenticated
- **Google AI API Key** (optional, for LLM chat features)
  - Get it free from: https://aistudio.google.com/app/apikey

### Verify Salesforce CLI Setup

```bash
# Check if Salesforce CLI is installed
sf --version

# List authenticated orgs
sf org list

# If no orgs, authenticate:
sf org login web
```

---

## Docker Compose Deployment (Recommended)

This is the easiest way to deploy both frontend and backend together.

### Step 1: Create Docker Compose File

Create a `docker-compose.yml` file in the project root:

```yaml
version: '3.8'

services:
  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    container_name: salesforce-mcp-backend
    ports:
      - "3000:3000"
    environment:
      - PORT=3000
      - GOOGLE_AI_API_KEY=${GOOGLE_AI_API_KEY}
      - NODE_ENV=production
    volumes:
      # Mount Salesforce CLI config directory
      - ~/.sf:/root/.sf:ro
      # Mount local directory if you need to deploy/retrieve metadata
      - ./force-app:/app/force-app:ro
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "node", "-e", "require('http').get('http://localhost:3000/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"]
      interval: 30s
      timeout: 3s
      retries: 3
      start_period: 5s

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    container_name: salesforce-mcp-frontend
    ports:
      - "80:80"
    depends_on:
      - backend
    restart: unless-stopped
    environment:
      - VITE_API_BASE=http://localhost:3000
```

### Step 2: Create Environment File

Create a `.env` file in the project root:

```bash
GOOGLE_AI_API_KEY=your_google_ai_api_key_here
```

### Step 3: Update Frontend Nginx Config

The nginx config expects the backend service. Update `frontend/nginx.conf`:

```nginx
# Change this line:
proxy_pass http://backend:3000;

# To match your deployment:
# For Docker Compose (default):
proxy_pass http://backend:3000;

# For production with external backend:
# proxy_pass http://your-backend-domain.com:3000;
```

### Step 4: Build and Run

```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down

# Rebuild after code changes
docker-compose up -d --build
```

### Step 5: Access the Application

- **Frontend**: http://localhost
- **Backend API**: http://localhost:3000
- **Health Check**: http://localhost:3000/health

---

## Individual Docker Deployment

Deploy frontend and backend as separate containers.

### Backend Deployment

```bash
cd backend

# Build the image
docker build -t salesforce-mcp-backend .

# Run the container
docker run -d \
  --name salesforce-mcp-backend \
  -p 3000:3000 \
  -e GOOGLE_AI_API_KEY=your_key_here \
  -e PORT=3000 \
  -v ~/.sf:/root/.sf:ro \
  salesforce-mcp-backend

# View logs
docker logs -f salesforce-mcp-backend
```

### Frontend Deployment

**Important**: Update `frontend/nginx.conf` to point to your backend URL before building.

```bash
cd frontend

# Build the image
docker build -t salesforce-mcp-frontend .

# Run the container
docker run -d \
  --name salesforce-mcp-frontend \
  -p 80:80 \
  salesforce-mcp-frontend

# View logs
docker logs -f salesforce-mcp-frontend
```

---

## Heroku Deployment

The backend has a `Procfile` for Heroku deployment.

### Backend on Heroku

```bash
cd backend

# Login to Heroku
heroku login

# Create a new app
heroku create your-app-name

# Set environment variables
heroku config:set GOOGLE_AI_API_KEY=your_key_here
heroku config:set NODE_ENV=production

# Deploy
git init
git add .
git commit -m "Initial commit"
git push heroku main

# View logs
heroku logs --tail
```

**Note**: Heroku doesn't support Salesforce CLI installation by default. You'll need to:
1. Use a buildpack that installs Salesforce CLI, or
2. Use a custom Dockerfile (Heroku Container Registry), or
3. Use an alternative deployment method

### Frontend on Heroku

For the frontend, you can use Heroku with a Node.js buildpack:

```bash
cd frontend

# Create a simple server.js for Heroku
# (See "Manual Deployment" section for server setup)

# Create Heroku app
heroku create your-frontend-app-name

# Set buildpack
heroku buildpacks:set heroku/nodejs

# Deploy
git init
git add .
git commit -m "Initial commit"
git push heroku main
```

---

## Manual Deployment

Deploy without Docker on a server with Node.js installed.

### Backend Setup

```bash
cd backend

# Install dependencies
npm install --production

# Create .env file
cat > .env << EOF
PORT=3000
GOOGLE_AI_API_KEY=your_key_here
NODE_ENV=production
EOF

# Start with PM2 (recommended for production)
npm install -g pm2
pm2 start server.js --name salesforce-mcp-backend
pm2 save
pm2 startup  # Follow instructions to enable auto-start on boot

# Or use systemd service
sudo nano /etc/systemd/system/salesforce-mcp-backend.service
```

**Systemd Service File** (`/etc/systemd/system/salesforce-mcp-backend.service`):

```ini
[Unit]
Description=Salesforce MCP Backend
After=network.target

[Service]
Type=simple
User=your-user
WorkingDirectory=/path/to/backend
Environment="NODE_ENV=production"
Environment="PORT=3000"
Environment="GOOGLE_AI_API_KEY=your_key_here"
ExecStart=/usr/bin/node server.js
Restart=always

[Install]
WantedBy=multi-user.target
```

Enable and start:
```bash
sudo systemctl enable salesforce-mcp-backend
sudo systemctl start salesforce-mcp-backend
```

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Build for production
npm run build

# Option 1: Serve with a simple Node.js server
npm install -g serve
serve -s dist -l 80

# Option 2: Use nginx (recommended)
sudo cp -r dist/* /var/www/html/
sudo cp nginx.conf /etc/nginx/sites-available/salesforce-mcp
sudo ln -s /etc/nginx/sites-available/salesforce-mcp /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

**Update nginx.conf** for production:
- Change `proxy_pass http://backend:3000;` to your backend URL
- Update `server_name` with your domain
- Configure SSL certificates for HTTPS

---

## Environment Variables

### Backend Environment Variables

| Variable | Required | Description | Default |
|----------|----------|-------------|---------|
| `PORT` | No | Server port | `3000` |
| `GOOGLE_AI_API_KEY` | No* | Google AI API key for LLM features | - |
| `NODE_ENV` | No | Environment mode | `development` |

*Required for LLM chat features, but the app will work with pattern matching fallback without it.

### Frontend Environment Variables

| Variable | Required | Description | Default |
|----------|----------|-------------|---------|
| `VITE_API_BASE` | No | Backend API URL | `http://localhost:3000` |

**Note**: For production builds, set `VITE_API_BASE` before building:
```bash
export VITE_API_BASE=https://your-backend-domain.com
npm run build
```

---

## Post-Deployment Configuration

### 1. Verify Backend Health

```bash
curl http://your-backend-url:3000/health
```

Expected response:
```json
{
  "status": "ok",
  "timestamp": "2025-01-XX..."
}
```

### 2. Test API Endpoints

```bash
# List orgs
curl http://your-backend-url:3000/api/orgs

# Test chat
curl -X POST http://your-backend-url:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "List all my Salesforce orgs"}'
```

### 3. Configure CORS (if needed)

If frontend and backend are on different domains, update `backend/server.js`:

```javascript
app.use(cors({
  origin: 'https://your-frontend-domain.com',
  credentials: true
}));
```

### 4. Set Up Reverse Proxy (Production)

For production, use nginx as a reverse proxy:

```nginx
server {
    listen 80;
    server_name api.yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### 5. Enable HTTPS

Use Let's Encrypt with Certbot:

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com -d api.yourdomain.com
```

### 6. Monitor Logs

```bash
# Docker
docker-compose logs -f

# PM2
pm2 logs salesforce-mcp-backend

# Systemd
sudo journalctl -u salesforce-mcp-backend -f
```

---

## Troubleshooting

### Backend Issues

**"Salesforce CLI not found"**
- Ensure Salesforce CLI is installed in the container/server
- For Docker: Add Salesforce CLI installation to Dockerfile
- For manual: Install via npm: `npm install -g @salesforce/cli`

**"No orgs found"**
- Run `sf org list` to verify authentication
- For Docker: Mount `~/.sf` directory as volume
- Re-authenticate: `sf org login web`

**"Port already in use"**
- Change PORT in environment variables
- Or kill the process: `lsof -ti:3000 | xargs kill`

### Frontend Issues

**"Cannot connect to backend"**
- Verify backend is running: `curl http://backend-url/health`
- Check CORS settings
- Verify `VITE_API_BASE` is set correctly
- Check nginx proxy configuration

**"404 on page refresh" (SPA routing)**
- Ensure nginx config has: `try_files $uri $uri/ /index.html;`

### Docker Issues

**"Cannot connect to backend service"**
- For Docker Compose: Ensure services are in the same network
- Check service names match in nginx.conf
- Verify `depends_on` is set correctly

**"Permission denied"**
- Check file permissions
- Ensure volumes are mounted correctly
- Run with appropriate user permissions

---

## Security Considerations

⚠️ **Important for Production:**

1. **Add Authentication**: Implement API keys or OAuth
2. **Use HTTPS**: Always use SSL/TLS in production
3. **Rate Limiting**: Add rate limiting to prevent abuse
4. **Input Validation**: Validate all user inputs
5. **Environment Variables**: Never commit `.env` files
6. **Firewall**: Restrict access to necessary ports only
7. **Regular Updates**: Keep dependencies updated
8. **Monitoring**: Set up logging and monitoring
9. **Backup**: Regular backups of Salesforce CLI config

---

## Quick Start Commands

### Docker Compose (Recommended)
```bash
# Start
docker-compose up -d

# Stop
docker-compose down

# Rebuild
docker-compose up -d --build

# Logs
docker-compose logs -f
```

### Manual Deployment
```bash
# Backend
cd backend && npm install && npm start

# Frontend (dev)
cd frontend && npm install && npm run dev

# Frontend (production)
cd frontend && npm install && npm run build && serve -s dist
```

---

## Support

For issues or questions:
- Check the README files in `backend/` and `frontend/`
- Review error logs
- Verify Salesforce CLI authentication
- Check environment variables

