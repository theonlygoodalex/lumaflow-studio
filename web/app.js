import {
  BLEND_MODES,
  ELEMENT_LIBRARY,
  EFFECT_LIBRARY,
  createDefaultScene,
  createElementLayer,
  createEffect,
  createVisualizer,
  analyzeFrequencyData,
  createEmptyFeatures,
  serializeScene,
  parseScene,
  encodeScene,
  sanitizeScene,
  getElementDefinition,
  getEffectDefinition
} from "/web/visualizer.js";

const STORAGE_KEY = "lumaflow-studio-v2";

const elements = {
  editorGrid: document.getElementById("editorGrid"),
  stageCanvas: document.getElementById("stageCanvas"),
  stageEmpty: document.querySelector(".stage-empty"),
  stageViewport: document.getElementById("stageViewport"),
  stageWrap: document.getElementById("stageWrap"),
  stageSurface: document.getElementById("stageSurface"),
  sceneDrawer: document.getElementById("sceneDrawer"),
  exportDrawer: document.getElementById("exportDrawer"),
  layerCountReadout: document.getElementById("layerCountReadout"),
  sceneName: document.getElementById("sceneName"),
  backgroundInput: document.getElementById("backgroundInput"),
  backgroundHexReadout: document.getElementById("backgroundHexReadout"),
  canvasPresetButtons: Array.from(document.querySelectorAll("[data-canvas-preset]")),
  resolutionButtons: Array.from(document.querySelectorAll("[data-scale]")),
  formatButtons: Array.from(document.querySelectorAll("[data-format]")),
  exportButton: document.getElementById("exportButton"),
  exportJsonButton: document.getElementById("exportJsonButton"),
  importJsonInput: document.getElementById("importJsonInput"),
  saveLocalButton: document.getElementById("saveLocalButton"),
  loadLocalButton: document.getElementById("loadLocalButton"),
  copyEmbedButton: document.getElementById("copyEmbedButton"),
  loadAudioButton: document.getElementById("loadAudioButton"),
  audioFileInput: document.getElementById("audioFileInput"),
  audioUrlInput: document.getElementById("audioUrlInput"),
  micButton: document.getElementById("micButton"),
  playButton: document.getElementById("playButton"),
  stopButton: document.getElementById("stopButton"),
  fitViewButton: document.getElementById("fitViewButton"),
  centerViewButton: document.getElementById("centerViewButton"),
  sceneMenuButton: document.getElementById("sceneMenuButton"),
  exportMenuButton: document.getElementById("exportMenuButton"),
  panelRestoreButtons: Array.from(document.querySelectorAll("[data-pane-restore]")),
  gainInput: document.getElementById("gainInput"),
  smoothingInput: document.getElementById("smoothingInput"),
  zoomInput: document.getElementById("zoomInput"),
  clipStartInput: document.getElementById("clipStartInput"),
  clipDurationInput: document.getElementById("clipDurationInput"),
  statusReadout: document.getElementById("statusReadout"),
  searchInput: document.getElementById("searchInput"),
  libraryTabButtons: Array.from(document.querySelectorAll("[data-library-tab]")),
  libraryPane: document.getElementById("libraryPane"),
  layerList: document.getElementById("layerList"),
  inspectorTitle: document.getElementById("inspectorTitle"),
  inspectorPane: document.getElementById("inspectorPane"),
  paneToggleButtons: Array.from(document.querySelectorAll("[data-pane-toggle]")),
  resizers: Array.from(document.querySelectorAll("[data-resizer]"))
};

const state = {
  scene: sanitizeScene(createDefaultScene()),
  selectedLibraryTab: "elements",
  selectedLayerId: "",
  selectedEffectId: "",
  search: "",
  features: createEmptyFeatures(),
  audioContext: null,
  analyser: null,
  gainNode: null,
  exportDestination: null,
  mediaElementSource: null,
  mediaStreamSource: null,
  mediaStream: null,
  audioElement: new Audio(),
  playing: false,
  needsSceneSync: true,
  scrubTime: 0,
  recording: null,
  lastFrameAt: performance.now(),
  stageZoom: 1,
  openDrawer: "",
  collapsedPanes: {
    left: false,
    layers: false,
    settings: false
  }
};

state.audioElement.crossOrigin = "anonymous";
state.audioElement.loop = true;
state.audioElement.preload = "auto";
state.selectedLayerId = state.scene.layers[0]?.id || "";

const visualizer = createVisualizer(elements.stageCanvas);

bindEvents();
renderAll();
fitStageToViewport();
tick();

function bindEvents() {
  elements.sceneName.addEventListener("input", () => {
    state.scene.title = elements.sceneName.value || "new_scene";
    markSceneDirty();
  });
  elements.backgroundInput.addEventListener("input", () => {
    state.scene.background = elements.backgroundInput.value;
    elements.backgroundHexReadout.textContent = state.scene.background;
    markSceneDirty();
  });

  elements.searchInput.addEventListener("input", () => {
    state.search = elements.searchInput.value.trim().toLowerCase();
    renderLibrary();
  });

  elements.libraryTabButtons.forEach((button) => {
    button.addEventListener("click", () => {
      state.selectedLibraryTab = button.dataset.libraryTab;
      renderLibraryTabs();
      renderLibrary();
    });
  });

  elements.canvasPresetButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const preset = button.dataset.canvasPreset;
      if (preset === "square") {
        state.scene.width = 1080;
        state.scene.height = 1080;
      } else if (preset === "portrait") {
        state.scene.width = 1080;
        state.scene.height = 1350;
      } else if (preset === "landscape") {
        state.scene.width = 1280;
        state.scene.height = 720;
      }
      markSceneDirty();
      renderSettingsButtons();
    });
  });

  elements.resolutionButtons.forEach((button) => {
    button.addEventListener("click", () => {
      state.scene.export.scale = Number(button.dataset.scale);
      renderSettingsButtons();
    });
  });

  elements.formatButtons.forEach((button) => {
    button.addEventListener("click", () => {
      state.scene.export.format = button.dataset.format;
      renderSettingsButtons();
    });
  });

  elements.exportButton.addEventListener("click", exportCurrentFrame);
  elements.exportJsonButton.addEventListener("click", exportSceneJson);
  elements.saveLocalButton.addEventListener("click", saveLocal);
  elements.loadLocalButton.addEventListener("click", loadLocal);
  elements.copyEmbedButton.addEventListener("click", copyEmbedUrl);

  elements.importJsonInput.addEventListener("change", async () => {
    const file = elements.importJsonInput.files?.[0];
    if (!file) {
      return;
    }
    state.scene = parseScene(await file.text());
    state.selectedLayerId = state.scene.layers[0]?.id || "";
    state.selectedEffectId = "";
    markSceneDirty();
    renderAll();
  });

  elements.audioFileInput.addEventListener("change", async () => {
    const file = elements.audioFileInput.files?.[0];
    if (!file) {
      return;
    }
    await attachAudio(URL.createObjectURL(file), "file");
  });

  elements.loadAudioButton.addEventListener("click", async () => {
    if (!elements.audioUrlInput.value.trim()) {
      return;
    }
    await attachAudio(elements.audioUrlInput.value.trim(), "url");
  });

  elements.micButton.addEventListener("click", toggleMic);
  elements.playButton.addEventListener("click", togglePlayback);
  elements.stopButton.addEventListener("click", stopPlayback);
  elements.fitViewButton.addEventListener("click", fitStageToViewport);
  elements.centerViewButton.addEventListener("click", centerStageViewport);
  bindDrawerToggle(elements.sceneMenuButton, "scene");
  bindDrawerToggle(elements.exportMenuButton, "export");
  elements.gainInput.addEventListener("input", () => {
    state.scene.audio.gain = Number(elements.gainInput.value);
    if (state.gainNode) {
      state.gainNode.gain.value = state.scene.audio.gain;
    }
  });
  elements.smoothingInput.addEventListener("input", () => {
    state.scene.analysis.smoothing = Number(elements.smoothingInput.value);
    if (state.analyser) {
      state.analyser.smoothingTimeConstant = state.scene.analysis.smoothing;
    }
  });
  elements.clipStartInput.addEventListener("change", () => {
    state.scene.export.clipStart = clampNumber(elements.clipStartInput.value, 0, 0, Math.max(0, state.scene.duration - 0.1));
    if (!state.mediaStream) {
      state.audioElement.currentTime = state.scene.export.clipStart;
      state.scrubTime = state.scene.export.clipStart;
    }
  });
  elements.clipDurationInput.addEventListener("change", () => {
    state.scene.export.clipDuration = clampNumber(elements.clipDurationInput.value, 6, 1, state.scene.duration);
  });
  elements.zoomInput.addEventListener("input", () => {
    state.stageZoom = Number(elements.zoomInput.value);
    applyStageZoom();
  });
  elements.paneToggleButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const key = button.dataset.paneToggle;
      state.collapsedPanes[key] = !state.collapsedPanes[key];
      renderPaneState();
    });
  });
  elements.panelRestoreButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const key = button.dataset.paneRestore;
      state.collapsedPanes[key] = false;
      renderPaneState();
      centerStageViewport();
    });
  });
  elements.resizers.forEach((handle) => {
    handle.addEventListener("pointerdown", (event) => startResizing(event, handle.dataset.resizer));
  });
  window.addEventListener("resize", () => {
    applyStageZoom();
    centerStageViewport();
  });
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".menu-button") && !event.target.closest(".top-drawer")) {
      setOpenDrawer("");
    }
  });
}

function renderAll() {
  renderSceneMeta();
  renderLibraryTabs();
  renderLibrary();
  renderLayers();
  renderInspector();
  renderSettingsButtons();
  renderPaneState();
  renderDrawerState();
  syncSceneToRenderer();
}

function renderSceneMeta() {
  elements.sceneName.value = state.scene.title;
  elements.gainInput.value = String(state.scene.audio.gain);
  elements.smoothingInput.value = String(state.scene.analysis.smoothing);
  elements.backgroundInput.value = state.scene.background;
  elements.backgroundHexReadout.textContent = state.scene.background;
  elements.clipStartInput.value = String(state.scene.export.clipStart);
  elements.clipDurationInput.value = String(state.scene.export.clipDuration);
  elements.zoomInput.value = String(state.stageZoom);
  elements.layerCountReadout.textContent = String(state.scene.layers.length).padStart(3, "0");
  elements.stageEmpty.style.display = state.scene.layers.length ? "none" : "block";
}

function renderLibraryTabs() {
  elements.libraryTabButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.libraryTab === state.selectedLibraryTab);
  });
}

function renderLibrary() {
  const groups = state.selectedLibraryTab === "elements" ? ELEMENT_LIBRARY : EFFECT_LIBRARY;
  const fragment = document.createDocumentFragment();

  groups.forEach((group) => {
    const visibleItems = group.items.filter((item) => {
      if (!state.search) {
        return true;
      }
      return `${item.label} ${item.description}`.toLowerCase().includes(state.search);
    });

    if (!visibleItems.length) {
      return;
    }

    const section = document.createElement("section");
    section.className = "library-section";
    section.innerHTML = `<header><span>${group.category}</span><strong>${visibleItems.length}</strong></header>`;

    visibleItems.forEach((item) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "library-item";
      button.innerHTML = `<strong>${item.label}</strong><span>${item.description}</span>`;
      button.addEventListener("click", () => {
        if (state.selectedLibraryTab === "elements") {
          const layer = createElementLayer(item.type);
          layer.name = item.label;
          layer.colorA = "#ffffff";
          layer.colorB = "#91baff";
          state.scene.layers.push(layer);
          state.selectedLayerId = layer.id;
          state.selectedEffectId = "";
          setStatus(`${item.label} added`);
        } else {
          const selectedLayer = getSelectedLayer();
          if (!selectedLayer) {
            setStatus("Select a layer before adding an effect");
            return;
          }
          const effect = createEffect(item.type);
          selectedLayer.effects.push(effect);
          state.selectedLayerId = selectedLayer.id;
          state.selectedEffectId = effect.id;
          setStatus(`${item.label} attached`);
        }
        markSceneDirty();
        renderAll();
      });
      section.appendChild(button);
    });
    fragment.appendChild(section);
  });

  elements.libraryPane.innerHTML = "";
  elements.libraryPane.appendChild(fragment);
}

function renderLayers() {
  elements.layerList.innerHTML = "";

  state.scene.layers.forEach((layer) => {
    const card = document.createElement("article");
    card.className = `stack-item ${layer.id === state.selectedLayerId && !state.selectedEffectId ? "active" : ""}`;
    card.innerHTML = `
      <header>
        <button type="button" data-select-layer>${layer.name}</button>
        <label class="toggle"><input type="checkbox" ${layer.enabled ? "checked" : ""} /> on</label>
      </header>
      <div class="stack-meta">${layer.elementType} . ${layer.effects.length} fx</div>
      <div class="stack-actions">
        <button type="button" data-layer-move="-1">up</button>
        <button type="button" data-layer-move="1">down</button>
        <button type="button" data-layer-delete>del</button>
      </div>
    `;

    card.querySelector("[data-select-layer]").addEventListener("click", () => {
      state.selectedLayerId = layer.id;
      state.selectedEffectId = "";
      renderLayers();
      renderInspector();
    });

    card.querySelector('input[type="checkbox"]').addEventListener("change", (event) => {
      layer.enabled = event.target.checked;
      markSceneDirty();
    });

    card.querySelector("[data-layer-delete]").addEventListener("click", () => {
      state.scene.layers = state.scene.layers.filter((item) => item.id !== layer.id);
      state.selectedLayerId = state.scene.layers[0]?.id || "";
      state.selectedEffectId = "";
      markSceneDirty();
      renderAll();
    });

    card.querySelectorAll("[data-layer-move]").forEach((button) => {
      button.addEventListener("click", () => {
        moveLayer(layer.id, Number(button.dataset.layerMove));
      });
    });

    elements.layerList.appendChild(card);

    layer.effects.forEach((effect) => {
      const effectRow = document.createElement("div");
      effectRow.className = `effect-row ${effect.id === state.selectedEffectId ? "active" : ""}`;
      effectRow.innerHTML = `
        <button type="button" data-select-effect>${effect.name}</button>
        <label class="toggle"><input type="checkbox" ${effect.enabled ? "checked" : ""} /></label>
        <button type="button" data-delete-effect>x</button>
      `;
      effectRow.querySelector("[data-select-effect]").addEventListener("click", () => {
        state.selectedLayerId = layer.id;
        state.selectedEffectId = effect.id;
        renderLayers();
        renderInspector();
      });
      effectRow.querySelector('input[type="checkbox"]').addEventListener("change", (event) => {
        effect.enabled = event.target.checked;
        markSceneDirty();
      });
      effectRow.querySelector("[data-delete-effect]").addEventListener("click", () => {
        layer.effects = layer.effects.filter((item) => item.id !== effect.id);
        if (state.selectedEffectId === effect.id) {
          state.selectedEffectId = "";
        }
        markSceneDirty();
        renderAll();
      });
      elements.layerList.appendChild(effectRow);
    });
  });
}

function renderInspector() {
  const selectedLayer = getSelectedLayer();
  const selectedEffect = getSelectedEffect();
  elements.inspectorPane.innerHTML = "";

  if (selectedEffect && selectedLayer) {
    elements.inspectorTitle.textContent = selectedEffect.name;
    renderTextInput("Name", selectedEffect.name, (value) => {
      selectedEffect.name = value || selectedEffect.name;
      renderLayers();
    });
    renderNumberInput("Amount", selectedEffect.amount, 0, 4, 0.01, (value) => {
      selectedEffect.amount = value;
      markSceneDirty();
    });
    getEffectDefinition(selectedEffect.type).params.forEach((param) => renderParamControl(param, selectedEffect.params, true));
    return;
  }

  if (selectedLayer) {
    elements.inspectorTitle.textContent = selectedLayer.name;
    renderTextInput("Name", selectedLayer.name, (value) => {
      selectedLayer.name = value || selectedLayer.name;
      markSceneDirty();
      renderLayers();
    });
    renderBlendModeInput("Blend", selectedLayer.blendMode, (value) => {
      selectedLayer.blendMode = value;
      markSceneDirty();
    });
    renderNumberInput("Opacity", selectedLayer.opacity, 0, 1, 0.01, (value) => {
      selectedLayer.opacity = value;
      markSceneDirty();
    });
    renderNumberInput("Audio Reactivity", selectedLayer.audioAmount, 0, 6, 0.05, (value) => {
      selectedLayer.audioAmount = value;
      markSceneDirty();
    });
    renderColorInput("Color A", selectedLayer.colorA, (value) => {
      selectedLayer.colorA = value;
      markSceneDirty();
    });
    renderColorInput("Color B", selectedLayer.colorB, (value) => {
      selectedLayer.colorB = value;
      markSceneDirty();
    });
    getElementDefinition(selectedLayer.elementType).params.forEach((param) => renderParamControl(param, selectedLayer.params, false));
    return;
  }

  elements.inspectorTitle.textContent = "Settings";
  renderTextInput("Scene Name", state.scene.title, (value) => {
    state.scene.title = value || "new_scene";
    markSceneDirty();
  });
  renderColorInput("Background", state.scene.background, (value) => {
    state.scene.background = value;
    markSceneDirty();
  });
  renderNumberInput("Duration", state.scene.duration, 2, 60, 1, (value) => {
    state.scene.duration = value;
  });
}

function renderParamControl(param, target, isEffect) {
  if (param.type === "number") {
    renderNumberInput(param.label, target[param.key], param.min, param.max, param.step, (value) => {
      target[param.key] = value;
      markSceneDirty();
    });
  } else if (param.type === "color") {
    renderColorInput(param.label, target[param.key], (value) => {
      target[param.key] = value;
      markSceneDirty();
    });
  } else if (param.type === "text") {
    renderTextInput(param.label, target[param.key], (value) => {
      target[param.key] = value;
      markSceneDirty();
    });
  } else if (param.type === "select") {
    renderSelectInput(param.label, param.options, target[param.key], (value) => {
      target[param.key] = value;
      markSceneDirty();
    });
  }
}

function renderTextInput(label, value, onChange) {
  const row = document.createElement("div");
  row.className = "inspector-row";
  row.innerHTML = `<label>${label}</label><input type="text" value="${escapeHtml(value)}" />`;
  row.querySelector("input").addEventListener("input", (event) => onChange(event.target.value));
  elements.inspectorPane.appendChild(row);
}

function renderColorInput(label, value, onChange) {
  const row = document.createElement("div");
  row.className = "inspector-row";
  row.innerHTML = `<label>${label}</label><input type="color" value="${value}" />`;
  row.querySelector("input").addEventListener("input", (event) => onChange(event.target.value));
  elements.inspectorPane.appendChild(row);
}

function renderNumberInput(label, value, min, max, step, onChange) {
  const row = document.createElement("div");
  row.className = "inspector-row";
  row.innerHTML = `
    <label>${label}</label>
    <input type="range" min="${min}" max="${max}" step="${step}" value="${value}" />
    <span>${Number(value).toFixed(2)}</span>
  `;
  const input = row.querySelector("input");
  const readout = row.querySelector("span");
  input.addEventListener("input", (event) => {
    const nextValue = Number(event.target.value);
    readout.textContent = nextValue.toFixed(2);
    onChange(nextValue);
  });
  elements.inspectorPane.appendChild(row);
}

function renderSelectInput(label, options, value, onChange) {
  const row = document.createElement("div");
  row.className = "inspector-row";
  row.innerHTML = `<label>${label}</label><select>${options.map((option) => `<option value="${option}" ${option === value ? "selected" : ""}>${option}</option>`).join("")}</select>`;
  row.querySelector("select").addEventListener("change", (event) => onChange(event.target.value));
  elements.inspectorPane.appendChild(row);
}

function renderBlendModeInput(label, value, onChange) {
  renderSelectInput(label, BLEND_MODES, value, onChange);
}

function renderSettingsButtons() {
  const orientation = state.scene.width === state.scene.height
    ? "square"
    : state.scene.height > state.scene.width
      ? "portrait"
      : "landscape";

  elements.canvasPresetButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.canvasPreset === orientation);
  });
  elements.resolutionButtons.forEach((button) => {
    button.classList.toggle("active", Number(button.dataset.scale) === state.scene.export.scale);
  });
  elements.formatButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.format === state.scene.export.format);
    button.disabled = button.dataset.format === "mp4" && !getSupportedVideoMimeType("mp4");
  });
}

async function ensureAudio() {
  if (state.audioContext) {
    return;
  }
  state.audioContext = new AudioContext();
  state.analyser = state.audioContext.createAnalyser();
  state.analyser.fftSize = 2048;
  state.analyser.smoothingTimeConstant = state.scene.analysis.smoothing;
  state.gainNode = state.audioContext.createGain();
  state.exportDestination = state.audioContext.createMediaStreamDestination();
  state.gainNode.gain.value = state.scene.audio.gain;
  state.gainNode.connect(state.analyser);
  state.gainNode.connect(state.exportDestination);
  state.analyser.connect(state.audioContext.destination);
}

async function attachAudio(source, type) {
  await ensureAudio();
  stopMic();
  if (!state.mediaElementSource) {
    state.mediaElementSource = state.audioContext.createMediaElementSource(state.audioElement);
    state.mediaElementSource.connect(state.gainNode);
  }
  state.audioElement.src = source;
  state.scene.audio.type = type;
  state.scene.audio.url = type === "url" ? source : "";
  setStatus(type === "url" ? "audio url loaded" : "audio file loaded");
  await togglePlayback(true);
}

async function toggleMic() {
  if (state.mediaStream) {
    stopMic();
    setStatus("mic off");
    return;
  }
  await ensureAudio();
  try {
    state.mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    state.mediaStreamSource = state.audioContext.createMediaStreamSource(state.mediaStream);
    state.mediaStreamSource.connect(state.gainNode);
    state.playing = true;
    state.audioElement.pause();
    setStatus("mic live");
  } catch {
    setStatus("mic denied");
  }
}

function stopMic() {
  if (state.mediaStreamSource) {
    state.mediaStreamSource.disconnect();
    state.mediaStreamSource = null;
  }
  if (state.mediaStream) {
    state.mediaStream.getTracks().forEach((track) => track.stop());
    state.mediaStream = null;
  }
}

async function togglePlayback(forcePlay = false) {
  await ensureAudio();
  await state.audioContext.resume();
  if (!state.audioElement.src && !state.mediaStream) {
    setStatus("load audio or use mic");
    return;
  }

  if (state.mediaStream) {
    state.playing = !state.playing || forcePlay;
    setStatus(state.playing ? "mic monitoring" : "paused");
    return;
  }

  if (state.audioElement.paused || forcePlay) {
    if (state.audioElement.src && state.audioElement.currentTime < state.scene.export.clipStart) {
      state.audioElement.currentTime = state.scene.export.clipStart;
    }
    await state.audioElement.play();
    state.playing = true;
    setStatus("playing");
  } else {
    state.audioElement.pause();
    state.playing = false;
    setStatus("paused");
  }
}

function stopPlayback() {
  if (state.mediaStream) {
    state.playing = false;
    setStatus("mic stopped");
    return;
  }
  state.audioElement.pause();
  const clipStart = clampNumber(state.scene.export.clipStart, 0, 0, Math.max(0, state.scene.duration - 0.1));
  if (state.audioElement.src) {
    state.audioElement.currentTime = clipStart;
  }
  state.scrubTime = clipStart;
  state.playing = false;
  setStatus("stopped");
}

function tick() {
  const now = performance.now();
  state.lastFrameAt = now;

  if (state.analyser) {
    state.features = analyzeFrequencyData(state.analyser, state.features);
  }

  if (state.mediaStream) {
    state.scrubTime = (now / 1000) % state.scene.duration;
  } else if (!state.audioElement.paused) {
    state.scrubTime = state.audioElement.currentTime % state.scene.duration;
  }

  syncSceneToRenderer();
  visualizer.setFeatures(state.features);
  visualizer.setTime(state.scrubTime);
  visualizer.render();

  requestAnimationFrame(tick);
}

function syncSceneToRenderer() {
  if (!state.needsSceneSync) {
    return;
  }
  visualizer.setScene(state.scene);
  state.needsSceneSync = false;
  applyStageZoom();
  centerStageViewport();
}

async function exportCurrentFrame() {
  if (state.recording) {
    return;
  }
  await ensureAudio();
  await state.audioContext.resume();

  const clipStart = clampNumber(state.scene.export.clipStart, 0, 0, Math.max(0, state.scene.duration - 0.1));
  const clipDuration = clampNumber(state.scene.export.clipDuration, 6, 1, state.scene.duration);
  const stream = elements.stageCanvas.captureStream(state.scene.fps);

  if (state.exportDestination) {
    state.exportDestination.stream.getAudioTracks().forEach((track) => {
      stream.addTrack(track);
    });
  }

  const mimeType = getSupportedVideoMimeType(state.scene.export.format);
  if (!mimeType) {
    setStatus(`${state.scene.export.format} export is not supported in this browser`);
    return;
  }

  const recorder = new MediaRecorder(stream, { mimeType });
  const chunks = [];
  const previousLoop = state.audioElement.loop;
  const previousTime = state.audioElement.currentTime;
  const previousPlaying = !state.audioElement.paused;

  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) {
      chunks.push(event.data);
    }
  };

  recorder.onstop = () => {
    downloadBlob(
      new Blob(chunks, { type: mimeType }),
      `${slugify(state.scene.title)}_${clipStart.toFixed(1)}-${clipDuration.toFixed(1)}.${state.scene.export.format}`
    );
    state.recording = null;
    elements.exportButton.disabled = false;
    elements.exportButton.textContent = "Export Video";
    state.audioElement.loop = previousLoop;
    if (state.audioElement.src) {
      state.audioElement.currentTime = previousTime;
      if (previousPlaying) {
        state.audioElement.play().catch(() => {});
      } else {
        state.audioElement.pause();
      }
    }
    setStatus("video exported");
  };

  state.recording = { recorder };
  elements.exportButton.disabled = true;
  elements.exportButton.textContent = "Exporting...";
  setStatus("recording webm");
  recorder.start();

  if (state.audioElement.src) {
    state.audioElement.pause();
    state.audioElement.loop = false;
    state.audioElement.currentTime = clipStart;
    state.scrubTime = clipStart;
    await state.audioElement.play().catch(() => {});
  } else {
    state.scrubTime = clipStart;
  }

  setTimeout(() => {
    if (recorder.state !== "inactive") {
      recorder.stop();
    }
  }, clipDuration * 1000);
}

function exportSceneJson() {
  downloadBlob(new Blob([serializeScene(state.scene)], { type: "application/json" }), `${slugify(state.scene.title)}.json`);
}

function saveLocal() {
  localStorage.setItem(STORAGE_KEY, serializeScene(state.scene));
  setStatus("saved local");
}

function loadLocal() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    setStatus("no local save");
    return;
  }
  state.scene = parseScene(saved);
  state.selectedLayerId = state.scene.layers[0]?.id || "";
  state.selectedEffectId = "";
  markSceneDirty();
  renderAll();
  setStatus("loaded local");
}

async function copyEmbedUrl() {
  const url = `${window.location.origin}/embed?scene=${encodeScene(state.scene)}`;
  await navigator.clipboard.writeText(url);
  setStatus("embed url copied");
}

function moveLayer(layerId, delta) {
  const index = state.scene.layers.findIndex((layer) => layer.id === layerId);
  const nextIndex = index + delta;
  if (index < 0 || nextIndex < 0 || nextIndex >= state.scene.layers.length) {
    return;
  }
  const [layer] = state.scene.layers.splice(index, 1);
  state.scene.layers.splice(nextIndex, 0, layer);
  markSceneDirty();
  renderLayers();
}

function getSelectedLayer() {
  return state.scene.layers.find((layer) => layer.id === state.selectedLayerId) || null;
}

function getSelectedEffect() {
  const layer = getSelectedLayer();
  if (!layer || !state.selectedEffectId) {
    return null;
  }
  return layer.effects.find((effect) => effect.id === state.selectedEffectId) || null;
}

function markSceneDirty() {
  state.needsSceneSync = true;
}

function setStatus(text) {
  elements.statusReadout.textContent = text;
}

function renderPaneState() {
  const keys = Object.keys(state.collapsedPanes);
  keys.forEach((key) => {
    elements.editorGrid.dataset[`${key}Collapsed`] = String(state.collapsedPanes[key]);
    const pane = document.querySelector(`.${key}-pane`);
    if (pane) {
      pane.classList.toggle("is-collapsed", state.collapsedPanes[key]);
    }
    const button = elements.paneToggleButtons.find((item) => item.dataset.paneToggle === key);
    if (button) {
      button.textContent = state.collapsedPanes[key] ? "Show" : "Hide";
    }
    const restoreButton = elements.panelRestoreButtons.find((item) => item.dataset.paneRestore === key);
    if (restoreButton) {
      restoreButton.classList.toggle("is-visible", state.collapsedPanes[key]);
    }
  });
}

function startResizing(event, key) {
  if (window.innerWidth <= 1160) {
    return;
  }
  event.preventDefault();
  const startX = event.clientX;
  const root = document.documentElement;
  const variableMap = {
    left: "--left-pane-width",
    layers: "--layers-pane-width",
    settings: "--settings-pane-width"
  };
  const cssVar = variableMap[key];
  if (!cssVar) {
    return;
  }
  const startWidth = parseFloat(getComputedStyle(root).getPropertyValue(cssVar));

  function onMove(moveEvent) {
    const delta = moveEvent.clientX - startX;
    let nextWidth = startWidth;
    if (key === "left") {
      nextWidth = startWidth + delta;
    } else {
      nextWidth = startWidth + delta;
    }
    nextWidth = Math.max(160, Math.min(420, nextWidth));
    root.style.setProperty(cssVar, `${nextWidth}px`);
    centerStageViewport();
  }

  function onUp() {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
  }

  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
}

function bindDrawerToggle(button, key) {
  button.addEventListener("click", () => {
    setOpenDrawer(state.openDrawer === key ? "" : key);
  });
}

function setOpenDrawer(key) {
  state.openDrawer = key;
  renderDrawerState();
}

function renderDrawerState() {
  const sceneOpen = state.openDrawer === "scene";
  const exportOpen = state.openDrawer === "export";
  elements.sceneDrawer.classList.toggle("is-open", sceneOpen);
  elements.exportDrawer.classList.toggle("is-open", exportOpen);
  elements.sceneMenuButton.classList.toggle("is-open", sceneOpen);
  elements.exportMenuButton.classList.toggle("is-open", exportOpen);
}

function fitStageToViewport() {
  const viewport = elements.stageViewport;
  const widthRatio = (viewport.clientWidth - 48) / state.scene.width;
  const heightRatio = (viewport.clientHeight - 48) / state.scene.height;
  state.stageZoom = Math.max(0.35, Math.min(2.2, Math.min(widthRatio, heightRatio, 1)));
  applyStageZoom();
  centerStageViewport();
  renderSceneMeta();
}

function applyStageZoom() {
  elements.stageSurface.style.transform = `scale(${state.stageZoom})`;
  elements.stageSurface.style.width = `${state.scene.width}px`;
  elements.stageSurface.style.height = `${state.scene.height}px`;
}

function centerStageViewport() {
  const viewport = elements.stageViewport;
  const scaledWidth = state.scene.width * state.stageZoom;
  const scaledHeight = state.scene.height * state.stageZoom;
  const extraX = Math.max(0, (scaledWidth - viewport.clientWidth) / 2);
  const extraY = Math.max(0, (scaledHeight - viewport.clientHeight) / 2);
  viewport.scrollLeft = extraX;
  viewport.scrollTop = extraY;
}

function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function slugify(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));
}

function clampNumber(value, fallback, min, max) {
  const number = Number(value);
  if (Number.isNaN(number)) {
    return fallback;
  }
  return Math.max(min, Math.min(max, number));
}

function getSupportedVideoMimeType(format) {
  if (format === "mp4") {
    const candidates = [
      "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
      "video/mp4;codecs=h264,aac",
      "video/mp4"
    ];
    return candidates.find((candidate) => MediaRecorder.isTypeSupported(candidate)) || "";
  }

  const webmCandidates = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm"
  ];
  return webmCandidates.find((candidate) => MediaRecorder.isTypeSupported(candidate)) || "";
}
