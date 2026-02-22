# ◉ PostureAI

**Intelligent, background-ready posture monitoring powered by AI.**

---

**🌐 Live Version:** [www.theposturefixer.vercel.app](https://www.theposturefixer.vercel.app)

---

PostureAI uses your webcam and MediaPipe Pose to monitor your alignment in real-time. Designed to run seamlessly in the background, it provides subtle alerts when you slouch, lean, or drop your head, helping you build a healthier workspace habit.

---

## 🚀 Key Features

- **Background Stability** — Uses a **Web Worker Ticker** to bypass browser tab throttling, ensuring detection continues even when the window is minimized.
- **Audible Keep-Alive** — Implements a near-silent 440Hz audio pipeline to keep the browser process active and prevent camera suspension.
- **Smart Calibration** — Automatically calculates your "perfect" baseline in seconds using distance-invariant ratios.
- **Leaky Bucket Scoring** — A 30-second logic gate prevents annoying instant alerts; you only get notified if bad posture is sustained.
- **Jitter Protection** — Requires **10+ consecutive frames** of bad posture before counting toward the score, eliminating camera noise.
- **Visuals** — Modern dark glassmorphism UI with real-time health-meter feedback.

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| **Core AI** | MediaPipe Pose (Model Complexity 2) |
| **Threading** | Web Workers (Unthrottled Background Ticker) |
| **Media** | MediaDevices API (Raw Video Stream) |
| **UI** | Vanilla JS / CSS (Vite Bundler) |
| **Deployment** | Vercel (Edge Configured) |

---

## 📦 Getting Started

### Prerequisites
- Node.js 18+
- Webcam

### Installation
```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

### Production Build
```bash
npm run build
```

---

## ☁️ Deployment

This project is optimized for **Vercel**.

1. Connect your repository to Vercel.
2. The `vercel.json` and `package.json` are pre-configured.
3. Deploy.

---

## 🖥️ Usage Guide (Background Mode)

For the most reliable background experience:

1. **Open PostureAI in its own window** (Ctrl+N).
2. Click **Start & Calibrate** and sit up straight.
3. **Minimize the window**. 
4. The **🔊 speaker icon** on the tab confirms the background engine is running.
5. Work normally — you will receive a notification and sound if your posture drops for >30s.

---

## 📐 Detection Logic

| Logic | Description |
|---|---|
| **Vertical Ratio** | Vertical distance between ears and shoulders. |
| **Width Ratio** | Horizontal distance between shoulders. |
| **Nose Ratio** | Vertical distance between nose and shoulder line. |
| **Tilt Ratio** | Differential height between left and right shoulders. |

---

## 📂 Structure

- `index.html` — Main UI & SEO
- `style.css` — Custom glassmorphism design
- `main.js` — Notification & audio management
- `pose-detection.js` — AI processing & Web Worker orchestration
- `public/worker.js` — Background timer thread
- `vercel.json` — Deployment settings

---

## ⚖️ License
MIT
