import { Pose } from '@mediapipe/pose';
import { drawConnectors, drawLandmarks } from '@mediapipe/drawing_utils';
import { POSE_CONNECTIONS } from '@mediapipe/pose';

const canvas = document.getElementById('output-canvas');
const ctx = canvas.getContext('2d');
const video = document.getElementById('input-video');

canvas.width = 640;
canvas.height = 360;

let statusCallback = null;
let worker = null;
let stream = null;
let lastAlertTime = 0;

let isCalibrating = false;
let calibrationFrames = 0;
const CALIBRATION_FRAMES = 90;
let baseline = { vertical: 0, width: 0, nose: 0, eyeDist: 0 };
let isCalibrated = false;

const THRESH_SLOUCH = 0.65;
const THRESH_HUNCH = 0.70;
const THRESH_HEAD = 0.70;
const THRESH_LEAN = 0.20;
const BAD_STREAK_MIN = 10;
let consecutiveBad = 0;

let badScore = 0;
const ALERT_MS = 30000;
let lastFrameTime = 0;

const pose = new Pose({
    locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`
});

pose.setOptions({
    modelComplexity: 2,
    smoothLandmarks: true,
    minDetectionConfidence: 0.6,
    minTrackingConfidence: 0.6
});

pose.onResults(onResults);

function onResults(results) {
    if (!results.poseLandmarks) return;

    const lm = results.poseLandmarks;
    const visible = [0, 2, 5, 7, 8, 11, 12].every(i => lm[i].visibility > 0.7);

    ctx.save();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(results.image, 0, 0, canvas.width, canvas.height);
    drawConnectors(ctx, lm, POSE_CONNECTIONS, { color: 'rgba(167, 139, 250, 0.35)', lineWidth: 2 });
    drawLandmarks(ctx, lm, { color: 'rgba(255,255,255,0.8)', lineWidth: 1, radius: 2 });

    if (!visible) {
        if (isCalibrating || isCalibrated) drawOverlay("Center yourself in frame", "info");
        if (isCalibrated) updateScore("");
        ctx.restore();
        return;
    }

    const pts = {
        nose: lm[0], lEye: lm[2], rEye: lm[5],
        lEar: lm[7], rEar: lm[8], lShoulder: lm[11], rShoulder: lm[12]
    };

    if (isCalibrating) calibrate(pts);
    else if (isCalibrated) detect(pts);

    ctx.restore();
}

function calibrate(p) {
    const ed = Math.hypot(p.lEye.x - p.rEye.x, p.lEye.y - p.rEye.y);
    const earY = (p.lEar.y + p.rEar.y) / 2;
    const shY = (p.lShoulder.y + p.rShoulder.y) / 2;
    const shW = Math.abs(p.lShoulder.x - p.rShoulder.x);

    baseline.vertical += (shY - earY) / ed;
    baseline.width += shW / ed;
    baseline.nose += (shY - p.nose.y) / ed;
    baseline.eyeDist += ed;
    calibrationFrames++;

    const pct = ((calibrationFrames / CALIBRATION_FRAMES) * 100).toFixed(0);
    drawOverlay(`Calibrating... ${pct}%`, "info");

    if (calibrationFrames >= CALIBRATION_FRAMES) {
        baseline.vertical /= CALIBRATION_FRAMES;
        baseline.width /= CALIBRATION_FRAMES;
        baseline.nose /= CALIBRATION_FRAMES;
        baseline.eyeDist /= CALIBRATION_FRAMES;
        isCalibrating = false;
        isCalibrated = true;
        if (statusCallback) statusCallback("Monitoring Active", false);
    }
}

function detect(p) {
    const ed = Math.hypot(p.lEye.x - p.rEye.x, p.lEye.y - p.rEye.y);
    if (ed < 0.001) return;

    const earY = (p.lEar.y + p.rEar.y) / 2;
    const shY = (p.lShoulder.y + p.rShoulder.y) / 2;
    const shW = Math.abs(p.lShoulder.x - p.rShoulder.x);

    const v = (shY - earY) / ed;
    const w = shW / ed;
    const n = (shY - p.nose.y) / ed;
    const tilt = Math.abs(p.lShoulder.y - p.rShoulder.y) / ed;

    let issue = "";
    if (tilt > THRESH_LEAN) issue = "Straighten Shoulders";
    else if (v < baseline.vertical * THRESH_SLOUCH) issue = "Sit Up Straight";
    else if (w < baseline.width * THRESH_HUNCH) issue = "Open Your Chest";
    else if (n < baseline.nose * THRESH_HEAD) issue = "Lift Your Head";

    consecutiveBad = issue ? consecutiveBad + 1 : 0;
    updateScore(consecutiveBad >= BAD_STREAK_MIN ? issue : "");
}

function updateScore(bad) {
    const now = Date.now();
    if (!lastFrameTime) lastFrameTime = now;
    const dt = now - lastFrameTime;
    lastFrameTime = now;

    if (bad) {
        badScore += dt;
    } else {
        badScore = badScore >= ALERT_MS ? 0 : badScore - dt;
    }

    badScore = Math.max(0, Math.min(badScore, ALERT_MS));
    const alert = badScore >= ALERT_MS && bad;

    if (alert) {
        drawOverlay(bad, "alert");
        if (now - lastAlertTime > 5000) {
            lastAlertTime = now;
            if (statusCallback) statusCallback(bad, true);
        }
    } else {
        if (statusCallback) statusCallback("Posture OK", false);
        drawMeter(badScore / ALERT_MS);
    }
}

function drawMeter(pct) {
    const w = 200, h = 5;
    const x = (canvas.width - w) / 2;
    const y = canvas.height - 18;

    ctx.fillStyle = "rgba(255,255,255,0.15)";
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 3);
    ctx.fill();

    const color = pct > 0.8 ? "#f43f5e" : pct > 0.4 ? "#f59e0b" : "#a78bfa";
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w * pct, h, 3);
    ctx.fill();
}

function drawOverlay(text, type) {
    if (!text) return;
    const mx = canvas.width / 2;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    if (type === "alert") {
        ctx.lineWidth = 8;
        ctx.strokeStyle = "rgba(244, 63, 94, 0.8)";
        ctx.strokeRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = "rgba(244, 63, 94, 0.9)";
        ctx.beginPath();
        ctx.roundRect(mx - 150, 18, 300, 46, 12);
        ctx.fill();

        ctx.fillStyle = "#fff";
        ctx.font = "bold 20px 'Outfit', sans-serif";
        ctx.fillText(text, mx, 41);
    } else {
        ctx.fillStyle = "rgba(167, 139, 250, 0.85)";
        ctx.beginPath();
        ctx.roundRect(mx - 150, 18, 300, 46, 12);
        ctx.fill();

        ctx.fillStyle = "#0f0a1a";
        ctx.font = "bold 18px 'Outfit', sans-serif";
        ctx.fillText(text, mx, 41);
    }
}

export async function startTracking(callback) {
    statusCallback = callback;
    isCalibrating = true;
    calibrationFrames = 0;
    isCalibrated = false;
    consecutiveBad = 0;
    badScore = 0;
    lastFrameTime = 0;
    baseline = { vertical: 0, width: 0, nose: 0, eyeDist: 0 };

    try {
        stream = await navigator.mediaDevices.getUserMedia({
            video: { width: 640, height: 360, facingMode: 'user' }
        });
        video.srcObject = stream;
        await video.play();

        if (worker) worker.terminate();
        worker = new Worker('/worker.js');
        worker.onmessage = async () => {
            if (video.readyState >= 2) {
                try { await pose.send({ image: video }); } catch (_) { }
            }
        };
        worker.postMessage('start');
    } catch (err) {
        if (statusCallback) statusCallback("Camera access denied", true);
    }
}

export function stopTracking() {
    isCalibrating = false;
    isCalibrated = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (worker) {
        worker.postMessage('stop');
        worker.terminate();
        worker = null;
    }
    if (stream) {
        stream.getTracks().forEach(t => t.stop());
        stream = null;
    }
    video.srcObject = null;
}
