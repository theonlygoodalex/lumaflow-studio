(function () {
  var csInterface = window.__adobe_cep__ ? new CSInterface() : null;
  var bridgeBase = "http://127.0.0.1:3478";
  var currentShot = null;

  var statusBox = document.getElementById("statusBox");
  var statusTitle = document.getElementById("statusTitle");
  var viewerFrame = document.getElementById("viewerFrame");
  var viewerMeta = document.getElementById("viewerMeta");
  var renderQualitySelect = document.getElementById("renderQualitySelect");
  var bridgeBanner = document.getElementById("bridgeBanner");
  var bridgeBannerTitle = document.getElementById("bridgeBannerTitle");
  var bridgeBannerText = document.getElementById("bridgeBannerText");
  var bridgeConnected = false;

  document.getElementById("healthButton").addEventListener("click", checkHealth);
  document.getElementById("generateButton").addEventListener("click", generateSplat);
  document.getElementById("createRigButton").addEventListener("click", createRig);
  document.getElementById("previewCurrentFrameButton").addEventListener("click", previewCurrentFrame);
  document.getElementById("renderKeysButton").addEventListener("click", renderFromKeys);
  document.getElementById("copyStatusButton").addEventListener("click", copyStatus);
  document.getElementById("clearStatusButton").addEventListener("click", clearStatus);
  document.getElementById("bridgeRetryButton").addEventListener("click", function () {
    checkHealth(true);
  });

  checkHealth(false);

  function setStatus(message, title) {
    statusTitle.textContent = title || "Status";
    statusBox.value = message;
    statusBox.scrollTop = 0;
  }

  async function checkHealth(showStatus) {
    if (showStatus !== false) {
      setStatus("Checking local bridge...", "Bridge Check");
    }

    try {
      var response = await fetch(bridgeBase + "/health");
      var json = await response.json();
      bridgeConnected = Boolean(response.ok && json && json.ok);
      updateBridgeBanner();
      if (showStatus !== false) {
        setStatus(JSON.stringify(json, null, 2), "Bridge Check");
      }
      return bridgeConnected;
    } catch (_error) {
      bridgeConnected = false;
      updateBridgeBanner();
      if (showStatus !== false) {
        setStatus("Could not reach the SHARP bridge.", "Bridge Check");
      }
      return false;
    }
  }

  async function generateSplat() {
    var imageInput = document.getElementById("imageInput");
    var checkpoint = document.getElementById("checkpointInput").value.trim();
    if (!imageInput.files.length) {
      setStatus("Select an image first.", "Generate");
      return;
    }

    if (!(await ensureBridgeConnected("Generate"))) {
      return;
    }

    setStatus("Uploading image and running SHARP...", "Generate");

    var formData = new FormData();
    formData.append("image", imageInput.files[0]);
    if (checkpoint) {
      formData.append("checkpoint", checkpoint);
    }

    var response = await fetch(bridgeBase + "/api/generate", {
      method: "POST",
      body: formData
    });

    var json = await response.json();
    if (!response.ok) {
      setStatus(json.error || "Generation failed.", "Generate");
      return;
    }

    currentShot = json;
    viewerMeta.textContent = json.plyPath;
    loadPreview(json.plyPath);
    setStatus(JSON.stringify(json, null, 2), "Generate");
  }

  function createRig() {
    if (!csInterface) {
      setStatus("CSInterface is unavailable outside After Effects.", "Create Rig");
      return;
    }

    setStatus("Creating keyframeable SHARP rig in active composition...", "Create Rig");
    csInterface.evalScript("sharpCreateRig()", function (result) {
      setStatus("AE rig result: " + result, "Create Rig");
    });
  }

  function previewCurrentFrame() {
    if (!currentShot) {
      setStatus("Generate a splat first.", "Preview");
      return;
    }

    if (!csInterface) {
      setStatus("CSInterface is unavailable outside After Effects.", "Preview");
      return;
    }

    setStatus("Reading current AE frame...", "Preview");
    csInterface.evalScript("sharpReadCurrentFrame()", function (result) {
      var payload = JSON.parse(result);
      if (payload.error) {
        setStatus("AE error: " + payload.error, "Preview");
        return;
      }

      sendPreviewFrame(payload.camera);
      setStatus(
        "Preview synced to comp frame " + payload.frame + " at " + payload.time.toFixed(2) + "s.",
        "Preview"
      );
    });
  }

  function renderFromKeys() {
    if (!currentShot) {
      setStatus("Generate a splat first.", "Render");
      return;
    }

    if (!csInterface) {
      setStatus("CSInterface is unavailable outside After Effects.", "Render");
      return;
    }

    setStatus("Sampling AE keyframes...", "Render");
    csInterface.evalScript("sharpReadCompAnimation()", async function (result) {
      var comp = JSON.parse(result);
      if (comp.error) {
        setStatus("AE error: " + comp.error, "Render");
        return;
      }

      setStatus("Sending camera path to bridge renderer...", "Render");
      var response = await fetch(bridgeBase + "/api/render-sequence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shotId: currentShot.shotId,
          plyPath: currentShot.plyPath,
          comp: comp,
          renderQuality: renderQualitySelect.value
        })
      });

      var json = await response.json();
      if (!response.ok) {
        setStatus(json.error || "Render failed.", "Render");
        return;
      }

      if (!json.frames || !json.frames.length) {
        setStatus("Render completed but no frames were returned.", "Render");
        return;
      }

      setStatus("Importing rendered sequence into After Effects...", "Render");
      var firstFrame = json.frames[0].replace(/\\/g, "\\\\");
      var importScript = 'sharpImportRenderSequence("' + firstFrame + '", ' + comp.fps + ')';
      csInterface.evalScript(importScript, function (importResult) {
        var parsedImportResult;
        try {
          parsedImportResult = JSON.parse(importResult);
        } catch (_error) {
          parsedImportResult = { raw: importResult };
        }

        setStatus(
          JSON.stringify(
            {
              render: json,
              importResult: parsedImportResult
            },
            null,
            2
          ),
          "Render"
        );
      });
    });
  }

  function loadPreview(plyPath) {
    var previewUrl = bridgeBase + "/api/preview-data?path=" + encodeURIComponent(plyPath);
    var cacheBust = Date.now();
    var url =
      bridgeBase +
      "/panel/preview.html?previewUrl=" +
      encodeURIComponent(previewUrl) +
      "&plyPath=" +
      encodeURIComponent(plyPath) +
      "&v=" +
      cacheBust;
    viewerFrame.src = url;
  }

  function sendPreviewFrame(camera) {
    try {
      viewerFrame.contentWindow.postMessage(
        {
          type: "sharp-preview-frame",
          camera: camera
        },
        "*"
      );
    } catch (_error) {
      setStatus("Preview is not ready yet. Try again in a moment.", "Preview");
    }
  }

  async function copyStatus() {
    statusBox.select();
    statusBox.setSelectionRange(0, statusBox.value.length);
    try {
      await navigator.clipboard.writeText(statusBox.value);
      statusTitle.textContent = "Status Copied";
    } catch (_error) {
      document.execCommand("copy");
      statusTitle.textContent = "Status Copied";
    }
  }

  function clearStatus() {
    setStatus("Ready.", "Status");
  }

  async function ensureBridgeConnected(actionName) {
    if (bridgeConnected) {
      return true;
    }

    var connected = await checkHealth(false);
    if (connected) {
      return true;
    }

    updateBridgeBanner();
    alert(
      actionName +
        ' needs the SHARP helper app.\n\nPlease make sure the companion app is open and the engine is running, then try again.'
    );
    setStatus("Bridge is unavailable. Open the SHARP companion app and try again.", actionName);
    return false;
  }

  function updateBridgeBanner() {
    bridgeBanner.hidden = bridgeConnected;
    if (bridgeConnected) {
      return;
    }

    bridgeBannerTitle.textContent = "SHARP helper not connected";
    bridgeBannerText.textContent = "Open the companion app. The plugin will connect automatically when the bridge becomes available.";
  }
})();
