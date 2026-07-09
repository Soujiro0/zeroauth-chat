# Changelog

All notable changes to **ZeroAuth Chat** (`zeroauth-chat`) will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.2.0] - 2026-07-09

### Added
- **Multi-Stage Docker Containerization**: Production-ready Dockerfile (`docker/Dockerfile`) running Node 22 (`bookworm-slim`), built-in `ffmpeg` for media conversions, non-root execution (`USER node`), and standalone client build integration (`cd client && npm run build`).
- **High-Performance Nginx Reverse Proxy**: Production Nginx configuration (`docker/nginx.conf`) with real-time WebSocket connection upgrades (`/socket.io/`), `50M` client upload size limits (`client_max_body_size`), and static asset gzip compression (`proxy_buffering off`).
- **Decoupled Database & Auto-Initializing Schema**: Decoupled MySQL configuration (`docker-compose.yml`) reading connection parameters directly from `.env` (`${DB_HOST:-host.docker.internal}`), paired with self-initializing database schema checks (`config/db.js` and `migrations/init.sql`) that auto-create tables and indexes (`idx_room_id`, `uk_message_user`) upon connection.
- **Render Blueprint Cloud Deployment**: Added `render.yml` deployment specification for containerized hosting with persistent disk storage (`uploads-disk`) and secure decoupled database variable prompts (`sync: false`).

### Changed
- **Decoupled Docker Compose Architecture**: Removed the containerized `mysql:8.0` image from `docker-compose.yml` so the Express/Socket.io backend connects directly to any external or host-managed MySQL instance without container dependencies.
- **CI/CD Node.js Runner Matrix**: Updated GitHub Actions test matrix (`.github/workflows/tests.yml`) to Node.js `22.x` LTS to eliminate Node 20 deprecation runner warnings.

### Fixed
- **GitHub Actions Dependency Caching**: Unignored `package-lock.json` and `client/package-lock.json` from `.gitignore` and configured explicit `cache-dependency-path` in `.github/workflows/ci-release.yml` and `.github/workflows/tests.yml` to prevent `Dependencies lock file is not found` errors.

## [1.0.0] - 2026-07-09

### Added
- **Zero-Registration & Ephemeral Device Identity**: Instant connection using device-bound UUIDs and generated short tags (`#1A2B`) without requiring user accounts or passwords.
- **Multi-Room Channel Grids**: Public live channels (e.g. `#Global`, custom topic rooms) with real-time room user lists and active member count tracking.
- **Instant Direct Messaging (1-Click DMs)**: Private isolated peer-to-peer chat rooms initialized dynamically (`dm_uuidA_uuidB`) from the online user list or room grid.
- **WebRTC Voice & Video Calling**: Built-in peer-to-peer signaling for instant live audio and video calls directly inside active direct message sessions.
- **Rich Media & File Sharing**: Multi-format media sharing via Multer and Sharp with server-side image compression and dedicated endpoints for image, audio (`/upload-audio`), and video (`/upload-video`).
- **7-Day Automatic Message Pruning Policy**: Automatic scheduled cleanup (`pruneOldDMs`) running on server initialization and every 24 hours to delete direct messages older than 7 days, guaranteeing zero data retention and privacy by design.
- **Comprehensive Automated Test Suite**: Full Jest unit and integration tests (`tests/unit/userState.test.js` and `tests/integration/server.test.js`) verifying in-memory session mapping, real-time Socket.io handshakes (`register_session`, `join_room`), and Express API routes.
- **CI/CD & Automated Release Pipeline**: GitHub Actions workflow (`.github/workflows/ci-release.yml`) that automatically runs quality checks, builds the client app, extracts the version from `package.json`, and publishes automated Git tags and GitHub Releases on push or merge to `main`.
- **UI & Documentation Refining**: Modern responsive React + Vite frontend (`zeroauth-chat-client`) with custom avatar colors and verified accessibility.
