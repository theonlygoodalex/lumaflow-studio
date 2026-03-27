function sharpCreateRig() {
  app.beginUndoGroup("Create SHARP Rig");

  var comp = app.project.activeItem;
  if (!(comp instanceof CompItem)) {
    alert("Select or open a composition first.");
    app.endUndoGroup();
    return "ERROR:NO_COMP";
  }

  var rig = findSharpRig(comp);
  if (!rig) {
    rig = comp.layers.addNull();
    rig.threeDLayer = true;

    addSlider(rig, "Zoom", 100);
    addSlider(rig, "Pan X", 0);
    addSlider(rig, "Pan Y", 0);
    addAngle(rig, "Orbit Yaw", 0);
    addAngle(rig, "Orbit Pitch", 0);
    addAngle(rig, "Roll", 0);
    addSlider(rig, "Dolly", 0);
  }

  rig.name = "SHARP Camera Rig";

  ensurePreviewPlane(comp, rig);

  app.endUndoGroup();
  return "OK";
}

function addSlider(layer, name, value) {
  var effect = layer.property("ADBE Effect Parade").addProperty("ADBE Slider Control");
  effect.name = name;
  effect.property("ADBE Slider Control-0001").setValue(value);
}

function addAngle(layer, name, value) {
  var effect = layer.property("ADBE Effect Parade").addProperty("ADBE Angle Control");
  effect.name = name;
  effect.property("ADBE Angle Control-0001").setValue(value);
}

function sharpReadCompAnimation() {
  var comp = app.project.activeItem;
  if (!(comp instanceof CompItem)) {
    return JSON.stringify({ error: "NO_COMP" });
  }

  var rig = findSharpRig(comp);
  if (!rig) {
    return JSON.stringify({ error: "NO_RIG" });
  }

  var fps = comp.frameRate;
  var duration = comp.duration;
  var frameCount = Math.floor(duration * fps) + 1;
  var frames = [];

  for (var frame = 0; frame < frameCount; frame++) {
    var time = frame / fps;
    frames.push({
      time: time,
      zoom: getEffectValue(rig, "Zoom", time),
      panX: getEffectValue(rig, "Pan X", time),
      panY: getEffectValue(rig, "Pan Y", time),
      orbitYaw: getEffectValue(rig, "Orbit Yaw", time),
      orbitPitch: getEffectValue(rig, "Orbit Pitch", time),
      roll: getEffectValue(rig, "Roll", time),
      dolly: getEffectValue(rig, "Dolly", time)
    });
  }

  return JSON.stringify({
    name: comp.name,
    width: comp.width,
    height: comp.height,
    fps: fps,
    duration: duration,
    frameCount: frameCount,
    frames: frames
  });
}

function sharpReadCurrentFrame() {
  var comp = app.project.activeItem;
  if (!(comp instanceof CompItem)) {
    return JSON.stringify({ error: "NO_COMP" });
  }

  var rig = findSharpRig(comp);
  if (!rig) {
    return JSON.stringify({ error: "NO_RIG" });
  }

  var time = comp.time;
  return JSON.stringify({
    name: comp.name,
    width: comp.width,
    height: comp.height,
    fps: comp.frameRate,
    time: time,
    frame: Math.round(time * comp.frameRate),
    camera: {
      zoom: getEffectValue(rig, "Zoom", time),
      panX: getEffectValue(rig, "Pan X", time),
      panY: getEffectValue(rig, "Pan Y", time),
      orbitYaw: getEffectValue(rig, "Orbit Yaw", time),
      orbitPitch: getEffectValue(rig, "Orbit Pitch", time),
      roll: getEffectValue(rig, "Roll", time),
      dolly: getEffectValue(rig, "Dolly", time)
    }
  });
}

function sharpImportRenderSequence(firstFramePath, fps) {
  app.beginUndoGroup("Import SHARP Render Sequence");

  if (!app.project) {
    app.newProject();
  }

  var importFile = new File(firstFramePath);
  if (!importFile.exists) {
    app.endUndoGroup();
    return JSON.stringify({ error: "MISSING_FRAME" });
  }

  var options = new ImportOptions(importFile);
  if (options.canImportAs && options.canImportAs(ImportAsType.FOOTAGE)) {
    options.importAs = ImportAsType.FOOTAGE;
  }
  options.sequence = true;
  options.forceAlphabetical = true;

  var footage = app.project.importFile(options);
  if (!footage) {
    app.endUndoGroup();
    return JSON.stringify({ error: "IMPORT_FAILED" });
  }

  footage.mainSource.conformFrameRate = fps;

  var comp = app.project.activeItem;
  if (comp && comp instanceof CompItem) {
    var layer = comp.layers.add(footage);
    layer.name = "SHARP Render";
    app.endUndoGroup();
    return JSON.stringify({
      ok: true,
      importedIntoComp: true,
      itemName: footage.name,
      layerName: layer.name
    });
  }

  app.endUndoGroup();
  return JSON.stringify({
    ok: true,
    importedIntoComp: false,
    itemName: footage.name
  });
}

function findSharpRig(comp) {
  for (var i = 1; i <= comp.layers.length; i++) {
    if (comp.layers[i].name === "SHARP Camera Rig") {
      return comp.layers[i];
    }

    if (
      hasEffect(comp.layers[i], "Zoom") &&
      hasEffect(comp.layers[i], "Pan X") &&
      hasEffect(comp.layers[i], "Pan Y") &&
      hasEffect(comp.layers[i], "Orbit Yaw") &&
      hasEffect(comp.layers[i], "Orbit Pitch") &&
      hasEffect(comp.layers[i], "Roll") &&
      hasEffect(comp.layers[i], "Dolly")
    ) {
      return comp.layers[i];
    }
  }

  return null;
}

function ensurePreviewPlane(comp, rig) {
  var rigRef = 'thisComp.layer("SHARP Camera Rig")';
  var basePlaneWidth = Math.round(comp.width * 0.09);
  var basePlaneHeight = Math.round(comp.height * 0.14);
  var root = ensureGuideNull(comp, "SHARP Guide Root");
  var yawNull = ensureGuideNull(comp, "SHARP Guide Yaw");
  var pitchNull = ensureGuideNull(comp, "SHARP Guide Pitch");
  var rollNull = ensureGuideNull(comp, "SHARP Guide Roll");

  root.parent = null;
  yawNull.parent = root;
  pitchNull.parent = yawNull;
  rollNull.parent = pitchNull;

  root.property("ADBE Transform Group").property("ADBE Position").expression =
    "var rig = " + rigRef + ";\n" +
    "var px = rig.effect(\"Pan X\")(\"Slider\");\n" +
    "var py = rig.effect(\"Pan Y\")(\"Slider\");\n" +
    "var dz = rig.effect(\"Dolly\")(\"Slider\");\n" +
    "[thisComp.width / 2 - px * 8, thisComp.height / 2 - py * 8, 200 - dz * 12];";
  root.property("ADBE Transform Group").property("ADBE Orientation").setValue([0, 0, 0]);
  root.property("ADBE Transform Group").property("ADBE Rotate X").setValue(0);
  root.property("ADBE Transform Group").property("ADBE Rotate Y").setValue(0);
  root.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(0);

  yawNull.property("ADBE Transform Group").property("ADBE Orientation").setValue([0, 0, 0]);
  yawNull.property("ADBE Transform Group").property("ADBE Rotate X").setValue(0);
  yawNull.property("ADBE Transform Group").property("ADBE Rotate Y").expression =
    "var rig = " + rigRef + ";\n" +
    "-rig.effect(\"Orbit Yaw\")(\"Angle\");";
  yawNull.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(0);

  pitchNull.property("ADBE Transform Group").property("ADBE Orientation").setValue([0, 0, 0]);
  pitchNull.property("ADBE Transform Group").property("ADBE Rotate X").expression =
    "var rig = " + rigRef + ";\n" +
    "-rig.effect(\"Orbit Pitch\")(\"Angle\");";
  pitchNull.property("ADBE Transform Group").property("ADBE Rotate Y").setValue(0);
  pitchNull.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(0);

  rollNull.property("ADBE Transform Group").property("ADBE Orientation").setValue([0, 0, 0]);
  rollNull.property("ADBE Transform Group").property("ADBE Rotate X").setValue(0);
  rollNull.property("ADBE Transform Group").property("ADBE Rotate Y").setValue(0);
  rollNull.property("ADBE Transform Group").property("ADBE Rotate Z").expression =
    "var rig = " + rigRef + ";\n" +
    "-rig.effect(\"Roll\")(\"Angle\");";

  var plane = findLayerByName(comp, "SHARP Preview Plane");
  if (!plane) {
    plane = comp.layers.addSolid(
      [0.95, 0.72, 0.42],
      "SHARP Preview Plane",
      basePlaneWidth,
      basePlaneHeight,
      comp.pixelAspect,
      comp.duration
    );
    plane.threeDLayer = true;
    plane.motionBlur = true;
    plane.label = 10;
    plane.opacity.setValue(70);
  }

  plane.guideLayer = true;
  plane.locked = false;
  plane.parent = rollNull;
  plane.property("ADBE Transform Group").property("ADBE Position").setValue([0, 0, 0]);
  plane.property("ADBE Transform Group").property("ADBE Orientation").setValue([0, 0, 0]);
  plane.property("ADBE Transform Group").property("ADBE Rotate X").setValue(0);
  plane.property("ADBE Transform Group").property("ADBE Rotate Y").setValue(0);
  plane.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(0);
  plane.property("ADBE Transform Group").property("ADBE Scale").expression =
    "var rig = " + rigRef + ";\n" +
    "var z = rig.effect(\"Zoom\")(\"Slider\") / 100;\n" +
    "[100 * z, 100 * z, 100];";

  var frame = findLayerByName(comp, "SHARP Preview Frame");
  if (!frame) {
    frame = comp.layers.addShape();
    frame.name = "SHARP Preview Frame";
    frame.threeDLayer = true;
    frame.label = 14;

    var contents = frame.property("ADBE Root Vectors Group");
    var group = contents.addProperty("ADBE Vector Group");
    group.name = "Frame";
    var rect = group.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Rect");
    rect.property("ADBE Vector Rect Size").setValue([basePlaneWidth, basePlaneHeight]);
    var stroke = group.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Stroke");
    stroke.property("ADBE Vector Stroke Color").setValue([1, 0.75, 0.35]);
    stroke.property("ADBE Vector Stroke Width").setValue(8);
    var fill = group.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Fill");
    fill.property("ADBE Vector Fill Opacity").setValue(0);
  }

  frame.guideLayer = true;
  frame.parent = plane;
  frame.property("ADBE Transform Group").property("ADBE Position").setValue([0, 0, 0]);
  frame.property("ADBE Transform Group").property("ADBE Orientation").setValue([0, 0, 0]);
  frame.property("ADBE Transform Group").property("ADBE Rotate X").setValue(0);
  frame.property("ADBE Transform Group").property("ADBE Rotate Y").setValue(0);
  frame.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(0);
  removePreviewCamera(comp);

  var note = findLayerByName(comp, "SHARP Rig Notes");
  if (!note) {
    note = comp.layers.addText("Guide plane = approximate splat size. Zoom/Pan/Orbit/Dolly should roughly track the render.");
    note.name = "SHARP Rig Notes";
    note.guideLayer = true;
    note.label = 9;
    note.property("ADBE Transform Group").property("ADBE Position").setValue([comp.width / 2, 80]);
  }
}

function findLayerByName(comp, name) {
  for (var i = 1; i <= comp.layers.length; i++) {
    if (comp.layers[i].name === name) {
      return comp.layers[i];
    }
  }

  return null;
}

function removePreviewCamera(comp) {
  var camera = findLayerByName(comp, "SHARP Preview Camera");
  if (camera) {
    camera.remove();
  }
}

function ensureGuideNull(comp, name) {
  var layer = findLayerByName(comp, name);
  if (!layer) {
    layer = comp.layers.addNull();
    layer.name = name;
    layer.threeDLayer = true;
    layer.guideLayer = true;
    layer.label = 11;
    layer.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([50, 50, 0]);
  }

  layer.guideLayer = true;
  layer.enabled = true;
  return layer;
}

function getEffectValue(layer, name, time) {
  var effect = layer.property("ADBE Effect Parade").property(name);
  if (!effect) {
    return 0;
  }

  var prop = effect.property(1);
  return prop.valueAtTime(time, false);
}

function hasEffect(layer, name) {
  var parade = layer.property("ADBE Effect Parade");
  if (!parade) {
    return false;
  }

  return parade.property(name) !== null;
}
