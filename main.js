import './style.css';
import { startTracking, stopTracking } from './pose-detection.js';

const startBtn = document.getElementById('start-btn');
const stopBtn = document.getElementById('stop-btn');
const status = document.getElementById('status-indicator');
const instruction = document.getElementById('instruction');
const alertSound = document.getElementById('alert-sound');

let isRunning = false;

if ('Notification' in window && Notification.permission !== "granted") {
    Notification.requestPermission();
}

let keepAliveCtx = null;

function startKeepAlive() {
    if (keepAliveCtx) return;

    keepAliveCtx = new (window.AudioContext || window.webkitAudioContext)();

    const osc = keepAliveCtx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 440;

    const gain = keepAliveCtx.createGain();
    gain.gain.value = 0.0005;

    osc.connect(gain);
    gain.connect(keepAliveCtx.destination);
    osc.start();
}

function stopKeepAlive() {
    if (keepAliveCtx) {
        keepAliveCtx.close();
        keepAliveCtx = null;
    }
}

startBtn.addEventListener('click', async () => {
    status.textContent = "Calibrating...";
    instruction.textContent = "Sit in your best posture and stay still.";
    startBtn.disabled = true;

    startKeepAlive();

    try {
        await startTracking((message, isBad) => {
            if (!isRunning) return;
            if (message === "Monitoring Active") {
                status.textContent = "Monitoring";
                instruction.textContent = "Watching your posture in real-time.";
                status.className = "status-active";
                stopBtn.disabled = false;
            } else if (isBad) {
                fireAlert(message);
            }
        });
        isRunning = true;
    } catch (_) {
        status.textContent = "Camera Failed";
        startBtn.disabled = false;
        stopKeepAlive();
    }
});

stopBtn.addEventListener('click', () => {
    stopTracking();
    stopKeepAlive();
    isRunning = false;
    startBtn.disabled = false;
    stopBtn.disabled = true;
    status.textContent = "Stopped";
    status.className = "";
    instruction.textContent = "Sit up straight and click Start to begin.";
});

function fireAlert(message) {
    const audioToggle = document.getElementById('audio-toggle');
    if (audioToggle?.checked) {
        alertSound.pause();
        alertSound.currentTime = 0;
        alertSound.volume = 1.0;
        alertSound.play().catch(() => { });
    }

    if (Notification.permission === "granted") {
        const n = new Notification("Posture Alert!", {
            body: message,
            icon: "/vite.svg",
            requireInteraction: true,
            tag: "posture-alert"
        });
        setTimeout(() => n.close(), 8000);
    }
}
