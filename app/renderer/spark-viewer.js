import * as THREE from "three";
import { SplatMesh } from "@sparkjsdev/spark";

const params = new URLSearchParams(window.location.search);
const plyUrl = params.get("plyUrl");
const overlay = document.getElementById("overlay");
const stage = document.getElementById("stage");

const scene = new THREE.Scene();
const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0x000000, 0);
stage.appendChild(renderer.domElement);

const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.01, 100);
const panRoot = new THREE.Group();
const orbitRoot = new THREE.Group();
const baseOrientationRoot = new THREE.Group();
const normalizedRoot = new THREE.Group();
const meshScaleRoot = new THREE.Group();
scene.add(panRoot);
panRoot.add(orbitRoot);
orbitRoot.add(baseOrientationRoot);
baseOrientationRoot.add(normalizedRoot);
normalizedRoot.add(meshScaleRoot);

const lightA = new THREE.HemisphereLight(0xffffff, 0x1f2733, 0.9);
scene.add(lightA);
const lightB = new THREE.DirectionalLight(0xffffff, 0.4);
lightB.position.set(2, 3, 4);
scene.add(lightB);

let splatMesh = null;
let animationHandle = 0;
let pickTargetMode = false;
let baseCenter = new THREE.Vector3();
let baseScale = 1;
let currentCamera = {
  zoom: 100,
  panX: 0,
  panY: 0,
  orbitYaw: 0,
  orbitPitch: 0,
  roll: 0,
  dolly: 0,
  orbitTargetX: 0,
  orbitTargetY: 0,
  orbitTargetZ: 0
};

window.addEventListener("resize", onResize);
window.addEventListener("message", onMessage);
renderer.domElement.addEventListener("click", onStageClick);

if (!plyUrl) {
  overlay.textContent = "No PLY URL provided.";
} else {
  loadSplat(plyUrl);
}

function loadSplat(url) {
  overlay.textContent = "Loading SHARP splat with Spark…";
  try {
    splatMesh = new SplatMesh({
      url: url,
      onLoad: function (mesh) {
        centerMesh(mesh);
        overlay.textContent = "Spark viewer ready.";
      }
    });
    meshScaleRoot.add(splatMesh);
    animate();
  } catch (error) {
    overlay.textContent = error && error.message ? error.message : String(error);
  }
}

function centerMesh(mesh) {
  try {
    const box = mesh.getBoundingBox(false);
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);
    baseCenter.copy(center);
    mesh.position.sub(center);

    const maxExtent = Math.max(size.x, size.y, size.z, 0.001);
    baseScale = 1 / maxExtent;
    meshScaleRoot.scale.setScalar(baseScale);
    applyCamera(currentCamera);
  } catch (_error) {
    applyCamera(currentCamera);
  }
}

function applyCamera(frame) {
  currentCamera = Object.assign({}, currentCamera, frame || {});
  panRoot.position.set(
    -(currentCamera.panX || 0) / 100,
    (currentCamera.panY || 0) / 100,
    0
  );
  orbitRoot.rotation.order = "YXZ";
  orbitRoot.rotation.y = -toRadians(currentCamera.orbitYaw || 0);
  orbitRoot.rotation.x = -toRadians(currentCamera.orbitPitch || 0);
  orbitRoot.rotation.z = -toRadians(currentCamera.roll || 0);
  baseOrientationRoot.rotation.order = "XYZ";
  baseOrientationRoot.rotation.set(Math.PI, 0, 0);
  normalizedRoot.position.set(
    -(currentCamera.orbitTargetX || 0),
    -(currentCamera.orbitTargetY || 0),
    -(currentCamera.orbitTargetZ || 0)
  );

  camera.position.set(0, 0, Math.max(0.03, 0.92 - (currentCamera.dolly || 0) / 260));
  camera.rotation.set(0, 0, 0);
  camera.zoom = Math.max(0.05, (currentCamera.zoom || 100) / 32);
  camera.updateProjectionMatrix();

  overlay.textContent =
    "Spark renderer active\n" +
    "Yaw " + (currentCamera.orbitYaw || 0).toFixed(1) +
    " Pitch " + (currentCamera.orbitPitch || 0).toFixed(1) +
    " Roll " + (currentCamera.roll || 0).toFixed(1) +
    "\nZoom " + (currentCamera.zoom || 100).toFixed(1) +
    " Dolly " + (currentCamera.dolly || 0).toFixed(1) +
    "\nPivot " +
    (currentCamera.orbitTargetX || 0).toFixed(2) +
    ", " +
    (currentCamera.orbitTargetY || 0).toFixed(2) +
    ", " +
    (currentCamera.orbitTargetZ || 0).toFixed(2) +
    (pickTargetMode ? "\nClick to set pivot…" : "");
}

function onMessage(event) {
  const data = event.data;
  if (!data) {
    return;
  }
  if (data.type === "sharp-preview-frame" && data.camera) {
    applyCamera(data.camera);
    return;
  }
  if (data.type === "sharp-set-pick-target-mode") {
    pickTargetMode = Boolean(data.enabled);
    renderer.domElement.style.cursor = pickTargetMode ? "crosshair" : "default";
    applyCamera(currentCamera);
    return;
  }
  if (data.type === "sharp-reset-orbit-target") {
    pickTargetMode = false;
    renderer.domElement.style.cursor = "default";
    applyCamera({
      orbitTargetX: 0,
      orbitTargetY: 0,
      orbitTargetZ: 0
    });
  }
}

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate() {
  animationHandle = requestAnimationFrame(animate);
  renderer.render(scene, camera);
}

function onStageClick(event) {
  if (!pickTargetMode) {
    return;
  }

  const rect = renderer.domElement.getBoundingClientRect();
  const pointer = new THREE.Vector2(
    ((event.clientX - rect.left) / rect.width) * 2 - 1,
    -((event.clientY - rect.top) / rect.height) * 2 + 1
  );
  const raycaster = new THREE.Raycaster();
  raycaster.setFromCamera(pointer, camera);

  const planePoint = normalizedRoot.localToWorld(new THREE.Vector3(0, 0, 0));
  const planeNormal = new THREE.Vector3(0, 0, 1)
    .applyQuaternion(normalizedRoot.getWorldQuaternion(new THREE.Quaternion()))
    .normalize();
  const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(planeNormal, planePoint);
  const hit = new THREE.Vector3();
  if (!raycaster.ray.intersectPlane(plane, hit)) {
    return;
  }

  const local = normalizedRoot.worldToLocal(hit.clone());
  pickTargetMode = false;
  renderer.domElement.style.cursor = "default";
  window.parent.postMessage(
    {
      type: "sharp-orbit-target-picked",
      target: {
        x: local.x,
        y: local.y,
        z: local.z
      }
    },
    "*"
  );
}

function toRadians(value) {
  return (value * Math.PI) / 180;
}

window.addEventListener("beforeunload", function () {
  if (animationHandle) {
    cancelAnimationFrame(animationHandle);
  }
  if (splatMesh && typeof splatMesh.dispose === "function") {
    splatMesh.dispose();
  }
  renderer.dispose();
});
