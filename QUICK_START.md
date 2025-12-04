# Quick Start Deployment Guide

## 🚀 Fastest Way to Deploy (Docker Compose)

### Prerequisites
- Docker and Docker Compose installed
- Salesforce CLI authenticated on your host machine (`sf org list` should work)
- (Optional) Google AI API key for LLM features

### Steps

1. **Create environment file:**
   ```bash
   echo "GOOGLE_AI_API_KEY=your_key_here" > .env
   ```
   > Get free API key from: https://aistudio.google.com/app/apikey

2. **Start everything:**
   ```bash
   docker-compose up -d
   ```

3. **Access the application:**
   - Frontend: http://localhost
   - Backend API: http://localhost:3000
   - Health Check: http://localhost:3000/health

4. **View logs:**
   ```bash
   docker-compose logs -f
   ```

5. **Stop:**
   ```bash
   docker-compose down
   ```

## 📋 Manual Deployment

### Backend
```bash
cd backend
npm install
echo "GOOGLE_AI_API_KEY=your_key" > .env
npm start
```

### Frontend (Development)
```bash
cd frontend
npm install
npm run dev
```

### Frontend (Production)
```bash
cd frontend
npm install
VITE_API_BASE=http://localhost:3000 npm run build
npm install -g serve
serve -s dist -l 80
```

## ⚠️ Important Notes

1. **Salesforce CLI**: Must be installed and authenticated on the host machine
   - For Docker: Your `~/.sf` directory is mounted into the container
   - Run `sf org login web` if you haven't authenticated

2. **Environment Variables**: 
   - Backend needs `GOOGLE_AI_API_KEY` (optional, but recommended)
   - Frontend needs `VITE_API_BASE` set before building (for production)

3. **Ports**:
   - Backend: 3000
   - Frontend: 80 (or 5173 in dev mode)

## 🔧 Troubleshooting

**Backend can't find Salesforce CLI:**
- Ensure Salesforce CLI is installed: `npm install -g @salesforce/cli`
- Verify authentication: `sf org list`

**Frontend can't connect to backend:**
- Check backend is running: `curl http://localhost:3000/health`
- Verify `VITE_API_BASE` matches your backend URL

**Docker issues:**
- Rebuild containers: `docker-compose up -d --build`
- Check logs: `docker-compose logs -f`

For detailed deployment instructions, see [DEPLOYMENT.md](./DEPLOYMENT.md)

