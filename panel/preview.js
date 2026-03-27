(function () {
  var params = new URLSearchParams(window.location.search);
  var previewUrl = params.get("previewUrl");
  var plyPath = params.get("plyPath");
  var embedMode = params.get("embed") === "1";
  var meta = document.getElementById("meta");
  var canvas = document.getElementById("canvas");
  var context = canvas.getContext("2d", { alpha: true });
  var hud = document.getElementById("hud");
  var viewport = document.getElementById("viewport");
  var bgMode = document.getElementById("bgMode");
  var pointBudgetSelect = document.getElementById("pointBudgetSelect");
  var brightnessRange = document.getElementById("brightnessRange");
  var sizeRange = document.getElementById("sizeRange");
  var opacityRange = document.getElementById("opacityRange");
  var depthRange = document.getElementById("depthRange");
  var moveMode = document.getElementById("moveMode");
  var resetViewButton = document.getElementById("resetViewButton");
  var fitViewButton = document.getElementById("fitViewButton");

  if (embedMode) {
    document.body.classList.add("embed");
  }

  var state = {
    yaw: 0,
    pitch: 0,
    roll: 0,
    zoom: 1,
    panX: 0,
    panY: 0,
    dolly: 0,
    dragging: false,
    dragMode: "orbit",
    lastX: 0,
    lastY: 0,
    points: [],
    sampleCount: 0,
    brightness: 1.8,
    sizeBoost: 1.5,
    opacityBoost: 1.7,
    depthBoost: 1.5,
    backgroundMode: "dark",
    pointBudget: 25000
  };

  applyBackgroundMode();
  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("message", onPreviewMessage);
  viewport.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  viewport.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("keydown", onKeyDown);
  bgMode.addEventListener("change", function () {
    state.backgroundMode = bgMode.value;
    applyBackgroundMode();
    render();
  });
  pointBudgetSelect.addEventListener("change", function () {
    state.pointBudget = parseInt(pointBudgetSelect.value, 10);
    loadPreviewData(previewUrl).catch(function (error) {
      meta.textContent = "Preview failed to load.";
      hud.textContent = error && error.message ? error.message : String(error);
    });
  });
  brightnessRange.addEventListener("input", function () {
    state.brightness = parseFloat(brightnessRange.value);
    render();
  });
  sizeRange.addEventListener("input", function () {
    state.sizeBoost = parseFloat(sizeRange.value);
    render();
  });
  opacityRange.addEventListener("input", function () {
    state.opacityBoost = parseFloat(opacityRange.value);
    render();
  });
  depthRange.addEventListener("input", function () {
    state.depthBoost = parseFloat(depthRange.value);
    render();
  });
  resetViewButton.addEventListener("click", function () {
    resetView();
    render();
  });
  fitViewButton.addEventListener("click", function () {
    fitView();
    render();
  });

  if (!previewUrl) {
    meta.textContent = "No preview URL provided.";
  } else {
    loadPreviewData(previewUrl).catch(function (error) {
      meta.textContent = "Preview failed to load.";
      hud.textContent = error && error.message ? error.message : String(error);
    });
  }

  function resize() {
    canvas.width = Math.max(320, viewport.clientWidth);
    canvas.height = Math.max(240, viewport.clientHeight);
    render();
  }

  function onPreviewMessage(event) {
    var data = event.data;
    if (!data || data.type !== "sharp-preview-frame" || !data.camera) {
      return;
    }

    state.zoom = Math.max(0.25, Math.min(4, (data.camera.zoom || 100) / 100));
    state.panX = (data.camera.panX || 0) / 100;
    state.panY = (data.camera.panY || 0) / 100;
    state.yaw = ((data.camera.orbitYaw || 0) * Math.PI) / 180;
    state.pitch = ((data.camera.orbitPitch || 0) * Math.PI) / 180;
    state.roll = ((data.camera.roll || 0) * Math.PI) / 180;
    state.dolly = data.camera.dolly || 0;
    render();
  }

  async function loadPreviewData(url) {
    meta.textContent = plyPath || "Loading preview data...";
    hud.textContent = "Fetching SHARP preview data...";
    var requestUrl = new URL(url, window.location.href);
    requestUrl.searchParams.set("maxPoints", String(state.pointBudget));
    hud.textContent = "Fetching SHARP preview data (" + state.pointBudget + " points)...";
    var response = await fetch(requestUrl.toString());
    if (!response.ok) {
      throw new Error("Preview request failed with HTTP " + response.status + ".");
    }

    var payload = await response.json();
    if (!payload.ok) {
      throw new Error(payload.error || "Preview data request failed.");
    }

    state.points = payload.points || [];
    state.sampleCount = state.points.length;
    meta.textContent = (plyPath || "Preview") + " | " + state.sampleCount + " / " + payload.vertexCount + " points";
    render();
  }

  function onPointerDown(event) {
    viewport.focus();
    state.dragging = true;
    state.dragMode = event.shiftKey ? "pan" : moveMode.value;
    state.lastX = event.clientX;
    state.lastY = event.clientY;
    viewport.classList.add("dragging");
    viewport.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event) {
    if (!state.dragging) {
      return;
    }

    var dx = event.clientX - state.lastX;
    var dy = event.clientY - state.lastY;
    state.lastX = event.clientX;
    state.lastY = event.clientY;

    if (state.dragMode === "pan") {
      state.panX += dx / 90;
      state.panY -= dy / 90;
    } else if (state.dragMode === "dolly") {
      state.dolly -= dy * 0.9;
      state.yaw += dx * 0.002;
    } else {
      state.yaw += dx * 0.012;
      state.pitch += dy * 0.012;
    }

    render();
  }

  function onPointerUp() {
    state.dragging = false;
    viewport.classList.remove("dragging");
  }

  function onWheel(event) {
    event.preventDefault();
    state.zoom = Math.max(0.2, Math.min(6, state.zoom * (event.deltaY > 0 ? 0.88 : 1.12)));
    render();
  }

  function onKeyDown(event) {
    if (event.key === "q" || event.key === "Q") {
      state.roll -= 0.05;
      render();
    } else if (event.key === "e" || event.key === "E") {
      state.roll += 0.05;
      render();
    } else if (event.key === "w" || event.key === "W") {
      state.dolly += 18;
      render();
    } else if (event.key === "s" || event.key === "S") {
      state.dolly -= 18;
      render();
    } else if (event.key === "a" || event.key === "A") {
      state.yaw -= 0.08;
      render();
    } else if (event.key === "d" || event.key === "D") {
      state.yaw += 0.08;
      render();
    }
  }

  function render() {
    var width = canvas.width;
    var height = canvas.height;
    context.clearRect(0, 0, width, height);

    if (!state.points.length) {
      hud.textContent = "Drop in a SHARP result to preview.";
      return;
    }

    var camera = buildCamera({
      zoom: state.zoom * 100,
      panX: state.panX * 100,
      panY: state.panY * 100,
      orbitYaw: (state.yaw * 180) / Math.PI,
      orbitPitch: (state.pitch * 180) / Math.PI,
      roll: (state.roll * 180) / Math.PI,
      dolly: state.dolly
    });

    var projected = [];
    for (var index = 0; index < state.points.length; index += 1) {
      var point = state.points[index];
      var transformed = transformPoint(point, camera);
      var screen = projectPoint(transformed, width, height, camera);
      if (!screen) {
        continue;
      }

      projected.push({
        x: screen.x,
        y: screen.y,
        depth: screen.depth,
        radius: Math.max(1.5, Math.min(30, point.size * screen.scale * 190 * state.sizeBoost * state.depthBoost)),
        color: rgbaString(
          boostColor(point.r, state.brightness),
          boostColor(point.g, state.brightness),
          boostColor(point.b, state.brightness),
          Math.max(0.06, Math.min(0.98, point.a * state.opacityBoost))
        )
      });
    }

    projected.sort(function (a, b) {
      return b.depth - a.depth;
    });

    for (var pointIndex = 0; pointIndex < projected.length; pointIndex += 1) {
      var splat = projected[pointIndex];
      var gradient = context.createRadialGradient(splat.x, splat.y, 0, splat.x, splat.y, splat.radius);
      gradient.addColorStop(0, splat.color);
      gradient.addColorStop(0.45, splat.color);
      gradient.addColorStop(1, "rgba(0,0,0,0)");
      context.fillStyle = gradient;
      context.beginPath();
      context.arc(splat.x, splat.y, splat.radius, 0, Math.PI * 2);
      context.fill();
    }

    hud.textContent =
      "Drag mode: " + moveMode.value + " | Shift+drag: pan | Wheel: zoom | W/S: dolly | A/D: orbit | Q/E: roll\n" +
      "Yaw " + state.yaw.toFixed(2) +
      "  Pitch " + state.pitch.toFixed(2) +
      "  Zoom " + state.zoom.toFixed(2) +
      "  Dolly " + state.dolly.toFixed(1) +
      "  Points " + projected.length +
      "  Density " + state.pointBudget;
  }

  function applyBackgroundMode() {
    viewport.className = "viewport bg-" + state.backgroundMode;
    bgMode.value = state.backgroundMode;
  }

  function resetView() {
    state.yaw = 0;
    state.pitch = 0;
    state.roll = 0;
    state.zoom = 1;
    state.panX = 0;
    state.panY = 0;
    state.dolly = 0;
  }

  function fitView() {
    state.zoom = 1.35;
    state.panX = 0;
    state.panY = 0;
    state.dolly = 8;
  }

  function boostColor(value, boost) {
    return Math.max(0, Math.min(255, Math.round(value * boost)));
  }

  function rgbaString(r, g, b, a) {
    return "rgba(" + r + "," + g + "," + b + "," + a + ")";
  }

  function buildCamera(frame) {
    var orbitYaw = degreesToRadians(frame.orbitYaw || 0);
    var orbitPitch = degreesToRadians(frame.orbitPitch || 0);
    var roll = degreesToRadians(frame.roll || 0);
    var zoom = (frame.zoom || 100) / 100;
    var dolly = frame.dolly || 0;
    var panX = (frame.panX || 0) / 100;
    var panY = (frame.panY || 0) / 100;

    return {
      orbitYaw: orbitYaw,
      orbitPitch: orbitPitch,
      roll: roll,
      zoom: zoom,
      distance: Math.max(0.2, 2.4 - dolly / 150),
      panX: panX,
      panY: panY,
      focalLength: 1.35 * zoom
    };
  }

  function transformPoint(point, camera) {
    var x = point.x - camera.panX;
    var y = point.y + camera.panY;
    var z = point.z;

    var yaw = rotateY(x, y, z, -camera.orbitYaw);
    var pitch = rotateX(yaw.x, yaw.y, yaw.z, -camera.orbitPitch);
    var roll = rotateZ(pitch.x, pitch.y, pitch.z, -camera.roll);

    return {
      x: roll.x,
      y: roll.y,
      z: roll.z + camera.distance
    };
  }

  function projectPoint(point, width, height, camera) {
    if (point.z <= 0.05) {
      return null;
    }

    var scale = camera.focalLength / point.z;
    return {
      x: width * 0.5 + point.x * scale * width * 0.5,
      y: height * 0.5 - point.y * scale * width * 0.5,
      depth: point.z,
      scale: scale
    };
  }

  function rotateX(x, y, z, angle) {
    var c = Math.cos(angle);
    var s = Math.sin(angle);
    return {
      x: x,
      y: y * c - z * s,
      z: y * s + z * c
    };
  }

  function rotateY(x, y, z, angle) {
    var c = Math.cos(angle);
    var s = Math.sin(angle);
    return {
      x: x * c + z * s,
      y: y,
      z: -x * s + z * c
    };
  }

  function rotateZ(x, y, z, angle) {
    var c = Math.cos(angle);
    var s = Math.sin(angle);
    return {
      x: x * c - y * s,
      y: x * s + y * c,
      z: z
    };
  }

  function degreesToRadians(value) {
    return (value * Math.PI) / 180;
  }
})();
