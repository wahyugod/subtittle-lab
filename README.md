# Subtitle Lab

React + Vite frontend for the Subtitle Lab Colab/FastAPI backend.

## Setup

1. Install Node.js (LTS).
2. Install dependencies and start Vite:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually http://localhost:5173).
On first launch, enter the active Subtitle Lab API URL from the Colab Quick Tunnel and connect. The verified URL is saved in this browser's local storage.

## Deployment

- Build with `npm run build`; the output is in `dist` for Vercel static hosting.
- No `VITE_API_URL` build setting is needed. Each user connects their own backend URL at runtime.
- Public API URLs must use HTTPS. HTTP is accepted for localhost during local development.
- Configure the FastAPI backend's CORS policy to allow the deployed Vercel origin and any local development origin you use.
- Users can replace or disconnect the saved backend from the **Backend URL** control in the app header.

## Notes

- Keep the Colab runtime, FastAPI server, and Cloudflare Tunnel running.
- Quick Tunnel URLs can change when the tunnel restarts. Enter and verify the new URL in Subtitle Lab; no rebuild or redeploy is needed.
- This is a local-development MVP. The Colab task queue is in memory and is cleared when its runtime restarts.
