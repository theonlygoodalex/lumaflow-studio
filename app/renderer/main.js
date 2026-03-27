(function () {
  var BRIDGE_ROOT = "http://127.0.0.1:3478";
  var PROPERTY_CONFIG = [
    { key: "zoom", label: "Zoom", min: 10, max: 1200, step: 1, unit: "%" },
    { key: "panX", label: "Pan X", min: -120, max: 120, step: 1, unit: "" },
    { key: "panY", label: "Pan Y", min: -120, max: 120, step: 1, unit: "" },
    { key: "orbitYaw", label: "Orbit Yaw", min: -180, max: 180, step: 1, unit: "deg" },
    { key: "orbitPitch", label: "Orbit Pitch", min: -180, max: 180, step: 1, unit: "deg" },
    { key: "roll", label: "Roll", min: -180, max: 180, step: 1, unit: "deg" },
    { key: "dolly", label: "Dolly", min: -600, max: 600, step: 1, unit: "" }
  ];

  var DEFAULT_CAMERA = {
    zoom: 100,
    panX: 0,
    panY: 0,
    orbitYaw: 0,
    orbitPitch: 0,
    roll: 0,
    dolly: 0
  };

  var state = {
    bridgeConnected: false,
    sharpCliAvailable: false,
    imageFile: null,
    sceneFile: null,
    sourceKind: "",
    shotId: "",
    plyPath: "",
    scenePath: "",
    sceneType: "",
    previewUrl: "",
    previewReady: false,
    duration: 4,
    fps: 24,
    compWidth: 1080,
    compHeight: 1350,
    orbitTarget: { x: 0, y: 0, z: 0 },
    pickOrbitTargetMode: false,
    timelineZoom: 140,
    currentTime: 0,
    playing: false,
    playStartedAt: 0,
    selectedProperty: "orbitYaw",
    renderQuality: "balanced",
    keyframes: createDefaultKeyframes(4),
    layers: [
      { id: "splat", name: "Splat Scene", type: "3D Gaussian Splat", active: true },
      { id: "camera", name: "Camera", type: "Animated Camera", active: true }
    ]
  };

  var imageInput = document.getElementById("imageInput");
  var sceneInput = document.getElementById("sceneInput");
  var sourceImageLabel = document.getElementById("sourceImageLabel");
  var shotStatusLabel = document.getElementById("shotStatusLabel");
  var outputLabel = document.getElementById("outputLabel");
  var bridgeBadge = document.getElementById("bridgeBadge");
  var bridgeDetailLabel = document.getElementById("bridgeDetailLabel");
  var viewportMeta = document.getElementById("viewportMeta");
  var previewFrame = document.getElementById("previewFrame");
  var viewportEmpty = document.getElementById("viewportEmpty");
  var timeSlider = document.getElementById("timeSlider");
  var currentTimeLabel = document.getElementById("currentTimeLabel");
  var durationLabel = document.getElementById("durationLabel");
  var propertySelect = document.getElementById("propertySelect");
  var propertySlider = document.getElementById("propertySlider");
  var propertySliderLabel = document.getElementById("propertySliderLabel");
  var propertyValueLabel = document.getElementById("propertyValueLabel");
  var selectedPropertyBadge = document.getElementById("selectedPropertyBadge");
  var cameraReadout = document.getElementById("cameraReadout");
  var layerList = document.getElementById("layerList");
  var timelineTracks = document.getElementById("timelineTracks");
  var timelineTicks = document.getElementById("timelineTicks");
  var timelineCanvas = document.getElementById("timelineCanvas");
  var logBox = document.getElementById("logBox");
  var durationInput = document.getElementById("durationInput");
  var fpsInput = document.getElementById("fpsInput");
  var compWidthInput = document.getElementById("compWidthInput");
  var compHeightInput = document.getElementById("compHeightInput");
  var renderQualitySelect = document.getElementById("renderQualitySelect");
  var statusBanner = document.getElementById("statusBanner");
  var statusBannerTitle = document.getElementById("statusBannerTitle");
  var statusBannerText = document.getElementById("statusBannerText");
  var compositionGuide = document.getElementById("compositionGuide");
  var compositionGuideLabel = document.getElementById("compositionGuideLabel");
  var timelineZoomInput = document.getElementById("timelineZoomInput");
  var bridgeRetryTimer = null;
  var dragState = null;

  state.autoStartTried = false;

  bindEvents();
  renderStaticUi();
  refreshBridgeStatus();
  window.addEventListener("message", onViewerMessage);

  window.sharpAeApp.onBridgeLog(function (chunk) {
    appendLog(chunk);
  });

  window.sharpAeApp.onBridgeStatus(function (payload) {
    if (payload && typeof payload.running === "boolean") {
      state.bridgeConnected = payload.running;
      renderBridgeBadge();
    }
    refreshBridgeStatus();
  });

  function bindEvents() {
    document.getElementById("pickImageButton").addEventListener("click", function () {
      imageInput.click();
    });

    document.getElementById("pickSceneButton").addEventListener("click", function () {
      sceneInput.click();
    });

    imageInput.addEventListener("change", function () {
      var file = imageInput.files && imageInput.files[0];
      state.imageFile = file || null;
      state.sceneFile = null;
      state.sourceKind = file ? "image" : "";
      sourceImageLabel.textContent = file ? file.name : "No source selected";
      shotStatusLabel.textContent = file ? "Ready to generate splat" : "Waiting for source";
      appendLog(file ? "Loaded source image: " + file.name : "Cleared source image.");
    });

    sceneInput.addEventListener("change", function () {
      var file = sceneInput.files && sceneInput.files[0];
      if (!file) {
        state.sceneFile = null;
        if (!state.imageFile) {
          state.sourceKind = "";
          sourceImageLabel.textContent = "No source selected";
          shotStatusLabel.textContent = "Waiting for source";
        }
        return;
      }

      state.imageFile = null;
      state.sceneFile = file;
      state.sourceKind = "scene";
      sourceImageLabel.textContent = file.name;
      shotStatusLabel.textContent = "Ready to import splat";
      appendLog("Loaded scene file: " + file.name);
      importSceneFile();
    });

    document.getElementById("generateButton").addEventListener("click", generateSplat);
    document.getElementById("renderButton").addEventListener("click", renderSequence);
    document.getElementById("refreshStatusButton").addEventListener("click", refreshBridgeStatus);
    document.getElementById("installExtensionButton").addEventListener("click", installExtension);
    document.getElementById("openExtensionFolderButton").addEventListener("click", function () {
      window.sharpAeApp.openExtensionFolder();
    });
    document.getElementById("fitViewButton").addEventListener("click", function () {
      postPreviewCamera({
        zoom: 135,
        panX: 0,
        panY: 0,
        orbitYaw: 0,
        orbitPitch: 0,
        roll: 0,
        dolly: 8
      });
    });
    document.getElementById("resetCameraButton").addEventListener("click", resetCameraAtCurrentTime);
    document.getElementById("pickOrbitTargetButton").addEventListener("click", function () {
      state.pickOrbitTargetMode = !state.pickOrbitTargetMode;
      renderPickTargetButton();
      postPreviewControl({
        type: "sharp-set-pick-target-mode",
        enabled: state.pickOrbitTargetMode
      });
      appendLog(state.pickOrbitTargetMode ? "Pick a pivot point in the viewport." : "Stopped picking pivot point.");
    });
    document.getElementById("resetOrbitTargetButton").addEventListener("click", function () {
      state.orbitTarget = { x: 0, y: 0, z: 0 };
      state.pickOrbitTargetMode = false;
      renderPickTargetButton();
      syncUiToTime();
      postPreviewControl({
        type: "sharp-reset-orbit-target"
      });
      appendLog("Reset orbit pivot to the scene center.");
    });
    document.getElementById("playButton").addEventListener("click", togglePlayback);
    document.getElementById("addKeyframeButton").addEventListener("click", function () {
      setKeyframe(state.selectedProperty, getCurrentCamera()[state.selectedProperty]);
    });
    document.getElementById("deleteKeyframeButton").addEventListener("click", function () {
      deleteKeyframe(state.selectedProperty, state.currentTime);
    });
    document.getElementById("resetPropertyButton").addEventListener("click", function () {
      updateSelectedPropertyValue(DEFAULT_CAMERA[state.selectedProperty]);
    });
    document.getElementById("copyLogButton").addEventListener("click", copyLog);
    document.getElementById("clearLogButton").addEventListener("click", function () {
      logBox.value = "";
    });
    cameraReadout.addEventListener("mousedown", onValueDragStart);
    propertyValueLabel.addEventListener("mousedown", onValueDragStart);
    window.addEventListener("mousemove", onValueDragMove);
    window.addEventListener("mouseup", onValueDragEnd);

    timeSlider.addEventListener("input", function () {
      state.currentTime = parseFloat(timeSlider.value);
      state.playing = false;
      syncUiToTime();
    });

    durationInput.addEventListener("change", function () {
      var nextDuration = clampNumber(parseFloat(durationInput.value), 1, 20, 4);
      rescaleTimeline(nextDuration);
    });

    fpsInput.addEventListener("change", function () {
      state.fps = clampNumber(parseFloat(fpsInput.value), 12, 60, 24);
      fpsInput.value = String(state.fps);
      appendLog("Timeline fps set to " + state.fps + ".");
    });

    compWidthInput.addEventListener("change", function () {
      state.compWidth = clampNumber(parseFloat(compWidthInput.value), 128, 8192, 1080);
      compWidthInput.value = String(Math.round(state.compWidth));
      updateCompositionGuide();
      appendLog("Composition width set to " + Math.round(state.compWidth) + " px.");
    });

    compHeightInput.addEventListener("change", function () {
      state.compHeight = clampNumber(parseFloat(compHeightInput.value), 128, 8192, 1350);
      compHeightInput.value = String(Math.round(state.compHeight));
      updateCompositionGuide();
      appendLog("Composition height set to " + Math.round(state.compHeight) + " px.");
    });

    renderQualitySelect.addEventListener("change", function () {
      state.renderQuality = renderQualitySelect.value;
      outputLabel.textContent = renderQualitySelect.options[renderQualitySelect.selectedIndex].text + " PNG sequence";
    });

    timelineZoomInput.addEventListener("input", function () {
      state.timelineZoom = clampNumber(parseFloat(timelineZoomInput.value), 80, 360, 140);
      timelineZoomInput.value = String(state.timelineZoom);
      renderTimelineTicks();
      renderTimeline();
    });

    propertySelect.addEventListener("change", function () {
      state.selectedProperty = propertySelect.value;
      renderInspector();
      renderTimeline();
    });

    propertySlider.addEventListener("input", function () {
      updateSelectedPropertyValue(parseFloat(propertySlider.value));
    });

    previewFrame.addEventListener("load", function () {
      state.previewReady = true;
      syncUiToTime();
    });
  }

  async function refreshBridgeStatus() {
    var status = await window.sharpAeApp.getStatus();
    state.bridgeConnected = Boolean(status.bridgeRunning);
    state.sharpCliAvailable = Boolean(status.sharpCliAvailable);
    bridgeDetailLabel.textContent = status.bridgeLastError || (state.bridgeConnected ? "Connected to local engine" : "Trying to reconnect");
    renderBridgeBadge();
    renderStatusBanner();

    if (!state.bridgeConnected && !state.autoStartTried) {
      state.autoStartTried = true;
      await ensureBridge({ silentOnSuccess: true, suppressAlerts: true });
      return;
    }

    scheduleBridgeRetry();

    appendLog(
      state.bridgeConnected
        ? "Bridge connected. SHARP is ready."
        : "Bridge not connected yet. The app will keep trying."
    );
  }

  async function ensureBridge(options) {
    options = options || {};
    var status = await window.sharpAeApp.getStatus();
    if (status.bridgeRunning) {
      state.bridgeConnected = true;
      state.sharpCliAvailable = Boolean(status.sharpCliAvailable);
      bridgeDetailLabel.textContent = status.bridgeLastError || "Connected to local engine";
      renderBridgeBadge();
      renderStatusBanner();
      clearBridgeRetry();
      return true;
    }

    var started = await window.sharpAeApp.startBridge();
    state.bridgeConnected = Boolean(started.ok);
    bridgeDetailLabel.textContent = started.ok ? "Connected to local engine" : (started.error || "Bridge unavailable");
    renderBridgeBadge();
    renderStatusBanner(started.ok ? "Connected" : "Bridge unavailable", started.ok ? "SHARP is ready." : (started.error || "Could not start the SHARP bridge."));
    if (!started.ok) {
      appendLog(started.error || "Could not start the SHARP bridge.");
      scheduleBridgeRetry();
      if (!options.suppressAlerts) {
        renderStatusBanner("Bridge unavailable", started.error || "Could not start the SHARP bridge.");
      }
      return false;
    }

    clearBridgeRetry();
    if (!options.silentOnSuccess) {
      appendLog(started.alreadyRunning ? "Using existing SHARP bridge." : "Started SHARP bridge.");
    }
    return true;
  }

  async function installExtension() {
    appendLog("Installing the After Effects panel...");
    var result = await window.sharpAeApp.installExtension();
    appendLog("Installed AE panel to " + result.extensionPath);
  }

  async function generateSplat() {
    if (state.sourceKind === "scene" && state.scenePath) {
      renderStatusBanner("Scene ready", "This splat is already imported. You can preview it or render it now.");
      appendLog("This scene is already imported. No SHARP generation is needed.");
      return;
    }

    if (!state.imageFile) {
      appendLog("Choose an image first.");
      renderStatusBanner("No image selected", "Import an image before generating the splat.");
      window.alert("Import an image first.");
      return;
    }

    if (!(await ensureBridge())) {
      return;
    }

    shotStatusLabel.textContent = "Running SHARP…";
    renderStatusBanner("Generating", "Uploading image and running SHARP. This can take a minute the first time.");
    appendLog("Uploading image and generating SHARP splat...");

    var formData = new FormData();
    formData.append("image", state.imageFile);

    try {
      var response = await fetch(BRIDGE_ROOT + "/api/generate", {
        method: "POST",
        body: formData
      });
      var payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || "Generation failed.");
      }

      state.shotId = payload.shotId;
      state.plyPath = payload.plyPath;
      state.scenePath = payload.plyPath;
      state.sceneType = "ply";
      state.previewUrl = BRIDGE_ROOT + "/api/preview-data?path=" + encodeURIComponent(payload.plyPath);
      state.previewReady = false;
      shotStatusLabel.textContent = "Splat ready";
      viewportMeta.textContent = payload.plyPath;
      loadPreview(payload.plyPath);
      renderStatusBanner("Splat ready", "The viewport is now showing the generated SHARP scene.");
      appendLog("Generated splat:\n" + payload.plyPath);
      if (payload.logs) {
        appendLog(payload.logs);
      }
    } catch (error) {
      shotStatusLabel.textContent = "Generation failed";
      renderStatusBanner("Generation failed", error.message || String(error));
      appendLog(error.message || String(error));
    }
  }

  async function importSceneFile() {
    if (!state.sceneFile) {
      return;
    }

    if (!(await ensureBridge({ suppressAlerts: true }))) {
      shotStatusLabel.textContent = "Import failed";
      renderStatusBanner("Bridge unavailable", "Start or reconnect the local engine before importing a splat.");
      return;
    }

    shotStatusLabel.textContent = "Importing splat…";
    renderStatusBanner("Importing", "Copying the scene into the project and preparing the live preview.");
    appendLog("Importing existing splat file...");

    var formData = new FormData();
    formData.append("scene", state.sceneFile);

    try {
      var response = await fetch(BRIDGE_ROOT + "/api/import-scene", {
        method: "POST",
        body: formData
      });
      var payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || "Import failed.");
      }

      state.shotId = payload.shotId;
      state.scenePath = payload.scenePath;
      state.sceneType = payload.sceneType || sceneExtension(payload.scenePath);
      state.plyPath = payload.plyPath || "";
      state.previewReady = false;
      viewportMeta.textContent = payload.scenePath;
      loadPreview(payload.scenePath);

      if (state.sceneType === "ply") {
        shotStatusLabel.textContent = "PLY ready";
        renderStatusBanner("PLY ready", "Imported PLY. You can preview it and render a PNG sequence.");
      } else {
        shotStatusLabel.textContent = "Preview ready";
        renderStatusBanner(
          "Preview ready",
          "Imported " + state.sceneType.toUpperCase() + ". Live preview works now; PNG export currently requires a PLY file."
        );
      }

      appendLog("Imported scene:\n" + payload.scenePath);
    } catch (error) {
      shotStatusLabel.textContent = "Import failed";
      renderStatusBanner("Import failed", error.message || String(error));
      appendLog(error.message || String(error));
    }
  }

  function loadPreview(scenePath) {
    viewportEmpty.style.display = "none";
    previewFrame.style.display = "block";
    previewFrame.src =
      "./spark-viewer.html?v=" +
      Date.now() +
      "&plyUrl=" +
      encodeURIComponent(BRIDGE_ROOT + "/api/scene-file?path=" + encodeURIComponent(scenePath));
  }

  async function renderSequence() {
    if (!state.scenePath || !state.shotId) {
      appendLog("Import or generate a splat first.");
      return;
    }

    if (state.sceneType && state.sceneType !== "ply") {
      appendLog("PNG export currently requires a PLY file.");
      renderStatusBanner(
        "PLY required for export",
        "This imported " + state.sceneType.toUpperCase() + " preview can be viewed, but PNG export still requires a PLY file."
      );
      return;
    }

    if (!(await ensureBridge())) {
      return;
    }

    appendLog("Rendering PNG sequence...");
    var comp = buildRenderComp();

    try {
      var response = await fetch(BRIDGE_ROOT + "/api/render-sequence", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          shotId: state.shotId + "-standalone",
          plyPath: state.scenePath,
          comp: comp,
          renderQuality: state.renderQuality,
          imageFormat: "png"
        })
      });
      var payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || "Render failed.");
      }

      appendLog("Rendered sequence to:\n" + payload.renderDir);
      appendLog(
        "Frames: " +
          payload.frames.length +
          " | Format: " +
          (payload.imageFormat || "png") +
          " | Budget: " +
          payload.pointBudget
      );
      shotStatusLabel.textContent = "Render complete";
      renderStatusBanner("Render complete", "Saved PNG frames to " + payload.renderDir);
    } catch (error) {
      appendLog(error.message || String(error));
      shotStatusLabel.textContent = "Render failed";
      renderStatusBanner("Render failed", error.message || String(error));
    }
  }

  function buildRenderComp() {
    var frameCount = Math.max(1, Math.floor(state.duration * state.fps) + 1);
    var frames = [];
    for (var index = 0; index < frameCount; index += 1) {
      var time = index / state.fps;
      frames.push(buildCameraAtTime(time));
    }

    return {
      width: Math.round(state.compWidth),
      height: Math.round(state.compHeight),
      fps: state.fps,
      duration: state.duration,
      frameCount: frameCount,
      frames: frames
    };
  }

  function buildCameraAtTime(time) {
    var camera = {};
    for (var index = 0; index < PROPERTY_CONFIG.length; index += 1) {
      var property = PROPERTY_CONFIG[index];
      camera[property.key] = evaluatePropertyAtTime(property.key, time);
    }
    camera.time = time;
    camera.orbitTargetX = state.orbitTarget.x;
    camera.orbitTargetY = state.orbitTarget.y;
    camera.orbitTargetZ = state.orbitTarget.z;
    return camera;
  }

  function evaluatePropertyAtTime(key, time) {
    var keys = state.keyframes[key] || [];
    if (!keys.length) {
      return DEFAULT_CAMERA[key];
    }

    if (time <= keys[0].time) {
      return keys[0].value;
    }

    if (time >= keys[keys.length - 1].time) {
      return keys[keys.length - 1].value;
    }

    for (var index = 0; index < keys.length - 1; index += 1) {
      var left = keys[index];
      var right = keys[index + 1];
      if (time < left.time || time > right.time) {
        continue;
      }

      var span = right.time - left.time;
      if (span <= 0.0001) {
        return right.value;
      }

      var t = (time - left.time) / span;
      return left.value + (right.value - left.value) * t;
    }

    return DEFAULT_CAMERA[key];
  }

  function updateSelectedPropertyValue(value) {
    setKeyframe(state.selectedProperty, value);
    syncUiToTime();
  }

  function setKeyframe(key, value) {
    var roundedTime = roundTime(state.currentTime);
    var list = state.keyframes[key] || [];
    var replaced = false;

    for (var index = 0; index < list.length; index += 1) {
      if (Math.abs(list[index].time - roundedTime) < 0.0001) {
        list[index].value = value;
        replaced = true;
        break;
      }
    }

    if (!replaced) {
      list.push({ time: roundedTime, value: value });
      list.sort(function (a, b) {
        return a.time - b.time;
      });
    }

    state.keyframes[key] = list;
    appendLog("Set keyframe: " + labelForProperty(key) + " = " + formatPropertyValue(key, value) + " at " + roundedTime.toFixed(2) + "s");
    renderTimeline();
    renderInspector();
    renderCameraReadout();
    postPreviewCamera(getCurrentCamera());
  }

  function deleteKeyframe(key, time) {
    var list = state.keyframes[key] || [];
    var roundedTime = roundTime(time);
    var next = list.filter(function (entry) {
      return Math.abs(entry.time - roundedTime) > 0.0001;
    });

    if (!next.length) {
      next = [
        { time: 0, value: DEFAULT_CAMERA[key] },
        { time: state.duration, value: DEFAULT_CAMERA[key] }
      ];
    }

    state.keyframes[key] = next;
    appendLog("Deleted keyframe for " + labelForProperty(key) + " at " + roundedTime.toFixed(2) + "s");
    syncUiToTime();
  }

  function resetCameraAtCurrentTime() {
    for (var index = 0; index < PROPERTY_CONFIG.length; index += 1) {
      var property = PROPERTY_CONFIG[index];
      setKeyframe(property.key, DEFAULT_CAMERA[property.key]);
    }
    appendLog("Reset camera values at the current frame.");
  }

  function togglePlayback() {
    state.playing = !state.playing;
    document.getElementById("playButton").textContent = state.playing ? "Pause" : "Play";
    if (!state.playing) {
      return;
    }

    state.playStartedAt = performance.now() - state.currentTime * 1000;
    requestAnimationFrame(tickPlayback);
  }

  function tickPlayback(now) {
    if (!state.playing) {
      return;
    }

    state.currentTime = Math.min(state.duration, (now - state.playStartedAt) / 1000);
    if (state.currentTime >= state.duration) {
      state.playing = false;
      document.getElementById("playButton").textContent = "Play";
    }

    syncUiToTime();
    if (state.playing) {
      requestAnimationFrame(tickPlayback);
    }
  }

  function syncUiToTime() {
    state.currentTime = clampNumber(state.currentTime, 0, state.duration, 0);
    timeSlider.max = String(state.duration);
    timeSlider.value = String(state.currentTime);
    currentTimeLabel.textContent = state.currentTime.toFixed(2) + "s";
    durationLabel.textContent = state.duration.toFixed(2) + "s";
    renderTimeline();
    renderInspector();
    renderCameraReadout();
    postPreviewCamera(getCurrentCamera());
  }

  function renderStaticUi() {
    durationInput.value = String(state.duration);
    fpsInput.value = String(state.fps);
    compWidthInput.value = String(state.compWidth);
    compHeightInput.value = String(state.compHeight);
    renderQualitySelect.value = state.renderQuality;
    timelineZoomInput.value = String(state.timelineZoom);
    outputLabel.textContent = "Balanced PNG sequence";

    propertySelect.innerHTML = "";
    for (var index = 0; index < PROPERTY_CONFIG.length; index += 1) {
      var property = PROPERTY_CONFIG[index];
      var option = document.createElement("option");
      option.value = property.key;
      option.textContent = property.label;
      propertySelect.appendChild(option);
    }

    renderBridgeBadge();
    renderLayers();
    renderTimelineTicks();
    updateCompositionGuide();
    renderPickTargetButton();
    syncUiToTime();
  }

  function renderBridgeBadge() {
    if (state.bridgeConnected && state.sharpCliAvailable) {
      bridgeBadge.textContent = "Bridge ready";
      bridgeBadge.style.color = "var(--good)";
      return;
    }

    bridgeBadge.textContent = state.bridgeConnected ? "Engine missing SHARP" : "Bridge offline";
    bridgeBadge.style.color = state.bridgeConnected ? "var(--danger)" : "var(--muted)";
  }

  function renderStatusBanner(title, text) {
    var bannerTitle = title;
    var bannerText = text;

    if (!bannerTitle) {
      if (state.bridgeConnected && state.sharpCliAvailable) {
        statusBanner.className = "status-banner hidden";
        return;
      }

      bannerTitle = state.bridgeConnected ? "SHARP missing" : "Bridge offline";
      bannerText = state.bridgeConnected
        ? "The helper app is running, but the SHARP CLI could not be found."
        : "The app is trying to reconnect to the local SHARP engine.";
    }

    statusBanner.className =
      "status-banner" +
      (bannerTitle === "Splat ready" ||
      bannerTitle === "PLY ready" ||
      bannerTitle === "Preview ready" ||
      bannerTitle === "Render complete" ||
      bannerTitle === "Connected"
        ? " ok"
        : "");
    statusBannerTitle.textContent = bannerTitle;
    statusBannerText.textContent = bannerText || "";
  }

  function scheduleBridgeRetry() {
    if (state.bridgeConnected || bridgeRetryTimer) {
      return;
    }

    bridgeRetryTimer = window.setTimeout(async function () {
      bridgeRetryTimer = null;
      await ensureBridge({ silentOnSuccess: true, suppressAlerts: true });
      if (!state.bridgeConnected) {
        scheduleBridgeRetry();
      }
    }, 1500);
  }

  function clearBridgeRetry() {
    if (!bridgeRetryTimer) {
      return;
    }

    window.clearTimeout(bridgeRetryTimer);
    bridgeRetryTimer = null;
  }

  function renderLayers() {
    layerList.innerHTML = "";
    state.layers.forEach(function (layer) {
      var row = document.createElement("button");
      row.type = "button";
      row.className = "layer-row" + (layer.id === "camera" ? " active" : "");
      row.innerHTML = "<strong>" + escapeHtml(layer.name) + "</strong><span>" + escapeHtml(layer.type) + "</span>";
      layerList.appendChild(row);
    });
  }

  function renderTimelineTicks() {
    timelineTicks.innerHTML = "";
    timelineCanvas.style.setProperty("--timeline-width", timelineWidth() + "px");
    for (var index = 0; index < 5; index += 1) {
      var tick = document.createElement("span");
      tick.textContent = ((state.duration / 4) * index).toFixed(1) + "s";
      timelineTicks.appendChild(tick);
    }
  }

  function renderTimeline() {
    timelineTracks.innerHTML = "";
    PROPERTY_CONFIG.forEach(function (property) {
      var row = document.createElement("div");
      row.className = "track-row" + (property.key === state.selectedProperty ? " active" : "");
      row.addEventListener("click", function () {
        state.selectedProperty = property.key;
        renderInspector();
        renderTimeline();
      });

      var meta = document.createElement("div");
      meta.className = "track-meta";
      meta.innerHTML = "<strong>" + escapeHtml(property.label) + "</strong><span>" + formatPropertyValue(property.key, evaluatePropertyAtTime(property.key, state.currentTime)) + "</span>";

      var lane = document.createElement("div");
      lane.className = "track-lane";

      var playhead = document.createElement("div");
      playhead.className = "playhead";
      playhead.style.left = timelinePosition(state.currentTime) + "px";
      lane.appendChild(playhead);

      (state.keyframes[property.key] || []).forEach(function (entry) {
        var key = document.createElement("div");
        key.className = "keyframe";
        key.style.left = timelinePosition(entry.time) + "px";
        lane.appendChild(key);
      });

      row.appendChild(meta);
      row.appendChild(lane);
      timelineTracks.appendChild(row);
    });
  }

  function renderInspector() {
    var config = configForProperty(state.selectedProperty);
    var value = evaluatePropertyAtTime(state.selectedProperty, state.currentTime);
    propertySelect.value = state.selectedProperty;
    selectedPropertyBadge.textContent = config.label;
    propertySliderLabel.textContent = config.label;
    propertySlider.min = String(config.min);
    propertySlider.max = String(config.max);
    propertySlider.step = String(config.step);
    propertySlider.value = String(value);
    propertyValueLabel.textContent = formatPropertyValue(state.selectedProperty, value);
    propertyValueLabel.className = "draggable-value";
    propertyValueLabel.dataset.property = state.selectedProperty;
  }

  function renderCameraReadout() {
    var camera = getCurrentCamera();
    cameraReadout.innerHTML = "";
    PROPERTY_CONFIG.forEach(function (property) {
      var row = document.createElement("div");
      row.className = "camera-row";
      row.innerHTML =
        "<span>" + escapeHtml(property.label) + "</span><strong class=\"draggable-value\" data-property=\"" + escapeHtml(property.key) + "\">" + escapeHtml(formatPropertyValue(property.key, camera[property.key])) + "</strong>";
      cameraReadout.appendChild(row);
    });

    var pivotRow = document.createElement("div");
    pivotRow.className = "camera-row";
    pivotRow.innerHTML =
      "<span>Orbit Pivot</span><strong>" +
      escapeHtml(
        state.orbitTarget.x.toFixed(2) +
          ", " +
          state.orbitTarget.y.toFixed(2) +
          ", " +
          state.orbitTarget.z.toFixed(2)
      ) +
      "</strong>";
    cameraReadout.appendChild(pivotRow);
  }

  function getCurrentCamera() {
    return buildCameraAtTime(state.currentTime);
  }

  function postPreviewCamera(camera) {
    if (!state.previewReady || !previewFrame.contentWindow) {
      return;
    }

    previewFrame.contentWindow.postMessage({
      type: "sharp-preview-frame",
      camera: camera
    }, "*");
  }

  function postPreviewControl(payload) {
    if (!state.previewReady || !previewFrame.contentWindow) {
      return;
    }
    previewFrame.contentWindow.postMessage(payload, "*");
  }

  function rescaleTimeline(nextDuration) {
    var currentDuration = state.duration;
    if (Math.abs(nextDuration - currentDuration) < 0.0001) {
      return;
    }

    PROPERTY_CONFIG.forEach(function (property) {
      state.keyframes[property.key] = (state.keyframes[property.key] || []).map(function (entry) {
        var normalized = currentDuration <= 0.0001 ? 0 : entry.time / currentDuration;
        return {
          time: roundTime(normalized * nextDuration),
          value: entry.value
        };
      });
    });

    state.duration = nextDuration;
    state.currentTime = Math.min(state.currentTime, state.duration);
    durationInput.value = String(state.duration);
    renderTimelineTicks();
    syncUiToTime();
    appendLog("Timeline duration set to " + state.duration.toFixed(2) + " seconds.");
  }

  function createDefaultKeyframes(duration) {
    var keyframes = {};
    PROPERTY_CONFIG.forEach(function (property) {
      keyframes[property.key] = [
        { time: 0, value: DEFAULT_CAMERA[property.key] },
        { time: duration, value: DEFAULT_CAMERA[property.key] }
      ];
    });
    return keyframes;
  }

  function configForProperty(key) {
    for (var index = 0; index < PROPERTY_CONFIG.length; index += 1) {
      if (PROPERTY_CONFIG[index].key === key) {
        return PROPERTY_CONFIG[index];
      }
    }
    return PROPERTY_CONFIG[0];
  }

  function labelForProperty(key) {
    return configForProperty(key).label;
  }

  function onValueDragStart(event) {
    var target = event.target;
    if (!target || !target.classList || !target.classList.contains("draggable-value")) {
      return;
    }

    var property = target.dataset.property;
    if (!property) {
      return;
    }

    dragState = {
      property: property,
      startX: event.clientX,
      startValue: evaluatePropertyAtTime(property, state.currentTime)
    };
    state.selectedProperty = property;
    renderInspector();
    renderTimeline();
    event.preventDefault();
  }

  function onValueDragMove(event) {
    if (!dragState) {
      return;
    }

    var config = configForProperty(dragState.property);
    var nextValue = dragState.startValue + (event.clientX - dragState.startX) * dragSensitivity(dragState.property);
    nextValue = clampNumber(nextValue, config.min, config.max, dragState.startValue);
    setKeyframe(dragState.property, nextValue);
  }

  function onValueDragEnd() {
    dragState = null;
  }

  function dragSensitivity(property) {
    if (property === "zoom") {
      return 0.5;
    }
    if (property === "orbitYaw" || property === "orbitPitch" || property === "roll") {
      return 0.2;
    }
    if (property === "dolly") {
      return 0.35;
    }
    return 0.25;
  }

  function formatPropertyValue(key, value) {
    if (key === "zoom") {
      return Math.round(value) + "%";
    }
    if (key === "orbitYaw" || key === "orbitPitch" || key === "roll") {
      return value.toFixed(1) + "deg";
    }
    return value.toFixed(1);
  }

  function toPercent(time, duration) {
    if (duration <= 0.0001) {
      return 0;
    }
    return Math.max(0, Math.min(100, (time / duration) * 100));
  }

  function timelineWidth() {
    return Math.max(640, Math.round(state.duration * state.timelineZoom));
  }

  function timelinePosition(time) {
    if (state.duration <= 0.0001) {
      return 0;
    }
    return Math.max(0, Math.min(timelineWidth(), (time / state.duration) * timelineWidth()));
  }

  function clampNumber(value, min, max, fallback) {
    if (Number.isNaN(value)) {
      return fallback;
    }
    return Math.max(min, Math.min(max, value));
  }

  function roundTime(value) {
    return Math.round(value * 1000) / 1000;
  }

  function updateCompositionGuide() {
    var width = Math.max(128, Math.round(state.compWidth || 1080));
    var height = Math.max(128, Math.round(state.compHeight || 1350));
    compositionGuide.style.setProperty("--comp-width", String(width));
    compositionGuide.style.setProperty("--comp-height", String(height));
    compositionGuide.style.setProperty("--comp-ratio", String(width / height));
    compositionGuideLabel.textContent = width + " × " + height;
  }

  function renderPickTargetButton() {
    var button = document.getElementById("pickOrbitTargetButton");
    button.textContent = state.pickOrbitTargetMode ? "Picking Pivot…" : "Pick Pivot";
    button.className = state.pickOrbitTargetMode ? "primary" : "";
  }

  function onViewerMessage(event) {
    var data = event.data;
    if (!data || data.type !== "sharp-orbit-target-picked" || !data.target) {
      return;
    }

    state.orbitTarget = {
      x: data.target.x || 0,
      y: data.target.y || 0,
      z: data.target.z || 0
    };
    state.pickOrbitTargetMode = false;
    renderPickTargetButton();
    syncUiToTime();
    appendLog(
      "Orbit pivot set to " +
        state.orbitTarget.x.toFixed(2) +
        ", " +
        state.orbitTarget.y.toFixed(2) +
        ", " +
        state.orbitTarget.z.toFixed(2) +
        "."
    );
  }

  function appendLog(message) {
    if (!message) {
      return;
    }
    var normalized = String(message).trim();
    if (!normalized) {
      return;
    }
    logBox.value = normalized + "\n\n" + logBox.value;
  }

  async function copyLog() {
    try {
      await navigator.clipboard.writeText(logBox.value);
      appendLog("Copied status to clipboard.");
    } catch (_error) {
      appendLog("Could not copy status from this environment.");
    }
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function sceneExtension(filePath) {
    var parts = String(filePath || "").split(".");
    if (parts.length < 2) {
      return "";
    }
    return parts[parts.length - 1].toLowerCase();
  }
})();
