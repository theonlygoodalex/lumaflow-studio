import {
  decodeScene,
  createVisualizer,
  analyzeFrequencyData,
  createEmptyFeatures
} from "/web/visualizer.js";

const canvas = document.getElementById("embedCanvas");
const playButton = document.getElementById("embedPlayButton");
const micButton = document.getElementById("embedMicButton");
const audioUrlInput = document.getElementById("embedAudioUrl");
const loadUrlButton = document.getElementById("embedLoadUrlButton");
const statusBadge = document.getElementById("embedStatus");

const state = {
  scene: null,
  visualizer: createVisualizer(canvas),
  audioContext: null,
  analyser: null,
  gainNode: null,
  mediaSource: null,
  micSource: null,
  micStream: null,
  audio: new Audio(),
  features: createEmptyFeatures(),
  time: 0
};

state.audio.crossOrigin = "anonymous";
state.audio.loop = true;

init();

function init() {
  const params = new URLSearchParams(window.location.search);
  const encoded = params.get("scene");
  if (!encoded) {
    statusBadge.textContent = "missing scene";
    return;
  }

  try {
    state.scene = decodeScene(encoded);
    state.visualizer.setScene(state.scene);
    statusBadge.textContent = state.scene.title;
  } catch {
    statusBadge.textContent = "invalid scene";
  }

  playButton.addEventListener("click", togglePlayback);
  micButton.addEventListener("click", toggleMic);
  loadUrlButton.addEventListener("click", async () => {
    if (!audioUrlInput.value.trim()) {
      return;
    }
    await attachAudio(audioUrlInput.value.trim());
  });

  tick();
}

async function ensureAudio() {
  if (state.audioContext) {
    return;
  }
  state.audioContext = new AudioContext();
  state.analyser = state.audioContext.createAnalyser();
  state.analyser.fftSize = 2048;
  state.gainNode = state.audioContext.createGain();
  state.gainNode.connect(state.analyser);
  state.analyser.connect(state.audioContext.destination);
}

async function attachAudio(url) {
  await ensureAudio();
  if (!state.mediaSource) {
    state.mediaSource = state.audioContext.createMediaElementSource(state.audio);
    state.mediaSource.connect(state.gainNode);
  }
  state.audio.src = url;
  statusBadge.textContent = "audio loaded";
}

async function togglePlayback() {
  if (!state.scene) {
    return;
  }
  await ensureAudio();
  await state.audioContext.resume();
  if (!state.audio.src) {
    statusBadge.textContent = "load audio";
    return;
  }
  if (state.audio.paused) {
    await state.audio.play();
    statusBadge.textContent = "playing";
  } else {
    state.audio.pause();
    statusBadge.textContent = "paused";
  }
}

async function toggleMic() {
  await ensureAudio();
  if (state.micStream) {
    state.micStream.getTracks().forEach((track) => track.stop());
    state.micStream = null;
    if (state.micSource) {
      state.micSource.disconnect();
      state.micSource = null;
    }
    statusBadge.textContent = "mic off";
    return;
  }
  try {
    state.micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    state.micSource = state.audioContext.createMediaStreamSource(state.micStream);
    state.micSource.connect(state.gainNode);
    state.audio.pause();
    statusBadge.textContent = "mic live";
  } catch {
    statusBadge.textContent = "mic denied";
  }
}

function tick() {
  if (state.scene) {
    if (state.analyser) {
      state.features = analyzeFrequencyData(state.analyser, state.features);
    }
    state.time = state.audio.paused ? state.time + 0.016 : state.audio.currentTime % state.scene.duration;
    state.visualizer.setFeatures(state.features);
    state.visualizer.setTime(state.time);
    state.visualizer.render();
  }
  requestAnimationFrame(tick);
}
