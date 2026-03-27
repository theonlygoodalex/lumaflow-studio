const VERSION = "0.2.0";

export const BLEND_MODES = [
  "normal",
  "screen",
  "lighter",
  "overlay",
  "soft-light",
  "multiply"
];

export const ELEMENT_LIBRARY = [
  {
    category: "Generative",
    items: [
      {
        type: "blobs",
        label: "Blobs",
        description: "Soft luminous forms that feel organic and floral.",
        params: [
          numberParam("size", "Size", 0.3, 1.6, 0.01, 0.9),
          numberParam("count", "Count", 1, 8, 1, 3),
          numberParam("drift", "Drift", 0, 1, 0.01, 0.18)
        ]
      },
      {
        type: "spectrum",
        label: "Audio Spectrum",
        description: "A cinematic spectrum that can be softened with effects.",
        params: [
          numberParam("barCount", "Bars", 16, 160, 1, 56),
          numberParam("barWidth", "Width", 0.2, 1.8, 0.01, 0.72),
          numberParam("heightScale", "Height", 0.1, 1.8, 0.01, 0.9)
        ]
      },
      {
        type: "waves",
        label: "Waves",
        description: "Horizontal wave surfaces driven by waveform and energy.",
        params: [
          numberParam("amplitude", "Amplitude", 0.03, 0.4, 0.01, 0.14),
          numberParam("thickness", "Thickness", 1, 64, 1, 20),
          numberParam("lineCount", "Lines", 1, 6, 1, 3)
        ]
      },
      {
        type: "ribbons",
        label: "Ribbons",
        description: "Flowing ribbon arcs that respond well to voice and ambient audio.",
        params: [
          numberParam("spread", "Spread", 0.05, 0.4, 0.01, 0.16),
          numberParam("curl", "Curl", 0.2, 3, 0.01, 1.2),
          numberParam("width", "Width", 2, 48, 1, 14)
        ]
      },
      {
        type: "fractalCloud",
        label: "Fractal Cloud",
        description: "Layered points and mist for abstract atmospheric scenes.",
        params: [
          numberParam("density", "Density", 0.1, 1, 0.01, 0.34),
          numberParam("radius", "Radius", 0.04, 0.3, 0.01, 0.16),
          numberParam("depth", "Depth", 1, 5, 1, 3)
        ]
      },
      {
        type: "primitives",
        label: "Shape Primitives",
        description: "Circles, squares, triangles, and polygons with audio-reactive motion and distortion.",
        params: [
          selectParam("shape", "Shape", ["circle", "square", "triangle", "polygon"], "circle"),
          numberParam("count", "Count", 1, 32, 1, 6),
          numberParam("size", "Size", 0.04, 0.28, 0.01, 0.1),
          numberParam("strokeWidth", "Stroke Width", 0, 24, 1, 3),
          numberParam("strokeOpacity", "Stroke Opacity", 0, 1, 0.01, 1),
          numberParam("fillOpacity", "Fill Opacity", 0, 1, 0.01, 0.12),
          selectParam("audioMode", "Audio Mode", ["drift", "scale", "distort"], "scale"),
          numberParam("audioSpread", "Audio Spread", 0, 1, 0.01, 0.34),
          numberParam("polygonSides", "Polygon Sides", 5, 12, 1, 6)
        ]
      }
    ]
  },
  {
    category: "Pattern",
    items: [
      {
        type: "grid",
        label: "Grid",
        description: "A line grid that can be distorted, blurred, or colorized.",
        params: [
          numberParam("spacing", "Spacing", 10, 180, 1, 56),
          numberParam("thickness", "Thickness", 1, 8, 1, 1),
          numberParam("warp", "Warp", 0, 1, 0.01, 0.12)
        ]
      },
      {
        type: "radialGrid",
        label: "Radial Grid",
        description: "Concentric rings and spokes for orb and mandala compositions.",
        params: [
          numberParam("rings", "Rings", 3, 24, 1, 10),
          numberParam("spokes", "Spokes", 4, 48, 1, 18),
          numberParam("radius", "Radius", 0.1, 0.48, 0.01, 0.28)
        ]
      },
      {
        type: "dotGrid",
        label: "Dot Grid",
        description: "A regular field of dots with pulse and jitter responses.",
        params: [
          numberParam("spacing", "Spacing", 10, 120, 1, 34),
          numberParam("dotSize", "Dot Size", 1, 18, 1, 5),
          selectParam("audioMode", "Audio Mode", ["pulse", "jitter", "drift"], "pulse"),
          numberParam("audioSpread", "Audio Spread", 0, 1, 0.01, 0.42)
        ]
      },
      {
        type: "radialDotGrid",
        label: "Radial Dot Grid",
        description: "Concentric rings of dots that can pulse, jitter, and expand with audio.",
        params: [
          numberParam("rings", "Rings", 3, 16, 1, 7),
          numberParam("dotsPerRing", "Dots/Ring", 6, 48, 1, 16),
          numberParam("dotSize", "Dot Size", 1, 18, 1, 5),
          numberParam("radius", "Radius", 0.08, 0.48, 0.01, 0.24),
          selectParam("audioMode", "Audio Mode", ["pulse", "jitter", "expand"], "pulse"),
          numberParam("audioSpread", "Audio Spread", 0, 1, 0.01, 0.4)
        ]
      },
      {
        type: "lines",
        label: "Lines",
        description: "Parallel line sets with motion and audio-reactive offsets.",
        params: [
          numberParam("count", "Count", 3, 48, 1, 14),
          numberParam("slope", "Slope", -1, 1, 0.01, 0.22),
          numberParam("spacing", "Spacing", 6, 120, 1, 34)
        ]
      },
      {
        type: "noiseField",
        label: "Noise",
        description: "A dot/noise field you can tint and process.",
        params: [
          numberParam("density", "Density", 0.05, 1, 0.01, 0.22),
          numberParam("size", "Size", 1, 8, 1, 2),
          numberParam("drift", "Drift", 0, 1, 0.01, 0.12)
        ]
      }
    ]
  },
  {
    category: "Text",
    items: [
      {
        type: "text",
        label: "Text",
        description: "Type layers for titles, voice agents, and lyric cues.",
        params: [
          textParam("content", "Content", "VIBE"),
          numberParam("fontSize", "Size", 20, 320, 1, 120),
          numberParam("tracking", "Tracking", -10, 40, 1, 6)
        ]
      }
    ]
  }
];

export const EFFECT_LIBRARY = [
  {
    category: "Color",
    items: [
      {
        type: "gradientWash",
        label: "Gradient Wash",
        description: "Adds directional color gradients and tint fields.",
        params: [
          colorParam("colorA", "Color A", "#7da8ff"),
          colorParam("colorB", "Color B", "#ffc7e8"),
          numberParam("opacity", "Opacity", 0, 1, 0.01, 0.42),
          selectParam("direction", "Direction", ["vertical", "horizontal", "radial"], "radial")
        ]
      },
      {
        type: "thermalMap",
        label: "Thermal Map",
        description: "Recolors a layer with a thermal-like false-color wash.",
        params: [
          numberParam("opacity", "Opacity", 0, 1, 0.01, 0.6),
          colorParam("hot", "Hot", "#ff8a00"),
          colorParam("cool", "Cool", "#2dd6ff")
        ]
      },
      {
        type: "vignette",
        label: "Vignette",
        description: "Darkens or softens the edges of a layer.",
        params: [
          numberParam("strength", "Strength", 0, 1, 0.01, 0.26),
          numberParam("softness", "Softness", 0.1, 1, 0.01, 0.6)
        ]
      }
    ]
  },
  {
    category: "Pixel",
    items: [
      {
        type: "blur",
        label: "Blur",
        description: "Applies an optical blur using browser-native filters.",
        params: [numberParam("radius", "Radius", 0, 32, 1, 10)]
      },
      {
        type: "bloom",
        label: "Bloom",
        description: "Creates a soft glowing duplicate of the current layer.",
        params: [
          numberParam("strength", "Strength", 0, 1, 0.01, 0.48),
          numberParam("radius", "Radius", 0, 36, 1, 14)
        ]
      },
      {
        type: "halftone",
        label: "Halftone",
        description: "Converts a layer into a halftone screen pattern.",
        params: [
          numberParam("cell", "Cell", 4, 24, 1, 10),
          numberParam("opacity", "Opacity", 0, 1, 0.01, 0.65)
        ]
      },
      {
        type: "pixelate",
        label: "Pixelate",
        description: "Downsamples and scales a layer for blocky digital texture.",
        params: [numberParam("amount", "Amount", 1, 20, 1, 5)]
      }
    ]
  },
  {
    category: "Distort",
    items: [
      {
        type: "glitch",
        label: "Glitch",
        description: "Offsets horizontal slices for a digital glitch feel.",
        params: [
          numberParam("strength", "Strength", 0, 1, 0.01, 0.32),
          numberParam("slices", "Slices", 2, 32, 1, 9)
        ]
      },
      {
        type: "ripple",
        label: "Ripple",
        description: "Applies a wave-like vertical displacement across the layer.",
        params: [
          numberParam("strength", "Strength", 0, 1, 0.01, 0.24),
          numberParam("frequency", "Frequency", 0.5, 6, 0.01, 2.2)
        ]
      },
      {
        type: "chromatic",
        label: "Chromatic Aberration",
        description: "Splits color channels for a lens-aberration look.",
        params: [numberParam("offset", "Offset", 0, 30, 1, 6)]
      }
    ]
  },
  {
    category: "Finish",
    items: [
      {
        type: "noiseOverlay",
        label: "Noise Overlay",
        description: "Adds animated film grain and subtle texture.",
        params: [
          numberParam("opacity", "Opacity", 0, 1, 0.01, 0.18),
          numberParam("scale", "Scale", 1, 4, 1, 1)
        ]
      },
      {
        type: "crt",
        label: "CRT / VHS",
        description: "Adds scanlines, slight bloom, and analog softness.",
        params: [
          numberParam("scanlines", "Scanlines", 0, 1, 0.01, 0.22),
          numberParam("jitter", "Jitter", 0, 1, 0.01, 0.08)
        ]
      }
    ]
  }
];

let grainPattern = null;

export function createDefaultScene() {
  return {
    title: "new_scene",
    width: 1080,
    height: 1080,
    duration: 12,
    fps: 30,
    background: "#000000",
    audio: { type: "none", url: "", gain: 1 },
    analysis: { smoothing: 0.72, gain: 1 },
    layers: [
      createElementLayer("blobs", {
        name: "Blobs",
        colorA: "#84abff",
        colorB: "#ffb5d9",
        blendMode: "screen"
      })
    ],
    export: { format: "webm", scale: 1, clipStart: 0, clipDuration: 6 }
  };
}

export function createElementLayer(type, overrides = {}) {
  const definition = getElementDefinition(type);
  const params = {};
  definition.params.forEach((param) => {
    params[param.key] = param.defaultValue;
  });

  return {
    id: `layer-${Math.random().toString(36).slice(2, 9)}`,
    kind: "element",
    elementType: type,
    name: definition.label,
    enabled: true,
    blendMode: "screen",
    opacity: 1,
    audioAmount: 1,
    colorA: "#ffffff",
    colorB: "#8fd7ff",
    params,
    effects: [],
    ...overrides
  };
}

export function createEffect(type, overrides = {}) {
  const definition = getEffectDefinition(type);
  const params = {};
  definition.params.forEach((param) => {
    params[param.key] = param.defaultValue;
  });

  return {
    id: `effect-${Math.random().toString(36).slice(2, 9)}`,
    type,
    name: definition.label,
    enabled: true,
    amount: 1,
    params,
    ...overrides
  };
}

export function sanitizeScene(input) {
  const fallback = createDefaultScene();
  return {
    title: safeText(input?.title, fallback.title),
    width: clampNumber(input?.width, fallback.width, 320, 3840),
    height: clampNumber(input?.height, fallback.height, 320, 3840),
    duration: clampNumber(input?.duration, fallback.duration, 2, 60),
    fps: clampNumber(input?.fps, fallback.fps, 12, 60),
    background: safeColor(input?.background, fallback.background),
    audio: {
      type: safeText(input?.audio?.type, "none"),
      url: safeText(input?.audio?.url, ""),
      gain: clampNumber(input?.audio?.gain, 1, 0.2, 3)
    },
    analysis: {
      smoothing: clampNumber(input?.analysis?.smoothing, fallback.analysis.smoothing, 0.1, 0.95),
      gain: clampNumber(input?.analysis?.gain, fallback.analysis.gain, 0.2, 2)
    },
    layers: Array.isArray(input?.layers) && input.layers.length
      ? input.layers.map((layer) => sanitizeLayer(layer)).filter(Boolean)
      : fallback.layers.map((layer) => sanitizeLayer(layer)),
    export: {
      format: safeText(input?.export?.format, "webm"),
      scale: clampNumber(input?.export?.scale, 1, 1, 4),
      clipStart: clampNumber(input?.export?.clipStart, 0, 0, Math.max(0, clampNumber(input?.duration, fallback.duration, 2, 60))),
      clipDuration: clampNumber(input?.export?.clipDuration, 6, 1, clampNumber(input?.duration, fallback.duration, 2, 60))
    }
  };
}

function sanitizeLayer(layer) {
  if (layer?.kind !== "element" || !layer.elementType) {
    return null;
  }
  const definition = getElementDefinition(layer.elementType);
  const fallback = createElementLayer(layer.elementType);
  const params = {};
  definition.params.forEach((param) => {
    params[param.key] = sanitizeParamValue(param, layer?.params?.[param.key], fallback.params[param.key]);
  });

  return {
    id: safeText(layer.id, fallback.id),
    kind: "element",
    elementType: layer.elementType,
    name: safeText(layer.name, definition.label),
    enabled: typeof layer.enabled === "boolean" ? layer.enabled : true,
    blendMode: BLEND_MODES.includes(layer.blendMode) ? layer.blendMode : "screen",
    opacity: clampNumber(layer.opacity, 1, 0, 1),
    audioAmount: clampNumber(layer.audioAmount, 1, 0, 3),
    colorA: safeColor(layer.colorA, "#ffffff"),
    colorB: safeColor(layer.colorB, "#8fd7ff"),
    params,
    effects: Array.isArray(layer.effects) ? layer.effects.map((effect) => sanitizeEffect(effect)).filter(Boolean) : []
  };
}

function sanitizeEffect(effect) {
  if (!effect?.type) {
    return null;
  }
  const definition = getEffectDefinition(effect.type);
  if (!definition) {
    return null;
  }
  const fallback = createEffect(effect.type);
  const params = {};
  definition.params.forEach((param) => {
    params[param.key] = sanitizeParamValue(param, effect?.params?.[param.key], fallback.params[param.key]);
  });

  return {
    id: safeText(effect.id, fallback.id),
    type: effect.type,
    name: safeText(effect.name, definition.label),
    enabled: typeof effect.enabled === "boolean" ? effect.enabled : true,
    amount: clampNumber(effect.amount, 1, 0, 2),
    params
  };
}

export function serializeScene(scene) {
  return JSON.stringify({ version: VERSION, ...sanitizeScene(scene) }, null, 2);
}

export function parseScene(text) {
  return sanitizeScene(JSON.parse(text));
}

export function encodeScene(scene) {
  return btoa(unescape(encodeURIComponent(serializeScene(scene))))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

export function decodeScene(encoded) {
  const normalized = encoded.replace(/-/g, "+").replace(/_/g, "/");
  const padding = (4 - (normalized.length % 4)) % 4;
  return parseScene(decodeURIComponent(escape(atob(normalized + "=".repeat(padding)))));
}

export function getElementDefinition(type) {
  return ELEMENT_LIBRARY.flatMap((group) => group.items).find((item) => item.type === type);
}

export function getEffectDefinition(type) {
  return EFFECT_LIBRARY.flatMap((group) => group.items).find((item) => item.type === type);
}

export function createEmptyFeatures() {
  return {
    energy: 0,
    bass: 0,
    mid: 0,
    treble: 0,
    waveform: new Array(64).fill(0),
    spectrum: new Array(64).fill(0)
  };
}

export function analyzeFrequencyData(analyser, previous = createEmptyFeatures()) {
  if (!analyser) {
    return createEmptyFeatures();
  }

  const frequencyData = new Uint8Array(analyser.frequencyBinCount);
  const timeData = new Uint8Array(analyser.fftSize);
  analyser.getByteFrequencyData(frequencyData);
  analyser.getByteTimeDomainData(timeData);

  const spectrum = [];
  const buckets = 64;
  const bucketSize = Math.max(1, Math.floor(frequencyData.length / buckets));
  for (let bucket = 0; bucket < buckets; bucket += 1) {
    let total = 0;
    const start = bucket * bucketSize;
    const end = Math.min(frequencyData.length, start + bucketSize);
    for (let index = start; index < end; index += 1) {
      total += frequencyData[index];
    }
    spectrum.push((total / Math.max(1, end - start)) / 255);
  }

  const waveform = [];
  const samples = 64;
  const step = Math.max(1, Math.floor(timeData.length / samples));
  for (let index = 0; index < samples; index += 1) {
    waveform.push((timeData[index * step] - 128) / 128);
  }

  const bass = average(spectrum.slice(0, 10));
  const mid = average(spectrum.slice(10, 28));
  const treble = average(spectrum.slice(28));
  const energy = average(spectrum);

  return {
    bass: smooth(previous.bass, bass),
    mid: smooth(previous.mid, mid),
    treble: smooth(previous.treble, treble),
    energy: smooth(previous.energy, energy),
    waveform,
    spectrum
  };
}

export function createVisualizer(canvas) {
  const ctx = canvas.getContext("2d");
  const layerCanvas = document.createElement("canvas");
  const effectCanvas = document.createElement("canvas");
  const layerCtx = layerCanvas.getContext("2d");
  const effectCtx = effectCanvas.getContext("2d");

  let scene = sanitizeScene(createDefaultScene());
  let features = createEmptyFeatures();
  let time = 0;

  function resize(width, height) {
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.floor(width * ratio);
    canvas.height = Math.floor(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    [layerCanvas, effectCanvas].forEach((offscreen) => {
      offscreen.width = width;
      offscreen.height = height;
    });
  }

  function setScene(nextScene) {
    scene = sanitizeScene(nextScene);
    resize(scene.width, scene.height);
  }

  function setFeatures(nextFeatures) {
    features = nextFeatures;
  }

  function setTime(nextTime) {
    time = nextTime;
  }

  function render() {
    const width = scene.width;
    const height = scene.height;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = scene.background;
    ctx.fillRect(0, 0, width, height);
    drawEditorGrid(ctx, width, height);

    for (const layer of scene.layers) {
      if (!layer.enabled) {
        continue;
      }
      layerCtx.clearRect(0, 0, width, height);
      effectCtx.clearRect(0, 0, width, height);

      const scopedFeatures = applyAudioAmount(features, layer.audioAmount);
      renderElement(layerCtx, width, height, time, scopedFeatures, layer);
      let sourceCanvas = layerCanvas;
      let targetCanvas = effectCanvas;

      for (const effect of layer.effects) {
        if (!effect.enabled) {
          continue;
        }
        const targetContext = targetCanvas === layerCanvas ? layerCtx : effectCtx;
        targetContext.clearRect(0, 0, width, height);
        applyEffect(targetContext, sourceCanvas, width, height, time, scopedFeatures, effect);
        const previous = sourceCanvas;
        sourceCanvas = targetCanvas;
        targetCanvas = previous;
      }

      ctx.save();
      ctx.globalAlpha = layer.opacity;
      ctx.globalCompositeOperation = layer.blendMode === "normal" ? "source-over" : layer.blendMode;
      ctx.drawImage(sourceCanvas, 0, 0, width, height);
      ctx.restore();
    }
  }

  setScene(scene);

  return {
    setScene,
    setFeatures,
    setTime,
    render
  };
}

function renderElement(ctx, width, height, time, features, layer) {
  ctx.save();
  ctx.globalCompositeOperation = "source-over";
  switch (layer.elementType) {
    case "blobs":
      drawBlobs(ctx, width, height, time, features, layer);
      break;
    case "spectrum":
      drawSpectrum(ctx, width, height, time, features, layer);
      break;
    case "primitives":
      drawPrimitives(ctx, width, height, time, features, layer);
      break;
    case "grid":
      drawGrid(ctx, width, height, time, features, layer);
      break;
    case "radialGrid":
      drawRadialGrid(ctx, width, height, time, features, layer);
      break;
    case "dotGrid":
      drawDotGrid(ctx, width, height, time, features, layer);
      break;
    case "radialDotGrid":
      drawRadialDotGrid(ctx, width, height, time, features, layer);
      break;
    case "waves":
      drawWaves(ctx, width, height, time, features, layer);
      break;
    case "text":
      drawTextLayer(ctx, width, height, time, features, layer);
      break;
    case "lines":
      drawLines(ctx, width, height, time, features, layer);
      break;
    case "fractalCloud":
      drawFractalCloud(ctx, width, height, time, features, layer);
      break;
    case "noiseField":
      drawNoiseField(ctx, width, height, time, features, layer);
      break;
    case "ribbons":
      drawRibbons(ctx, width, height, time, features, layer);
      break;
    default:
      break;
  }
  ctx.restore();
}

function applyEffect(ctx, source, width, height, time, features, effect) {
  switch (effect.type) {
    case "blur":
      ctx.filter = `blur(${Math.round(effect.params.radius * effect.amount)}px)`;
      ctx.drawImage(source, 0, 0, width, height);
      ctx.filter = "none";
      break;
    case "bloom":
      ctx.drawImage(source, 0, 0, width, height);
      ctx.globalAlpha = effect.params.strength * effect.amount;
      ctx.globalCompositeOperation = "screen";
      ctx.filter = `blur(${Math.round(effect.params.radius)}px)`;
      ctx.drawImage(source, 0, 0, width, height);
      ctx.filter = "none";
      break;
    case "gradientWash":
      ctx.drawImage(source, 0, 0, width, height);
      ctx.globalAlpha = effect.params.opacity * effect.amount;
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = createGradientFill(ctx, width, height, effect.params);
      ctx.fillRect(0, 0, width, height);
      break;
    case "thermalMap":
      ctx.drawImage(source, 0, 0, width, height);
      ctx.globalAlpha = effect.params.opacity * effect.amount;
      ctx.globalCompositeOperation = "color";
      const thermal = ctx.createLinearGradient(0, height, width, 0);
      thermal.addColorStop(0, effect.params.cool);
      thermal.addColorStop(0.4, "#fff5a1");
      thermal.addColorStop(1, effect.params.hot);
      ctx.fillStyle = thermal;
      ctx.fillRect(0, 0, width, height);
      break;
    case "vignette":
      ctx.drawImage(source, 0, 0, width, height);
      const radius = Math.max(width, height) * effect.params.softness;
      const gradient = ctx.createRadialGradient(width / 2, height / 2, radius * 0.2, width / 2, height / 2, radius);
      gradient.addColorStop(0, "rgba(0,0,0,0)");
      gradient.addColorStop(1, `rgba(0,0,0,${effect.params.strength * effect.amount})`);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);
      break;
    case "glitch":
      applyGlitchEffect(ctx, source, width, height, time, features, effect);
      break;
    case "ripple":
      applyRippleEffect(ctx, source, width, height, time, features, effect);
      break;
    case "chromatic":
      applyChromaticEffect(ctx, source, width, height, effect);
      break;
    case "halftone":
      applyHalftoneEffect(ctx, source, width, height, effect);
      break;
    case "pixelate":
      applyPixelateEffect(ctx, source, width, height, effect);
      break;
    case "noiseOverlay":
      ctx.drawImage(source, 0, 0, width, height);
      ctx.globalAlpha = effect.params.opacity * effect.amount;
      ctx.globalCompositeOperation = "soft-light";
      ctx.fillStyle = getNoisePattern(ctx, effect.params.scale);
      ctx.fillRect(0, 0, width, height);
      break;
    case "crt":
      ctx.drawImage(source, 0, 0, width, height);
      ctx.globalAlpha = 0.14 + effect.params.jitter * 0.2;
      ctx.globalCompositeOperation = "screen";
      ctx.filter = "blur(2px)";
      ctx.drawImage(source, Math.round(Math.sin(time * 3) * effect.params.jitter * 12), 0, width, height);
      ctx.filter = "none";
      ctx.globalAlpha = effect.params.scanlines * effect.amount;
      ctx.globalCompositeOperation = "multiply";
      for (let y = 0; y < height; y += 4) {
        ctx.fillStyle = "rgba(0,0,0,0.45)";
        ctx.fillRect(0, y, width, 2);
      }
      break;
    default:
      ctx.drawImage(source, 0, 0, width, height);
  }
}

function drawBlobs(ctx, width, height, time, features, layer) {
  const count = layer.params.count;
  const size = layer.params.size;
  ctx.globalCompositeOperation = "screen";
  ctx.filter = `blur(${Math.round(18 + features.energy * 20)}px)`;
  for (let index = 0; index < count; index += 1) {
    const angle = time * layer.params.drift + (index / count) * Math.PI * 2;
    const radius = Math.min(width, height) * (0.08 + index * 0.05 + features.bass * 0.04);
    const x = width * 0.5 + Math.cos(angle) * radius * 0.6;
    const y = height * 0.5 + Math.sin(angle * 1.4) * radius * 0.65;
    ctx.fillStyle = radialGlow(ctx, x, y, Math.min(width, height) * (0.12 + size * 0.15), index % 2 === 0 ? layer.colorA : layer.colorB);
    ctx.beginPath();
    ctx.ellipse(x, y, Math.min(width, height) * size * 0.18, Math.min(width, height) * size * 0.12, angle, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.filter = "none";
}

function drawSpectrum(ctx, width, height, _time, features, layer) {
  const bars = layer.params.barCount;
  const gap = width / bars;
  ctx.globalCompositeOperation = "screen";
  ctx.filter = "blur(1px)";
  for (let index = 0; index < bars; index += 1) {
    const value = features.spectrum[index % features.spectrum.length] || 0;
    const heightValue = value * height * 0.42 * layer.params.heightScale;
    const x = index * gap;
    const y = height * 0.5 - heightValue * 0.5;
    ctx.fillStyle = mixColor(layer.colorA, layer.colorB, index / Math.max(1, bars - 1));
    ctx.fillRect(x, y, gap * layer.params.barWidth, heightValue);
  }
  ctx.filter = "none";
}

function drawPrimitives(ctx, width, height, time, features, layer) {
  const count = layer.params.count;
  const size = Math.min(width, height) * layer.params.size;
  const spread = Math.min(width, height) * (0.08 + layer.params.audioSpread * 0.22);
  const centerX = width * 0.5;
  const centerY = height * 0.5;
  ctx.lineWidth = layer.params.strokeWidth;
  ctx.strokeStyle = hexToRgba(layer.colorA, layer.params.strokeOpacity);
  ctx.fillStyle = hexToRgba(layer.colorB, layer.params.fillOpacity);

  for (let index = 0; index < count; index += 1) {
    const baseAngle = (index / Math.max(count, 1)) * Math.PI * 2 + time * 0.12;
    const orbit = spread * (0.4 + index / Math.max(1, count - 1));
    let x = centerX + Math.cos(baseAngle) * orbit;
    let y = centerY + Math.sin(baseAngle) * orbit;
    let shapeSize = size * (0.8 + (index % 3) * 0.12);
    let distortion = 0;

    if (layer.params.audioMode === "drift") {
      x += Math.cos(baseAngle + time * 1.4) * spread * features.energy;
      y += Math.sin(baseAngle + time * 1.2) * spread * features.energy;
    } else if (layer.params.audioMode === "scale") {
      shapeSize *= 1 + features.bass * (0.2 + layer.params.audioSpread * 1.4);
    } else if (layer.params.audioMode === "distort") {
      distortion = features.mid * shapeSize * (0.18 + layer.params.audioSpread * 0.7);
    }

    drawPrimitiveShape(ctx, layer.params.shape, x, y, shapeSize, layer.params.polygonSides, baseAngle, distortion);
    if (layer.params.fillOpacity > 0) {
      ctx.fill();
    }
    if (layer.params.strokeWidth > 0 && layer.params.strokeOpacity > 0) {
      ctx.stroke();
    }
  }
}

function drawGrid(ctx, width, height, time, features, layer) {
  const spacing = layer.params.spacing;
  ctx.strokeStyle = hexToRgba(layer.colorA, 0.45);
  ctx.lineWidth = layer.params.thickness;
  for (let x = 0; x <= width; x += spacing) {
    const wobble = Math.sin(x * 0.01 + time * 0.6) * spacing * layer.params.warp * features.mid;
    ctx.beginPath();
    ctx.moveTo(x + wobble, 0);
    ctx.lineTo(x - wobble, height);
    ctx.stroke();
  }
  for (let y = 0; y <= height; y += spacing) {
    const wobble = Math.cos(y * 0.01 + time * 0.5) * spacing * layer.params.warp * features.bass;
    ctx.beginPath();
    ctx.moveTo(0, y + wobble);
    ctx.lineTo(width, y - wobble);
    ctx.stroke();
  }
}

function drawRadialGrid(ctx, width, height, time, features, layer) {
  const centerX = width / 2;
  const centerY = height / 2;
  const radius = Math.min(width, height) * layer.params.radius;
  ctx.strokeStyle = hexToRgba(layer.colorA, 0.62);
  ctx.lineWidth = 1.2;
  for (let ring = 1; ring <= layer.params.rings; ring += 1) {
    ctx.beginPath();
    ctx.arc(centerX, centerY, (radius / layer.params.rings) * ring * (1 + features.energy * 0.05), 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let spoke = 0; spoke < layer.params.spokes; spoke += 1) {
    const angle = (spoke / layer.params.spokes) * Math.PI * 2 + time * 0.04;
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(centerX + Math.cos(angle) * radius, centerY + Math.sin(angle) * radius);
    ctx.stroke();
  }
}

function drawDotGrid(ctx, width, height, time, features, layer) {
  const spacing = layer.params.spacing;
  const baseDot = layer.params.dotSize;
  ctx.fillStyle = layer.colorA;

  for (let x = spacing * 0.5; x < width; x += spacing) {
    for (let y = spacing * 0.5; y < height; y += spacing) {
      const seed = hash(x * 0.013 + y * 0.021);
      let dotX = x;
      let dotY = y;
      let dotSize = baseDot;

      if (layer.params.audioMode === "pulse") {
        dotSize *= 1 + features.energy * (0.5 + layer.params.audioSpread * 1.5);
      } else if (layer.params.audioMode === "jitter") {
        const jitter = spacing * 0.18 * features.treble * (0.4 + layer.params.audioSpread);
        dotX += Math.sin(time * 5 + seed * 12) * jitter;
        dotY += Math.cos(time * 5 + seed * 8) * jitter;
      } else if (layer.params.audioMode === "drift") {
        dotY += Math.sin(time * 1.4 + x * 0.01) * spacing * 0.14 * features.bass * (0.5 + layer.params.audioSpread);
      }

      ctx.globalAlpha = 0.22 + seed * 0.6;
      ctx.beginPath();
      ctx.arc(dotX, dotY, dotSize, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawRadialDotGrid(ctx, width, height, time, features, layer) {
  const centerX = width * 0.5;
  const centerY = height * 0.5;
  const maxRadius = Math.min(width, height) * layer.params.radius;
  const rings = layer.params.rings;
  ctx.fillStyle = layer.colorA;

  for (let ring = 1; ring <= rings; ring += 1) {
    const baseRadius = (maxRadius / rings) * ring;
    const dotCount = Math.max(3, Math.round(layer.params.dotsPerRing * (0.4 + ring / rings)));
    for (let dot = 0; dot < dotCount; dot += 1) {
      const seed = hash(ring * 17.3 + dot * 1.71);
      let angle = (dot / dotCount) * Math.PI * 2 + time * 0.08;
      let radius = baseRadius;
      let dotSize = layer.params.dotSize;

      if (layer.params.audioMode === "pulse") {
        dotSize *= 1 + features.mid * (0.5 + layer.params.audioSpread * 1.4);
      } else if (layer.params.audioMode === "jitter") {
        angle += Math.sin(time * 4 + seed * 18) * 0.08 * features.treble * (0.5 + layer.params.audioSpread);
      } else if (layer.params.audioMode === "expand") {
        radius *= 1 + features.bass * (0.15 + layer.params.audioSpread * 0.9);
      }

      ctx.globalAlpha = 0.3 + seed * 0.6;
      ctx.beginPath();
      ctx.arc(centerX + Math.cos(angle) * radius, centerY + Math.sin(angle) * radius, dotSize, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawWaves(ctx, width, height, time, features, layer) {
  ctx.lineCap = "round";
  ctx.globalCompositeOperation = "screen";
  for (let line = 0; line < layer.params.lineCount; line += 1) {
    ctx.beginPath();
    const offset = (line - (layer.params.lineCount - 1) / 2) * height * 0.08;
    for (let x = 0; x <= width; x += 12) {
      const progress = x / width;
      const waveform = features.waveform[Math.floor(progress * (features.waveform.length - 1))] || 0;
      const y = height * 0.5 + offset + Math.sin(progress * Math.PI * 4 + time + line) * height * layer.params.amplitude * 0.3 + waveform * height * layer.params.amplitude * 0.7;
      if (x === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.strokeStyle = line % 2 === 0 ? layer.colorA : layer.colorB;
    ctx.lineWidth = layer.params.thickness * (1 + features.treble * 1.2);
    ctx.stroke();
  }
}

function drawTextLayer(ctx, width, height, time, features, layer) {
  const fontSize = layer.params.fontSize * (1 + features.energy * 0.14);
  ctx.fillStyle = layer.colorA;
  ctx.font = `${fontSize}px "Courier New", monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.letterSpacing = `${layer.params.tracking}px`;
  ctx.shadowBlur = 14 + features.energy * 16;
  ctx.shadowColor = layer.colorB;
  ctx.fillText(layer.params.content, width / 2, height / 2 + Math.sin(time * 1.2) * 12);
  ctx.shadowBlur = 0;
}

function drawLines(ctx, width, height, time, features, layer) {
  ctx.strokeStyle = layer.colorA;
  ctx.lineWidth = 1.4;
  for (let index = 0; index < layer.params.count; index += 1) {
    const y = index * layer.params.spacing + Math.sin(time + index * 0.2) * features.mid * 24;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y + width * layer.params.slope);
    ctx.stroke();
  }
}

function drawFractalCloud(ctx, width, height, time, features, layer) {
  const density = Math.round(90 + layer.params.density * 180);
  ctx.globalCompositeOperation = "screen";
  ctx.filter = "blur(4px)";
  for (let index = 0; index < density; index += 1) {
    const seed = hash(index * 0.13 + layer.params.depth * 12.1);
    const x = width * (0.15 + seed * 0.7);
    const y = height * (0.2 + hash(seed * 4.2) * 0.6);
    const radius = Math.min(width, height) * layer.params.radius * (0.2 + hash(seed * 9.2) * 0.6) * (1 + features.energy * 0.3);
    ctx.fillStyle = hexToRgba(index % 2 === 0 ? layer.colorA : layer.colorB, 0.18);
    ctx.beginPath();
    ctx.arc(x + Math.sin(time * 0.4 + index) * 6, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.filter = "none";
}

function drawNoiseField(ctx, width, height, time, features, layer) {
  const count = Math.round(width * height * 0.0004 * layer.params.density);
  ctx.fillStyle = layer.colorA;
  for (let index = 0; index < count; index += 1) {
    const seed = hash(index * 0.77 + time * layer.params.drift);
    const x = seed * width;
    const y = hash(seed * 99.2) * height;
    const size = layer.params.size * (1 + features.treble * 1.2);
    ctx.fillRect(x, y, size, size);
  }
}

function drawRibbons(ctx, width, height, time, features, layer) {
  ctx.globalCompositeOperation = "screen";
  ctx.lineCap = "round";
  for (let ribbon = 0; ribbon < 3; ribbon += 1) {
    ctx.beginPath();
    for (let x = 0; x <= width; x += 12) {
      const progress = x / width;
      const wave = Math.sin(progress * Math.PI * layer.params.curl * 2 + time * 0.8 + ribbon);
      const y = height * 0.5 + (ribbon - 1) * height * layer.params.spread + wave * height * 0.12 + features.waveform[Math.floor(progress * 63)] * height * 0.1;
      if (x === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.strokeStyle = ribbon % 2 === 0 ? layer.colorA : layer.colorB;
    ctx.lineWidth = layer.params.width * (1 + features.energy * 0.7);
    ctx.stroke();
  }
}

function drawPrimitiveShape(ctx, shape, x, y, size, polygonSides, rotation, distortion) {
  ctx.beginPath();
  if (shape === "circle") {
    if (distortion > 0) {
      for (let angle = 0; angle <= Math.PI * 2 + 0.2; angle += 0.2) {
        const radius = size + Math.sin(angle * 4 + rotation * 2) * distortion;
        const px = x + Math.cos(angle) * radius;
        const py = y + Math.sin(angle) * radius;
        if (angle === 0) {
          ctx.moveTo(px, py);
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.closePath();
    } else {
      ctx.arc(x, y, size, 0, Math.PI * 2);
    }
    return;
  }

  const sides = shape === "triangle" ? 3 : shape === "square" ? 4 : polygonSides;
  for (let index = 0; index <= sides; index += 1) {
    const angle = rotation + (index / sides) * Math.PI * 2 - Math.PI / 2;
    const radius = size + (distortion > 0 ? Math.sin(angle * 3 + rotation * 3) * distortion : 0);
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (index === 0) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.closePath();
}

function applyGlitchEffect(ctx, source, width, height, time, features, effect) {
  ctx.drawImage(source, 0, 0, width, height);
  const sliceHeight = Math.max(2, Math.floor(height / effect.params.slices));
  const strength = effect.params.strength * effect.amount * (8 + features.treble * 28);
  for (let slice = 0; slice < effect.params.slices; slice += 1) {
    const y = slice * sliceHeight;
    const shift = Math.sin(time * 9 + slice) * strength;
    ctx.drawImage(source, 0, y, width, sliceHeight, shift, y, width, sliceHeight);
  }
}

function applyRippleEffect(ctx, source, width, height, time, features, effect) {
  const strength = effect.params.strength * effect.amount * (4 + features.mid * 18);
  const frequency = effect.params.frequency;
  for (let y = 0; y < height; y += 3) {
    const offset = Math.sin(y * 0.02 * frequency + time * 2) * strength;
    ctx.drawImage(source, 0, y, width, 3, offset, y, width, 3);
  }
}

function applyChromaticEffect(ctx, source, width, height, effect) {
  ctx.globalCompositeOperation = "source-over";
  ctx.drawImage(source, 0, 0, width, height);
  ctx.globalCompositeOperation = "screen";
  ctx.globalAlpha = 0.65;
  ctx.filter = "blur(0.4px)";
  ctx.drawImage(source, effect.params.offset, 0, width, height);
  ctx.drawImage(source, -effect.params.offset, 0, width, height);
  ctx.filter = "none";
  ctx.globalAlpha = 1;
}

function applyHalftoneEffect(ctx, source, width, height, effect) {
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, width, height);
  const cell = effect.params.cell;
  const sampleCanvas = document.createElement("canvas");
  sampleCanvas.width = Math.max(1, Math.floor(width / cell));
  sampleCanvas.height = Math.max(1, Math.floor(height / cell));
  const sampleCtx = sampleCanvas.getContext("2d");
  sampleCtx.drawImage(source, 0, 0, sampleCanvas.width, sampleCanvas.height);
  const imageData = sampleCtx.getImageData(0, 0, sampleCanvas.width, sampleCanvas.height).data;
  ctx.fillStyle = "#ffffff";
  ctx.globalAlpha = effect.params.opacity * effect.amount;
  for (let y = 0; y < sampleCanvas.height; y += 1) {
    for (let x = 0; x < sampleCanvas.width; x += 1) {
      const index = (y * sampleCanvas.width + x) * 4;
      const brightness = (imageData[index] + imageData[index + 1] + imageData[index + 2]) / 765;
      const radius = (cell * brightness) / 2;
      ctx.beginPath();
      ctx.arc(x * cell + cell / 2, y * cell + cell / 2, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function applyPixelateEffect(ctx, source, width, height, effect) {
  const amount = Math.max(1, effect.params.amount);
  const sampleWidth = Math.max(1, Math.floor(width / amount));
  const sampleHeight = Math.max(1, Math.floor(height / amount));
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(source, 0, 0, sampleWidth, sampleHeight);
  ctx.drawImage(ctx.canvas, 0, 0, sampleWidth, sampleHeight, 0, 0, width, height);
  ctx.imageSmoothingEnabled = true;
}

function drawEditorGrid(ctx, width, height) {
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.035)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= width; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y <= height; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  ctx.restore();
}

function getNoisePattern(ctx, scale) {
  if (!grainPattern) {
    const tile = document.createElement("canvas");
    tile.width = 128;
    tile.height = 128;
    const tileCtx = tile.getContext("2d");
    const imageData = tileCtx.createImageData(tile.width, tile.height);
    const { data } = imageData;
    for (let index = 0; index < data.length; index += 4) {
      const value = 100 + Math.floor(hash(index * 0.37) * 120);
      data[index] = value;
      data[index + 1] = value;
      data[index + 2] = value;
      data[index + 3] = 70;
    }
    tileCtx.putImageData(imageData, 0, 0);
    grainPattern = ctx.createPattern(tile, "repeat");
  }
  return grainPattern;
}

function applyAudioAmount(features, amount) {
  return {
    energy: Math.min(2.5, features.energy * amount),
    bass: Math.min(2.5, features.bass * amount),
    mid: Math.min(2.5, features.mid * amount),
    treble: Math.min(2.5, features.treble * amount),
    waveform: features.waveform,
    spectrum: features.spectrum
  };
}

function createGradientFill(ctx, width, height, params) {
  if (params.direction === "horizontal") {
    const gradient = ctx.createLinearGradient(0, 0, width, 0);
    gradient.addColorStop(0, params.colorA);
    gradient.addColorStop(1, params.colorB);
    return gradient;
  }
  if (params.direction === "vertical") {
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, params.colorA);
    gradient.addColorStop(1, params.colorB);
    return gradient;
  }
  const gradient = ctx.createRadialGradient(width / 2, height / 2, width * 0.1, width / 2, height / 2, width * 0.6);
  gradient.addColorStop(0, params.colorA);
  gradient.addColorStop(1, params.colorB);
  return gradient;
}

function radialGlow(ctx, x, y, radius, color) {
  const gradient = ctx.createRadialGradient(x, y, radius * 0.1, x, y, radius);
  gradient.addColorStop(0, hexToRgba(color, 0.92));
  gradient.addColorStop(1, hexToRgba(color, 0));
  return gradient;
}

function average(values) {
  return values.reduce((sum, value) => sum + value, 0) / Math.max(values.length, 1);
}

function smooth(previous, next) {
  return previous * 0.7 + next * 0.3;
}

function clampNumber(value, fallback, min, max) {
  const number = Number(value);
  if (Number.isNaN(number)) {
    return fallback;
  }
  return Math.max(min, Math.min(max, number));
}

function sanitizeParamValue(param, value, fallback) {
  if (param.type === "number") {
    return clampNumber(value, fallback, param.min, param.max);
  }
  if (param.type === "color") {
    return safeColor(value, fallback);
  }
  if (param.type === "select") {
    return param.options.includes(value) ? value : fallback;
  }
  return typeof value === "string" ? value : fallback;
}

function safeText(value, fallback) {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function safeColor(value, fallback) {
  return /^#[0-9a-f]{6}$/i.test(value || "") ? value : fallback;
}

function mixColor(a, b, amount) {
  const colorA = safeColor(a, "#ffffff");
  const colorB = safeColor(b, "#ffffff");
  const components = [1, 3, 5].map((index) => {
    const from = parseInt(colorA.slice(index, index + 2), 16);
    const to = parseInt(colorB.slice(index, index + 2), 16);
    return Math.round(from + (to - from) * amount);
  });
  return `rgb(${components.join(",")})`;
}

function hexToRgba(hex, alpha) {
  const color = safeColor(hex, "#ffffff");
  const red = parseInt(color.slice(1, 3), 16);
  const green = parseInt(color.slice(3, 5), 16);
  const blue = parseInt(color.slice(5, 7), 16);
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

function hash(value) {
  return Math.abs(Math.sin(value * 12.9898) * 43758.5453) % 1;
}

function numberParam(key, label, min, max, step, defaultValue) {
  return { type: "number", key, label, min, max, step, defaultValue };
}

function colorParam(key, label, defaultValue) {
  return { type: "color", key, label, defaultValue };
}

function textParam(key, label, defaultValue) {
  return { type: "text", key, label, defaultValue };
}

function selectParam(key, label, options, defaultValue) {
  return { type: "select", key, label, options, defaultValue };
}
