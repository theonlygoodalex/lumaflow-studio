const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const { parsePlyBuffer } = require("../common/ply");
const { buildCamera, transformPoint, projectPoint } = require("../common/camera");

function clampFrameCount(value) {
  return Math.max(1, Math.min(10000, Math.floor(value)));
}

function getRenderPointBudget(renderQuality) {
  if (renderQuality === "ultra") {
    return 140000;
  }
  if (renderQuality === "high") {
    return 90000;
  }
  if (renderQuality === "draft") {
    return 30000;
  }
  return 60000;
}

async function renderSequenceFromCameraPath({ plyPath, renderDir, comp, renderQuality, imageFormat }) {
  const totalFrames = clampFrameCount(comp.frameCount || 1);
  const parsed = parsePlyBuffer(fs.readFileSync(plyPath));
  const pointBudget = getRenderPointBudget(renderQuality);
  const format = imageFormat === "tga" ? "tga" : "png";
  const points = sampleVertices(parsed.vertices, pointBudget);
  const manifest = {
    plyPath,
    renderDir,
    width: comp.width,
    height: comp.height,
    fps: comp.fps,
    frameCount: totalFrames,
    frames: comp.frames || [],
    renderQuality: renderQuality || "balanced",
    pointBudget: pointBudget,
    imageFormat: format
  };

  fs.writeFileSync(
    path.join(renderDir, "camera-path.json"),
    JSON.stringify(manifest, null, 2),
    "utf8"
  );

  const renderedFrames = [];
  for (let index = 0; index < totalFrames; index += 1) {
    const extension = format === "png" ? "png" : "tga";
    const fileName = `frame_${String(index).padStart(5, "0")}.${extension}`;
    const filePath = path.join(renderDir, fileName);
    const frame = manifest.frames[index] || manifest.frames[manifest.frames.length - 1] || {};
    const pixels = renderFrame(points, comp.width, comp.height, frame);
    fs.writeFileSync(
      filePath,
      format === "png" ? encodePng(comp.width, comp.height, pixels) : encodeTga(comp.width, comp.height, pixels)
    );
    renderedFrames.push(filePath);
  }

  return {
    renderDir,
    manifestPath: path.join(renderDir, "camera-path.json"),
    renderQuality: manifest.renderQuality,
    pointBudget: pointBudget,
    imageFormat: format,
    frames: renderedFrames
  };
}

function sampleVertices(vertices, maxCount) {
  if (vertices.length <= maxCount) {
    return vertices;
  }

  const sampled = [];
  const stride = vertices.length / maxCount;
  for (let index = 0; index < maxCount; index += 1) {
    sampled.push(vertices[Math.floor(index * stride)]);
  }
  return sampled;
}

function renderFrame(points, width, height, frame) {
  const pixels = new Uint8Array(width * height * 4);
  const camera = buildCamera(frame);
  const projected = [];

  for (let index = 0; index < points.length; index += 1) {
    const point = points[index];
    const transformed = transformPoint(point, camera);
    const screen = projectPoint(transformed, width, height, camera);
    if (!screen) {
      continue;
    }

    projected.push({
      x: screen.x,
      y: screen.y,
      depth: screen.depth,
      radius: Math.max(1.25, Math.min(28, point.size * screen.scale * 230)),
      alpha: Math.max(0.06, Math.min(0.98, point.a * 1.35)),
      r: point.r,
      g: point.g,
      b: point.b
    });
  }

  projected.sort((a, b) => b.depth - a.depth);

  for (let index = 0; index < projected.length; index += 1) {
    drawSplat(pixels, width, height, projected[index]);
  }

  return pixels;
}

function drawSplat(pixels, width, height, splat) {
  const minX = Math.max(0, Math.floor(splat.x - splat.radius));
  const maxX = Math.min(width - 1, Math.ceil(splat.x + splat.radius));
  const minY = Math.max(0, Math.floor(splat.y - splat.radius));
  const maxY = Math.min(height - 1, Math.ceil(splat.y + splat.radius));
  const invRadius = 1 / Math.max(0.001, splat.radius);

  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      const dx = (x + 0.5 - splat.x) * invRadius;
      const dy = (y + 0.5 - splat.y) * invRadius;
      const dist2 = dx * dx + dy * dy;
      if (dist2 >= 1) {
        continue;
      }

      const weight = Math.exp(-dist2 * 2.6) * splat.alpha;
      const pixelIndex = (y * width + x) * 4;
      blendPixel(pixels, pixelIndex, splat.r, splat.g, splat.b, weight);
    }
  }
}

function blendPixel(pixels, index, r, g, b, alpha) {
  const existingAlpha = pixels[index + 3] / 255;
  const outAlpha = alpha + existingAlpha * (1 - alpha);
  if (outAlpha <= 0) {
    return;
  }

  const existingR = pixels[index];
  const existingG = pixels[index + 1];
  const existingB = pixels[index + 2];
  const blendedR = (r * alpha + existingR * existingAlpha * (1 - alpha)) / outAlpha;
  const blendedG = (g * alpha + existingG * existingAlpha * (1 - alpha)) / outAlpha;
  const blendedB = (b * alpha + existingB * existingAlpha * (1 - alpha)) / outAlpha;

  pixels[index] = clampByte(blendedR);
  pixels[index + 1] = clampByte(blendedG);
  pixels[index + 2] = clampByte(blendedB);
  pixels[index + 3] = clampByte(outAlpha * 255);
}

function encodeTga(width, height, rgbaPixels) {
  const header = Buffer.alloc(18);
  header[2] = 2;
  header.writeUInt16LE(width, 12);
  header.writeUInt16LE(height, 14);
  header[16] = 32;
  header[17] = 0x28;

  const image = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const src = (y * width + x) * 4;
      const dst = src;
      image[dst] = rgbaPixels[src + 2];
      image[dst + 1] = rgbaPixels[src + 1];
      image[dst + 2] = rgbaPixels[src];
      image[dst + 3] = rgbaPixels[src + 3];
    }
  }

  return Buffer.concat([header, image]);
}

function encodePng(width, height, rgbaPixels) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0;
    for (let x = 0; x < stride; x += 1) {
      raw[rowStart + 1 + x] = rgbaPixels[y * stride + x];
    }
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    createPngChunk("IHDR", ihdr),
    createPngChunk("IDAT", compressed),
    createPngChunk("IEND", Buffer.alloc(0))
  ]);
}

function createPngChunk(type, data) {
  const typeBuffer = Buffer.from(type, "ascii");
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(calculateCrc32(Buffer.concat([typeBuffer, data])), 0);
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function calculateCrc32(buffer) {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    crc ^= buffer[i];
    for (let j = 0; j < 8; j += 1) {
      const mask = -(crc & 1);
      crc = (crc >>> 1) ^ (0xedb88320 & mask);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function clampByte(value) {
  return Math.max(0, Math.min(255, Math.round(value)));
}

module.exports = {
  renderSequenceFromCameraPath
};
