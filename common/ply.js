(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.SharpAePly = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  function parsePlyBuffer(buffer, options) {
    options = options || {};
    var bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    var headerEnd = findHeaderEnd(bytes);
    var headerText = decodeAscii(bytes.subarray(0, headerEnd));
    var header = parseHeader(headerText);
    var body = bytes.subarray(headerEnd);
    var vertices =
      header.format === "ascii"
        ? parseAsciiVertices(decodeAscii(body), header, options)
        : parseBinaryVertices(body.buffer.slice(body.byteOffset, body.byteOffset + body.byteLength), header, options);

    normalizeVertices(vertices);
    return {
      header: header,
      vertices: vertices
    };
  }

  function findHeaderEnd(bytes) {
    for (var index = 0; index < bytes.length - 9; index += 1) {
      if (
        bytes[index] === 101 &&
        bytes[index + 1] === 110 &&
        bytes[index + 2] === 100 &&
        bytes[index + 3] === 95 &&
        bytes[index + 4] === 104 &&
        bytes[index + 5] === 101 &&
        bytes[index + 6] === 97 &&
        bytes[index + 7] === 100 &&
        bytes[index + 8] === 101 &&
        bytes[index + 9] === 114
      ) {
        var cursor = index + 10;
        while (cursor < bytes.length && (bytes[cursor] === 10 || bytes[cursor] === 13)) {
          cursor += 1;
        }
        return cursor;
      }
    }

    throw new Error("Invalid PLY: missing end_header.");
  }

  function decodeAscii(bytes) {
    if (typeof TextDecoder !== "undefined") {
      return new TextDecoder("ascii").decode(bytes);
    }

    var text = "";
    for (var index = 0; index < bytes.length; index += 1) {
      text += String.fromCharCode(bytes[index]);
    }
    return text;
  }

  function parseHeader(text) {
    var lines = text.replace(/\r/g, "").split("\n");
    var format = null;
    var vertexCount = 0;
    var properties = [];
    var inVertexElement = false;

    for (var index = 0; index < lines.length; index += 1) {
      var line = lines[index].trim();
      if (!line) {
        continue;
      }

      var parts = line.split(/\s+/);
      if (parts[0] === "format") {
        if (parts[1] === "ascii") {
          format = "ascii";
        } else if (parts[1] === "binary_little_endian") {
          format = "binary_little_endian";
        } else {
          throw new Error("Unsupported PLY format: " + parts[1]);
        }
      } else if (parts[0] === "element") {
        inVertexElement = parts[1] === "vertex";
        if (inVertexElement) {
          vertexCount = parseInt(parts[2], 10);
          properties = [];
        }
      } else if (parts[0] === "property" && inVertexElement) {
        if (parts[1] === "list") {
          throw new Error("PLY list properties are not supported for vertices.");
        }

        properties.push({
          type: parts[1],
          name: parts[2]
        });
      } else if (parts[0] === "end_header") {
        break;
      }
    }

    if (!format || !vertexCount || !properties.length) {
      throw new Error("Invalid PLY header.");
    }

    return {
      format: format,
      vertexCount: vertexCount,
      properties: properties
    };
  }

  function parseAsciiVertices(text, header, options) {
    var lines = text.replace(/\r/g, "").split("\n");
    var vertices = [];
    var maxVertices = options.maxVertices || 0;
    var sampleEvery = maxVertices && header.vertexCount > maxVertices ? header.vertexCount / maxVertices : 1;
    var accepted = 0;
    var seen = 0;

    for (var index = 0; index < lines.length && seen < header.vertexCount; index += 1) {
      var line = lines[index].trim();
      if (!line) {
        continue;
      }

      var parts = line.split(/\s+/);
      if (parts.length < header.properties.length) {
        continue;
      }

      if (!maxVertices || shouldKeepVertex(seen, accepted, sampleEvery, maxVertices)) {
        vertices.push(buildVertex(parts, header.properties));
        accepted += 1;
      }
      seen += 1;
    }

    return vertices;
  }

  function parseBinaryVertices(buffer, header, options) {
    var view = new DataView(buffer);
    var vertices = [];
    var offset = 0;
    var maxVertices = options.maxVertices || 0;
    var sampleEvery = maxVertices && header.vertexCount > maxVertices ? header.vertexCount / maxVertices : 1;
    var accepted = 0;

    for (var index = 0; index < header.vertexCount; index += 1) {
      var keep = !maxVertices || shouldKeepVertex(index, accepted, sampleEvery, maxVertices);
      var values = keep ? [] : null;
      for (var propIndex = 0; propIndex < header.properties.length; propIndex += 1) {
        var prop = header.properties[propIndex];
        var readResult = readBinaryValue(view, offset, prop.type);
        if (keep) {
          values.push(readResult.value);
        }
        offset = readResult.offset;
      }

      if (keep) {
        vertices.push(buildVertex(values, header.properties));
        accepted += 1;
      }
    }

    return vertices;
  }

  function shouldKeepVertex(index, accepted, sampleEvery, maxVertices) {
    if (accepted >= maxVertices) {
      return false;
    }
    return index >= Math.floor(accepted * sampleEvery);
  }

  function readBinaryValue(view, offset, type) {
    if (type === "float" || type === "float32") {
      return { value: view.getFloat32(offset, true), offset: offset + 4 };
    }
    if (type === "double" || type === "float64") {
      return { value: view.getFloat64(offset, true), offset: offset + 8 };
    }
    if (type === "uchar" || type === "uint8") {
      return { value: view.getUint8(offset), offset: offset + 1 };
    }
    if (type === "char" || type === "int8") {
      return { value: view.getInt8(offset), offset: offset + 1 };
    }
    if (type === "ushort" || type === "uint16") {
      return { value: view.getUint16(offset, true), offset: offset + 2 };
    }
    if (type === "short" || type === "int16") {
      return { value: view.getInt16(offset, true), offset: offset + 2 };
    }
    if (type === "uint" || type === "uint32") {
      return { value: view.getUint32(offset, true), offset: offset + 4 };
    }
    if (type === "int" || type === "int32") {
      return { value: view.getInt32(offset, true), offset: offset + 4 };
    }

    throw new Error("Unsupported PLY property type: " + type);
  }

  function buildVertex(rawValues, properties) {
    var vertex = {
      x: 0,
      y: 0,
      z: 0,
      r: 255,
      g: 255,
      b: 255,
      a: 1,
      size: 1
    };

    for (var index = 0; index < properties.length; index += 1) {
      var name = properties[index].name;
      var value = typeof rawValues[index] === "string" ? parseFloat(rawValues[index]) : rawValues[index];
      if (name === "x" || name === "y" || name === "z") {
        vertex[name] = value;
      } else if (name === "red" || name === "r" || name === "f_dc_0") {
        vertex.r = normalizeColor(value, name === "f_dc_0");
      } else if (name === "green" || name === "g" || name === "f_dc_1") {
        vertex.g = normalizeColor(value, name === "f_dc_1");
      } else if (name === "blue" || name === "b" || name === "f_dc_2") {
        vertex.b = normalizeColor(value, name === "f_dc_2");
      } else if (name === "opacity") {
        vertex.a = sigmoid(value);
      } else if (name === "alpha") {
        vertex.a = value > 1 ? value / 255 : value;
      } else if (name === "scale_0") {
        vertex.size = Math.exp(value);
      }
    }

    return vertex;
  }

  function normalizeColor(value, isSphericalHarmonicDc) {
    if (isSphericalHarmonicDc) {
      var normalized = (0.28209479177387814 * value + 0.5) * 255;
      return clamp255(normalized);
    }
    if (value <= 1) {
      return clamp255(value * 255);
    }
    return clamp255(value);
  }

  function normalizeVertices(vertices) {
    if (!vertices.length) {
      return;
    }

    var minX = Infinity;
    var minY = Infinity;
    var minZ = Infinity;
    var maxX = -Infinity;
    var maxY = -Infinity;
    var maxZ = -Infinity;

    for (var index = 0; index < vertices.length; index += 1) {
      var vertex = vertices[index];
      minX = Math.min(minX, vertex.x);
      minY = Math.min(minY, vertex.y);
      minZ = Math.min(minZ, vertex.z);
      maxX = Math.max(maxX, vertex.x);
      maxY = Math.max(maxY, vertex.y);
      maxZ = Math.max(maxZ, vertex.z);
      vertex.a = clamp01(vertex.a);
      vertex.size = Math.max(0.001, vertex.size);
    }

    var centerX = (minX + maxX) * 0.5;
    var centerY = (minY + maxY) * 0.5;
    var centerZ = (minZ + maxZ) * 0.5;
    var extent = Math.max(maxX - minX, maxY - minY, maxZ - minZ) || 1;
    var invExtent = 1 / extent;

    for (var pointIndex = 0; pointIndex < vertices.length; pointIndex += 1) {
      var point = vertices[pointIndex];
      point.x = (point.x - centerX) * invExtent;
      point.y = -(point.y - centerY) * invExtent;
      point.z = (point.z - centerZ) * invExtent;
    }
  }

  function sigmoid(value) {
    return 1 / (1 + Math.exp(-value));
  }

  function clamp01(value) {
    return Math.max(0, Math.min(1, value));
  }

  function clamp255(value) {
    return Math.max(0, Math.min(255, Math.round(value)));
  }

  return {
    parsePlyBuffer: parsePlyBuffer
  };
});
