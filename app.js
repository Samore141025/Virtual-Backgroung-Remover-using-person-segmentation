const videoElement = document.getElementById('webcam-video');
const canvasElement = document.getElementById('output-canvas');
const canvasCtx = canvasElement.getContext('2d');
const loadingOverlay = document.getElementById('loading-overlay');
const systemStatus = document.getElementById('system-status');
const fpsDisplay = document.getElementById('fps-display');

// Control Selectors
const featureSelect = document.getElementById('feature-select');
const mirrorToggle = document.getElementById('mirror-toggle');
const modeRadios = document.querySelectorAll('input[name="bgMode"]');
const blurSlider = document.getElementById('blurStrength');
const bgColorPicker = document.getElementById('bgColorPicker');
const customBgInput = document.getElementById('customBgInput');
const sceneThumbs = document.querySelectorAll('.scene-thumb:not(.custom-scene)');

const snapshotBtn = document.getElementById('snapshotBtn');
const recordBtn = document.getElementById('recordBtn');
const recordTimer = document.getElementById('recording-timer');

// State Management
let currentMode = 'blur';
let activeFeature = 'face'; // Default feature
let isMirrored = false;
let selectedBgImage = null;
let lastFrameTime = 0;
let isCalibrated = false;

// MediaPipe Instances
let selfieSegmentation, faceMesh, hands, pose;

function initMediaPipe() {
    console.log("Initializing Pro AI Core...");
    
    // 1. Segmentation
    selfieSegmentation = new SelfieSegmentation({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation/${file}`
    });
    selfieSegmentation.setOptions({ modelSelection: 1 });
    selfieSegmentation.onResults(onResults);

    // 2. Face Mesh
    faceMesh = new FaceMesh({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`
    });
    faceMesh.setOptions({ 
        maxNumFaces: 1, 
        refineLandmarks: true, 
        minDetectionConfidence: 0.6, 
        minTrackingConfidence: 0.6 
    });
    faceMesh.onResults((res) => {
        if (!res.multiFaceLandmarks || activeFeature !== 'face') return;
        drawNeuralOverlay(res.multiFaceLandmarks, 'face');
    });

    // 3. Hands
    hands = new Hands({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
    });
    hands.setOptions({ 
        maxNumHands: 2, 
        modelComplexity: 1, 
        minDetectionConfidence: 0.6, 
        minTrackingConfidence: 0.6 
    });
    hands.onResults((res) => {
        if (!res.multiHandLandmarks || activeFeature !== 'hands') return;
        drawNeuralOverlay(res.multiHandLandmarks, 'hands');
    });

    // 4. Pose
    pose = new Pose({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`
    });
    pose.setOptions({ 
        modelComplexity: 1, 
        smoothLandmarks: true, 
        minDetectionConfidence: 0.6, 
        minTrackingConfidence: 0.6 
    });
    pose.onResults((res) => {
        if (!res.poseLandmarks || activeFeature !== 'pose') return;
        drawNeuralOverlay(res.poseLandmarks, 'pose');
    });
}

function drawNeuralOverlay(data, type) {
    canvasCtx.save();
    if (isMirrored) {
        canvasCtx.translate(canvasElement.width, 0);
        canvasCtx.scale(-1, 1);
    }

    if (type === 'face') {
        for (const landmarks of data) {
            drawConnectors(canvasCtx, landmarks, FACEMESH_TESSELATION, {color: '#C0C0C070', lineWidth: 1});
            drawConnectors(canvasCtx, landmarks, FACEMESH_RIGHT_EYE, {color: '#FF3030'});
            drawConnectors(canvasCtx, landmarks, FACEMESH_LEFT_EYE, {color: '#30FF30'});
        }
    } else if (type === 'hands') {
        for (const landmarks of data) {
            drawConnectors(canvasCtx, landmarks, HAND_CONNECTIONS, {color: '#00FF00', lineWidth: 5});
            drawLandmarks(canvasCtx, landmarks, {color: '#FF0000', lineWidth: 2});
        }
    } else if (type === 'pose') {
        drawConnectors(canvasCtx, data, POSE_CONNECTIONS, {color: '#00FF00', lineWidth: 4});
        drawLandmarks(canvasCtx, data, {color: '#FF0000', lineWidth: 2});
    }
    canvasCtx.restore();
}

async function startCamera() {
    const camera = new Camera(videoElement, {
        onFrame: async () => {
            // Main processing pipe: Segmentation runs always for BG effects
            await selfieSegmentation.send({image: videoElement});
            
            // Sub-features run based on dropdown selection
            if (activeFeature === 'face') await faceMesh.send({image: videoElement});
            else if (activeFeature === 'hands') await hands.send({image: videoElement});
            else if (activeFeature === 'pose') await pose.send({image: videoElement});
        },
        width: 1280,
        height: 720
    });
    
    camera.start().then(() => {
        isCalibrated = true;
        loadingOverlay.style.display = 'none';
        systemStatus.innerHTML = '<span class="pulse-dot"></span>Neural Core Live';
    });
}

function onResults(results) {
    if (!results.segmentationMask) return;

    // Sync Dimensions
    if (canvasElement.width !== results.image.width) {
        canvasElement.width = results.image.width;
        canvasElement.height = results.image.height;
    }
    
    canvasCtx.save();
    canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);

    // Handle Mirroring
    if (isMirrored) {
        canvasCtx.translate(canvasElement.width, 0);
        canvasCtx.scale(-1, 1);
    }

    if (currentMode === 'original') {
        canvasCtx.drawImage(results.image, 0, 0, canvasElement.width, canvasElement.height);
    } else {
        // Build Segmentation Pipeline
        canvasCtx.globalCompositeOperation = 'copy';
        canvasCtx.drawImage(results.segmentationMask, 0, 0, canvasElement.width, canvasElement.height);

        canvasCtx.globalCompositeOperation = 'source-in';
        canvasCtx.drawImage(results.image, 0, 0, canvasElement.width, canvasElement.height);

        canvasCtx.globalCompositeOperation = 'destination-over';
        
        if (currentMode === 'blur') {
            canvasCtx.filter = `blur(${blurSlider.value}px)`;
            canvasCtx.drawImage(results.image, 0, 0, canvasElement.width, canvasElement.height);
            canvasCtx.filter = 'none';
        } else if (currentMode === 'color') {
            canvasCtx.fillStyle = bgColorPicker.value;
            canvasCtx.fillRect(0, 0, canvasElement.width, canvasElement.height);
        } else if (currentMode === 'image' && selectedBgImage) {
            canvasCtx.drawImage(selectedBgImage, 0, 0, canvasElement.width, canvasElement.height);
        }
    }
    canvasCtx.restore();
    
    updateFPS();
}

function updateFPS() {
    const now = performance.now();
    const fps = 1000 / (now - lastFrameTime);
    lastFrameTime = now;
    fpsDisplay.innerText = `FPS: ${Math.round(fps)}`;
}

// UI LOGIC -------------------------------------------------------------------

featureSelect.onchange = (e) => {
    activeFeature = e.target.value;
    console.log(`Switching to feature: ${activeFeature}`);
};

mirrorToggle.onchange = (e) => {
    isMirrored = e.target.checked;
};

modeRadios.forEach(r => r.onchange = (e) => {
    currentMode = e.target.value;
    
    // UI Visibility toggles
    document.getElementById('blur-ctrl').style.display = currentMode === 'blur' ? 'block' : 'none';
    document.getElementById('color-ctrl').style.display = currentMode === 'color' ? 'block' : 'none';
    document.getElementById('image-ctrl').style.display = currentMode === 'image' ? 'block' : 'none';
});

sceneThumbs.forEach(thumb => thumb.onclick = () => {
    sceneThumbs.forEach(t => t.classList.remove('active'));
    thumb.classList.add('active');
    selectedBgImage = new Image();
    selectedBgImage.crossOrigin = "anonymous";
    selectedBgImage.src = thumb.dataset.img;
});

customBgInput.onchange = (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (ev) => {
            selectedBgImage = new Image();
            selectedBgImage.src = ev.target.result;
            sceneThumbs.forEach(t => t.classList.remove('active'));
        };
        reader.readAsDataURL(file);
    }
};

// Snapshot
snapshotBtn.onclick = () => {
    const link = document.createElement('a');
    link.download = `VBS-Snapshot-${Date.now()}.png`;
    link.href = canvasElement.toDataURL('image/png', 1.0);
    link.click();
};

// PRO RECORDING LOGIC
let mediaRecorder;
let chunks = [];
let startTime;
let timerInterval;

recordBtn.onclick = () => {
    if (mediaRecorder && mediaRecorder.state === 'recording') {
        stopRecording();
    } else {
        startRecording();
    }
};

function startRecording() {
    chunks = [];
    const stream = canvasElement.captureStream(30);
    mediaRecorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9' });
    
    mediaRecorder.ondataavailable = e => chunks.push(e.data);
    mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `VBS-Recording-${Date.now()}.webm`;
        a.click();
    };

    mediaRecorder.start();
    recordBtn.classList.add('recording');
    recordBtn.querySelector('span').innerText = 'Stop';
    recordTimer.style.display = 'block';
    
    startTime = Date.now();
    timerInterval = setInterval(updateTimer, 1000);
}

function stopRecording() {
    mediaRecorder.stop();
    recordBtn.classList.remove('recording');
    recordBtn.querySelector('span').innerText = 'Record';
    recordTimer.style.display = 'none';
    clearInterval(timerInterval);
}

function updateTimer() {
    const elapsed = Math.floor((Date.now() - startTime) / 1000);
    const mins = Math.floor(elapsed / 60).toString().padStart(2, '0');
    const secs = (elapsed % 60).toString().padStart(2, '0');
    recordTimer.innerText = `${mins}:${secs}`;
}

// Initial State Setup
initMediaPipe();
startCamera();

// Pre-load default background
const defaultThumb = document.querySelector('.scene-thumb.active');
if (defaultThumb) {
    selectedBgImage = new Image();
    selectedBgImage.crossOrigin = "anonymous";
    selectedBgImage.src = defaultThumb.dataset.img;
}
