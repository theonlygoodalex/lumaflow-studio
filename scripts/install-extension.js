const fs = require("fs");
const path = require("path");
const os = require("os");

const projectRoot = path.resolve(__dirname, "..");
const extensionId = "sharp-ae";
const extensionRoot = path.join(
  os.homedir(),
  "Library",
  "Application Support",
  "Adobe",
  "CEP",
  "extensions",
  extensionId
);
const entriesToCopy = [
  "CSXS",
  "host",
  "panel",
  "common",
  "README.md"
];

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function copyRecursive(source, destination) {
  const stat = fs.statSync(source);
  if (stat.isDirectory()) {
    ensureDir(destination);
    const entries = fs.readdirSync(source);
    for (const entry of entries) {
      copyRecursive(path.join(source, entry), path.join(destination, entry));
    }
    return;
  }

  ensureDir(path.dirname(destination));
  fs.copyFileSync(source, destination);
}

function install() {
  if (fs.existsSync(extensionRoot)) {
    fs.rmSync(extensionRoot, { recursive: true, force: true });
  }
  ensureDir(extensionRoot);
  for (const entry of entriesToCopy) {
    copyRecursive(
      path.join(projectRoot, entry),
      path.join(extensionRoot, entry)
    );
  }
  process.stdout.write(extensionRoot);
}

install();
