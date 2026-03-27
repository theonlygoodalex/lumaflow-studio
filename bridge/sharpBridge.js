const fs = require("fs");
const path = require("path");
const { spawn, execFile } = require("child_process");

function runCommand(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      env: process.env,
      cwd: options.cwd || process.cwd()
    });

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });

    child.on("error", reject);
    child.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(stderr || stdout || `${command} exited with code ${code}`));
        return;
      }

      resolve({
        stdout,
        stderr
      });
    });
  });
}

function findSharpExecutable() {
  if (process.env.SHARP_CLI_PATH) {
    return Promise.resolve(process.env.SHARP_CLI_PATH);
  }

  return new Promise((resolve, reject) => {
    execFile(
      "bash",
      ["-lc", "command -v sharp"],
      { env: process.env },
      (error, stdout) => {
        if (error || !stdout.trim()) {
          reject(new Error("Could not find the SHARP CLI. Activate the SHARP environment first."));
          return;
        }

        resolve(stdout.trim());
      }
    );
  });
}

async function validateSharpCli() {
  try {
    const sharpExecutable = await findSharpExecutable();
    const result = await runCommand(sharpExecutable, ["--help"]);
    return {
      available: true,
      executable: sharpExecutable,
      summary: result.stdout.split("\n").slice(0, 4).join("\n")
    };
  } catch (error) {
    return {
      available: false,
      summary: error.message
    };
  }
}

async function runSharpPredict({ inputImagePath, outputDir, checkpoint }) {
  const sharpExecutable = await findSharpExecutable();
  const inputDir = path.dirname(inputImagePath);
  const args = ["predict", "-i", inputDir, "-o", outputDir];

  if (checkpoint) {
    args.push("-c", checkpoint);
  }

  const result = await runCommand(sharpExecutable, args);

  const plyPath = findFirstPly(outputDir);
  if (!plyPath) {
    throw new Error("SHARP completed but no .ply output was found.");
  }

  return {
    plyPath,
    logs: [result.stdout, result.stderr].filter(Boolean).join("\n")
  };
}

function findFirstPly(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const nested = findFirstPly(fullPath);
      if (nested) {
        return nested;
      }
      continue;
    }

    if (entry.isFile() && fullPath.endsWith(".ply")) {
      return fullPath;
    }
  }

  return null;
}

module.exports = {
  runSharpPredict,
  validateSharpCli
};
