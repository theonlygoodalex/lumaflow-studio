(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.SharpAeCamera = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  function degreesToRadians(value) {
    return (value * Math.PI) / 180;
  }

  function buildCamera(frame) {
    var orbitYaw = degreesToRadians(frame.orbitYaw || 0);
    var orbitPitch = degreesToRadians(frame.orbitPitch || 0);
    var roll = degreesToRadians(frame.roll || 0);
    var zoom = (frame.zoom || 100) / 100;
    var dolly = frame.dolly || 0;
    var panX = (frame.panX || 0) / 100;
    var panY = (frame.panY || 0) / 100;
    var orbitTargetX = frame.orbitTargetX || 0;
    var orbitTargetY = frame.orbitTargetY || 0;
    var orbitTargetZ = frame.orbitTargetZ || 0;

    return {
      orbitYaw: orbitYaw,
      orbitPitch: orbitPitch,
      roll: roll,
      zoom: zoom,
      distance: Math.max(0.2, 2.4 - dolly / 150),
      panX: panX,
      panY: panY,
      orbitTargetX: orbitTargetX,
      orbitTargetY: orbitTargetY,
      orbitTargetZ: orbitTargetZ,
      focalLength: 1.35 * zoom
    };
  }

  function transformPoint(point, camera) {
    var x = point.x - camera.orbitTargetX;
    var y = point.y - camera.orbitTargetY;
    var z = point.z - camera.orbitTargetZ;

    var yaw = rotateY(x, y, z, -camera.orbitYaw);
    var pitch = rotateX(yaw.x, yaw.y, yaw.z, -camera.orbitPitch);
    var roll = rotateZ(pitch.x, pitch.y, pitch.z, -camera.roll);

    return {
      x: roll.x - camera.panX,
      y: roll.y + camera.panY,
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

  return {
    buildCamera: buildCamera,
    projectPoint: projectPoint,
    transformPoint: transformPoint
  };
});
