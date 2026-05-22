# 🎬 StreamForge — Live Video Streaming Platform (PaaS)

> A production-inspired, self-hosted live streaming platform built with Node.js, NGINX-RTMP, FFmpeg, HLS, Redis, and Docker.  
> Push streams from OBS → automatically transcode to multi-bitrate HLS → watch in any browser.

[![CI](https://github.com/YOUR_USERNAME/streamforge/actions/workflows/ci.yml/badge.svg)](https://github.com/YOUR_USERNAME/streamforge/actions)
![Node](https://img.shields.io/badge/node-%3E%3D18-brightgreen)
![Docker](https://img.shields.io/badge/docker-compose-blue)
![License](https://img.shields.io/badge/license-MIT-green)

---

## ✨ Features

| Feature | Details |
|---|---|
| **RTMP Ingestion** | Accept streams from OBS / ffmpeg on `rtmp://host:1935/live/<key>` |
| **HLS Transcoding** | FFmpeg auto-converts RTMP → 720p / 480p / 360p HLS segments |
| **Adaptive Bitrate** | Master playlist `index.m3u8` lets the player pick quality automatically |
| **JWT Auth** | Register / login → receive Bearer token → create/manage streams |
| **Stream Keys** | Cryptographically random 64-hex-char keys per stream |
| **Redis State** | Stream status, viewer counts, active-stream index in Redis |
| **WebSocket Counts** | Real-time viewer count pushed to all watchers over WS |
| **REST API** | Full CRUD for users and streams |
| **Browser Player** | hls.js-powered frontend with live status and viewer counts |
| **Docker Compose** | One command to run the entire stack |
| **CI/CD** | GitHub Actions – test → build → push to GHCR |
| **Kubernetes** | Example K8s manifests in `docs/kubernetes.yaml` |

---

## 🏗 Architecture

```
┌──────────────────────────────────────────────────────────────────────┐
│                         Docker Network                               │
│                                                                      │
│  OBS / ffmpeg                                                        │
│       │  RTMP :1935                                                  │
│       ▼                                                              │
│  ┌─────────────────┐    exec_push (FFmpeg)    ┌─────────────────┐   │
│  │   NGINX RTMP    │ ──────────────────────► │   /tmp/hls/     │   │
│  │  (port 1935)    │                          │  <key>/720p.m3u8│   │
│  │  (port 8080)    │ ◄── HLS GET ─────────── │  <key>/480p.m3u8│   │
│  └────────┬────────┘                          └────────┬────────┘   │
│           │ on_publish / on_done callbacks             │ (volume)   │
│           ▼                                            │            │
│  ┌─────────────────┐                                   │            │
│  │  Node.js API    │ ◄─────────────────────────────────┘            │
│  │  Express :3000  │                                                │
│  │  WS /ws         │ ◄──────────── WebSocket ─────► Browser        │
│  └────────┬────────┘                                                │
│           │                                                          │
│           ▼                                                          │
│  ┌─────────────────┐                                                │
│  │     Redis       │  stream state, viewer counts                   │
│  │   :6379         │                                                │
│  └─────────────────┘                                                │
│                                                                      │
│  ┌─────────────────┐                                                │
│  │  NGINX Static   │  Serves frontend on :80                        │
│  │  frontend :80   │  Proxies /api/ → backend:3000                  │
│  └─────────────────┘                                                │
└──────────────────────────────────────────────────────────────────────┘
```

---

## 📁 Project Structure

```
streamforge/
├── backend/
│   ├── src/
│   │   ├── app.js                  # Express setup
│   │   ├── index.js                # Entry point / bootstrap
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── streamController.js
│   │   │   └── internalController.js
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   ├── streamRoutes.js
│   │   │   └── internalRoutes.js
│   │   ├── middleware/
│   │   │   ├── authMiddleware.js
│   │   │   ├── errorMiddleware.js
│   │   │   └── validateMiddleware.js
│   │   ├── models/
│   │   │   ├── userModel.js        # In-memory (swap for Mongo/PG)
│   │   │   └── streamModel.js      # Redis-backed
│   │   ├── services/
│   │   │   └── wsService.js        # WebSocket viewer counts
│   │   ├── config/
│   │   │   └── redis.js
│   │   └── utils/
│   │       └── logger.js
│   ├── Dockerfile
│   └── package.json
├── nginx/
│   ├── nginx.conf                  # RTMP + HLS config
│   └── Dockerfile                  # Builds nginx from source w/ RTMP module
├── frontend/
│   └── index.html                  # SPA – hls.js player + dashboard
├── docker/
│   └── frontend-nginx.conf         # Static server + API proxy
├── docs/
│   ├── ffmpeg-reference.sh         # Test stream commands
│   └── kubernetes.yaml             # K8s deployment manifests
├── streams/
│   └── hls/                        # Local HLS output (gitignored)
├── .github/
│   └── workflows/ci.yml            # GitHub Actions
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## 🚀 Quick Start

### Prerequisites

- [Docker](https://docs.docker.com/get-docker/) + [Docker Compose](https://docs.docker.com/compose/install/)
- [OBS Studio](https://obsproject.com/) or `ffmpeg` (for testing)

### 1. Clone & configure

```bash
git clone https://github.com/YOUR_USERNAME/streamforge.git
cd streamforge

cp .env.example .env
# Open .env and set JWT_SECRET to a strong random string
```

### 2. Start the stack

```bash
docker compose up --build
```

This starts four containers:

| Service | Port | Purpose |
|---|---|---|
| `nginx-rtmp` | 1935 (RTMP), 8080 (HLS) | Ingest & serve streams |
| `backend` | 3000 | REST API + WebSocket |
| `redis` | 6379 | State store |
| `frontend` | 80 | Web player + dashboard |

### 3. Register & create a stream

```bash
# Register
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@example.com","password":"password123"}'

# Login → save the token
TOKEN=$(curl -s -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@example.com","password":"password123"}' \
  | python3 -c "import sys,json; print(json.load(sys.stdin)['token'])")

# Create a stream
curl -X POST http://localhost:3000/api/v1/streams \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"My first stream"}'
```

The response includes:
```json
{
  "stream": { "streamKey": "abc123...", "status": "offline", ... },
  "rtmpUrl": "rtmp://localhost:1935/live/abc123...",
  "hlsUrl":  "http://localhost:8080/hls/abc123.../index.m3u8"
}
```

### 4. Go live

**Option A – OBS Studio:**

1. Open OBS → Settings → Stream
2. Set **Service** to `Custom...`
3. Set **Server** to `rtmp://localhost:1935/live`
4. Set **Stream Key** to your stream key from step 3
5. Click **Start Streaming**

**Option B – FFmpeg test stream (no OBS needed):**

```bash
ffmpeg \
  -re \
  -f lavfi -i "testsrc=size=1280x720:rate=30" \
  -f lavfi -i "sine=frequency=440:sample_rate=44100" \
  -c:v libx264 -preset veryfast -tune zerolatency \
  -b:v 2500k -c:a aac -b:a 128k \
  -f flv \
  rtmp://localhost:1935/live/YOUR_STREAM_KEY
```

### 5. Watch

Open [http://localhost](http://localhost), paste your stream key in the player, and click **Play**.

Or use any HLS player:
```
http://localhost:8080/hls/YOUR_STREAM_KEY/index.m3u8
```

---

## 📡 API Reference

### Auth

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/v1/auth/register` | – | Create account |
| POST | `/api/v1/auth/login` | – | Get JWT token |
| GET  | `/api/v1/auth/me` | Bearer | Current user |

### Streams

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST   | `/api/v1/streams` | Bearer | Create stream + get key |
| GET    | `/api/v1/streams` | Bearer | My streams |
| GET    | `/api/v1/streams/active` | – | All live streams |
| GET    | `/api/v1/streams/:key` | – | Stream status |
| DELETE | `/api/v1/streams/:key` | Bearer | Delete stream |

### Health

```bash
curl http://localhost:3000/health
# {"status":"ok","uptime":123.4,"ts":"2024-01-01T00:00:00.000Z"}
```

### WebSocket

```javascript
const ws = new WebSocket('ws://localhost:3000/ws?streamKey=<key>');
ws.onmessage = (e) => {
  const msg = JSON.parse(e.data);
  // { type: 'viewerCount', streamKey: '...', count: 5 }
  // { type: 'init', streamKey: '...', status: 'live', viewerCount: 3 }
};
```

---

## 🧪 Testing

```bash
# Run backend unit tests
cd backend && npm test

# Health check
curl http://localhost:3000/health

# Check NGINX RTMP stat page
curl http://localhost:8080/stat

# List active streams
curl http://localhost:3000/api/v1/streams/active
```

---

## 🐳 Docker Commands

```bash
# Start
docker compose up -d

# View logs
docker compose logs -f

# Rebuild after code changes
docker compose up --build backend

# Stop everything
docker compose down

# Stop + remove volumes (wipes Redis + HLS data)
docker compose down -v

# Shell into backend
docker compose exec backend sh

# Shell into NGINX RTMP
docker compose exec nginx-rtmp sh
```

---

## ☸️ Kubernetes Deployment

```bash
# Apply manifests
kubectl apply -f docs/kubernetes.yaml

# Check pods
kubectl get pods -n livestream

# Get LoadBalancer IPs
kubectl get svc -n livestream
```

> ⚠️ Update image tags and secrets in `docs/kubernetes.yaml` before deploying.

---

## 🛣 Future Improvements

- [ ] PostgreSQL / MongoDB for persistent user/stream storage
- [ ] DVR recording (save streams as MP4)
- [ ] Stream thumbnails via periodic FFmpeg snapshots
- [ ] Chat via WebSocket rooms
- [ ] Viewer authentication (private streams)
- [ ] CDN integration (CloudFront / Cloudflare) for HLS delivery
- [ ] SRS (Simple Realtime Server) for multi-node RTMP ingestion
- [ ] Prometheus + Grafana metrics
- [ ] Admin dashboard with stream analytics

