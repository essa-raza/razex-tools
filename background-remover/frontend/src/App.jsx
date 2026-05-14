import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "./App.css";

const PRIMARY_API_BASE_URL =
  import.meta.env.VITE_API_URL || `http://${window.location.hostname}:5050`;
const LOCAL_API_BASE_URL = `http://${window.location.hostname}:5050`;
const API_BASE_URLS = Array.from(new Set([PRIMARY_API_BASE_URL, LOCAL_API_BASE_URL]));
const HISTORY_LIMIT = 24;
const MAX_FILE_SIZE_MB = 20;
const MAX_FILE_SIZE = MAX_FILE_SIZE_MB * 1024 * 1024;
const BACKGROUND_SWATCHES = ["#ffffff", "#f8fafc", "#101827", "#1f54a7", "#176c5d", "#f3c14b"];

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

function wait(ms) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

async function apiFetch(path, options = {}) {
  let lastError;

  for (const [index, baseUrl] of API_BASE_URLS.entries()) {
    try {
      const response = await fetch(`${baseUrl}${path}`, options);

      if (response.ok) {
        return { response, baseUrl };
      }

      const contentType = response.headers.get("content-type") || "";
      const isLastApi = index === API_BASE_URLS.length - 1;

      if (response.status < 500 && (contentType.includes("application/json") || isLastApi)) {
        return { response, baseUrl };
      }

      lastError = new Error(`API returned ${response.status}`);
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError || new Error("Could not connect to the background remover.");
}

function drawImageCover(context, image, width, height) {
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const drawWidth = image.naturalWidth * scale;
  const drawHeight = image.naturalHeight * scale;
  const offsetX = (width - drawWidth) / 2;
  const offsetY = (height - drawHeight) / 2;

  context.drawImage(image, offsetX, offsetY, drawWidth, drawHeight);
}

function App() {
  const fileInputRef = useRef(null);
  const backgroundInputRef = useRef(null);
  const editCanvasRef = useRef(null);
  const originalImageRef = useRef(null);
  const beforeObjectRef = useRef("");
  const afterObjectRef = useRef("");
  const refinedObjectRef = useRef("");
  const customBackgroundObjectRef = useRef("");
  const historyRef = useRef([]);
  const historyIndexRef = useRef(-1);
  const drawingRef = useRef(false);
  const lastPointRef = useRef(null);
  const canvasSourceRef = useRef("");

  const [file, setFile] = useState(null);
  const [beforeUrl, setBeforeUrl] = useState("");
  const [afterUrl, setAfterUrl] = useState("");
  const [refinedUrl, setRefinedUrl] = useState("");
  const [slider, setSlider] = useState(50);
  const [loading, setLoading] = useState(false);
  const [jobStatus, setJobStatus] = useState("");
  const [error, setError] = useState("");
  const [activeView, setActiveView] = useState("compare");
  const [brushMode, setBrushMode] = useState("erase");
  const [brushSize, setBrushSize] = useState(34);
  const [zoom, setZoom] = useState(1);
  const [backgroundMode, setBackgroundMode] = useState("transparent");
  const [backgroundColor, setBackgroundColor] = useState("#ffffff");
  const [customBackgroundUrl, setCustomBackgroundUrl] = useState("");
  const [customBackgroundName, setCustomBackgroundName] = useState("");
  const [canvasReady, setCanvasReady] = useState(false);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [historyLength, setHistoryLength] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const displayAfterUrl = refinedUrl || afterUrl;
  const canUndo = historyIndex > 0;
  const canRedo = historyIndex >= 0 && historyIndex < historyLength - 1;
  const resultBackdropStyle = useMemo(() => {
    if (backgroundMode === "color") {
      return { "--result-background": backgroundColor };
    }

    if (backgroundMode === "image" && customBackgroundUrl) {
      return { "--result-background-image": `url("${customBackgroundUrl}")` };
    }

    return undefined;
  }, [backgroundColor, backgroundMode, customBackgroundUrl]);

  const fileMeta = useMemo(() => {
    if (!file) return "";

    const sizeMb = file.size / (1024 * 1024);
    return `${file.name} - ${sizeMb.toFixed(2)} MB`;
  }, [file]);

  useEffect(() => {
    return () => {
      if (beforeObjectRef.current) URL.revokeObjectURL(beforeObjectRef.current);
      if (afterObjectRef.current) URL.revokeObjectURL(afterObjectRef.current);
      if (refinedObjectRef.current) URL.revokeObjectURL(refinedObjectRef.current);
      if (customBackgroundObjectRef.current) {
        URL.revokeObjectURL(customBackgroundObjectRef.current);
      }
    };
  }, []);

  const syncHistoryState = useCallback(() => {
    setHistoryIndex(historyIndexRef.current);
    setHistoryLength(historyRef.current.length);
  }, []);

  const commitHistory = useCallback(() => {
    const canvas = editCanvasRef.current;
    const context = canvas?.getContext("2d", { willReadFrequently: true });
    if (!canvas || !context || !canvas.width || !canvas.height) return;

    const snapshot = context.getImageData(0, 0, canvas.width, canvas.height);
    const nextHistory = historyRef.current.slice(0, historyIndexRef.current + 1);
    nextHistory.push(snapshot);

    if (nextHistory.length > HISTORY_LIMIT) {
      nextHistory.shift();
    }

    historyRef.current = nextHistory;
    historyIndexRef.current = nextHistory.length - 1;
    syncHistoryState();
  }, [syncHistoryState]);

  useEffect(() => {
    if (!beforeUrl || !afterUrl || activeView !== "refine") return;
    if (canvasSourceRef.current === afterUrl && canvasReady) return;

    let cancelled = false;

    async function initializeCanvas() {
      setCanvasReady(false);
      setError("");

      try {
        const [originalImage, resultImage] = await Promise.all([
          loadImage(beforeUrl),
          loadImage(afterUrl),
        ]);

        if (cancelled) return;

        const canvas = editCanvasRef.current;
        const context = canvas?.getContext("2d", { willReadFrequently: true });
        if (!canvas || !context) return;

        canvas.width = resultImage.naturalWidth;
        canvas.height = resultImage.naturalHeight;
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.drawImage(resultImage, 0, 0, canvas.width, canvas.height);

        originalImageRef.current = originalImage;
        canvasSourceRef.current = afterUrl;
        historyRef.current = [];
        historyIndexRef.current = -1;
        commitHistory();
        setCanvasReady(true);
      } catch {
        if (!cancelled) {
          setError("Could not open the result for manual refine.");
        }
      }
    }

    initializeCanvas();

    return () => {
      cancelled = true;
    };
  }, [activeView, afterUrl, beforeUrl, canvasReady, commitHistory]);

  const exportRefinedCanvas = () => {
    const canvas = editCanvasRef.current;
    if (!canvas) return;

    canvas.toBlob((blob) => {
      if (!blob) return;

      if (refinedObjectRef.current) {
        URL.revokeObjectURL(refinedObjectRef.current);
      }

      const nextUrl = URL.createObjectURL(blob);
      refinedObjectRef.current = nextUrl;
      setRefinedUrl(nextUrl);
    }, "image/png");
  };

  const getCanvasPoint = (event) => {
    const canvas = editCanvasRef.current;
    if (!canvas) return null;

    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const traceBrushPath = (context, fromPoint, toPoint, lineWidth) => {
    context.beginPath();
    context.lineCap = "round";
    context.lineJoin = "round";
    context.lineWidth = lineWidth;
    context.moveTo(fromPoint.x, fromPoint.y);
    if (fromPoint.x === toPoint.x && fromPoint.y === toPoint.y) {
      context.lineTo(toPoint.x + 0.01, toPoint.y + 0.01);
    } else {
      context.lineTo(toPoint.x, toPoint.y);
    }
  };

  const paintStroke = (fromPoint, toPoint) => {
    const canvas = editCanvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context || !fromPoint || !toPoint) return;

    const scaledBrush = brushSize * (canvas.width / canvas.getBoundingClientRect().width);

    context.save();
    traceBrushPath(context, fromPoint, toPoint, scaledBrush);

    if (brushMode === "erase") {
      context.globalCompositeOperation = "destination-out";
      context.strokeStyle = "rgba(0, 0, 0, 1)";
      context.stroke();
    } else if (originalImageRef.current) {
      const maskCanvas = document.createElement("canvas");
      maskCanvas.width = canvas.width;
      maskCanvas.height = canvas.height;

      const maskContext = maskCanvas.getContext("2d");
      if (!maskContext) {
        context.restore();
        return;
      }

      maskContext.drawImage(originalImageRef.current, 0, 0, canvas.width, canvas.height);
      maskContext.globalCompositeOperation = "destination-in";
      traceBrushPath(maskContext, fromPoint, toPoint, scaledBrush);
      maskContext.strokeStyle = "rgba(0, 0, 0, 1)";
      maskContext.stroke();

      context.globalCompositeOperation = "source-over";
      context.drawImage(maskCanvas, 0, 0);
    }

    context.restore();
  };

  const paintAt = (event) => {
    const point = getCanvasPoint(event);
    if (!point) return;

    const fromPoint = lastPointRef.current || point;
    paintStroke(fromPoint, point);
    lastPointRef.current = point;
  };

  const startBrushStroke = (event) => {
    if (!canvasReady) return;

    drawingRef.current = true;
    lastPointRef.current = getCanvasPoint(event);
    event.currentTarget.setPointerCapture(event.pointerId);
    paintAt(event);
  };

  const continueBrushStroke = (event) => {
    if (!drawingRef.current) return;
    paintAt(event);
  };

  const endBrushStroke = (event) => {
    if (!drawingRef.current) return;

    drawingRef.current = false;
    lastPointRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    commitHistory();
    exportRefinedCanvas();
  };

  const undoRefine = () => {
    const canvas = editCanvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context || historyIndexRef.current <= 0) return;

    historyIndexRef.current -= 1;
    context.putImageData(historyRef.current[historyIndexRef.current], 0, 0);
    syncHistoryState();
    exportRefinedCanvas();
  };

  const redoRefine = () => {
    const canvas = editCanvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context || historyIndexRef.current >= historyRef.current.length - 1) return;

    historyIndexRef.current += 1;
    context.putImageData(historyRef.current[historyIndexRef.current], 0, 0);
    syncHistoryState();
    exportRefinedCanvas();
  };

  const loadSelectedFile = (selectedFile) => {
    if (!selectedFile) return;

    if (!selectedFile.type.startsWith("image/")) {
      setError("Choose a valid image file.");
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError(`Choose an image under ${MAX_FILE_SIZE_MB} MB.`);
      return;
    }

    if (beforeObjectRef.current) URL.revokeObjectURL(beforeObjectRef.current);
    if (afterObjectRef.current) URL.revokeObjectURL(afterObjectRef.current);
    if (refinedObjectRef.current) URL.revokeObjectURL(refinedObjectRef.current);

    const nextBeforeUrl = URL.createObjectURL(selectedFile);
    beforeObjectRef.current = nextBeforeUrl;
    afterObjectRef.current = "";
    refinedObjectRef.current = "";
    canvasSourceRef.current = "";
    historyRef.current = [];
    historyIndexRef.current = -1;

    setFile(selectedFile);
    setBeforeUrl(nextBeforeUrl);
    setAfterUrl("");
    setRefinedUrl("");
    setSlider(50);
    setActiveView("compare");
    setCanvasReady(false);
    setHistoryIndex(-1);
    setHistoryLength(0);
    setError("");
    setJobStatus("");
  };

  const handleFile = (event) => {
    loadSelectedFile(event.target.files?.[0]);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    loadSelectedFile(event.dataTransfer.files?.[0]);
  };

  const handleCustomBackground = (event) => {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) return;

    if (!selectedFile.type.startsWith("image/")) {
      setError("Choose a valid background image.");
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError(`Choose a background image under ${MAX_FILE_SIZE_MB} MB.`);
      return;
    }

    if (customBackgroundObjectRef.current) {
      URL.revokeObjectURL(customBackgroundObjectRef.current);
    }

    const nextBackgroundUrl = URL.createObjectURL(selectedFile);
    customBackgroundObjectRef.current = nextBackgroundUrl;
    setCustomBackgroundUrl(nextBackgroundUrl);
    setCustomBackgroundName(selectedFile.name);
    setBackgroundMode("image");
    setError("");
  };

  const clearCustomBackground = () => {
    if (customBackgroundObjectRef.current) {
      URL.revokeObjectURL(customBackgroundObjectRef.current);
    }

    customBackgroundObjectRef.current = "";
    setCustomBackgroundUrl("");
    setCustomBackgroundName("");

    if (backgroundInputRef.current) {
      backgroundInputRef.current.value = "";
    }

    if (backgroundMode === "image") {
      setBackgroundMode("transparent");
    }
  };

  const removeBackground = async () => {
    if (!file || loading) return;

    setLoading(true);
    setError("");
    setJobStatus("Uploading image");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const { response, baseUrl } = await apiFetch("/remove-bg/jobs", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const fallback = "Background removal failed. Try another image or restart the local backend.";
        let message = fallback;

        try {
          const payload = await response.json();
          message = payload.detail || fallback;
        } catch {
          message = fallback;
        }

        throw new Error(message);
      }

      let job = await response.json();

      while (job.status === "queued" || job.status === "processing") {
        setJobStatus(job.status === "queued" ? "Waiting for processing slot" : "Removing background");
        await wait(900);

        const jobResponse = await fetch(`${baseUrl}/remove-bg/jobs/${job.job_id}`);
        if (!jobResponse.ok) {
          throw new Error("Could not check the processing job.");
        }

        job = await jobResponse.json();
      }

      if (job.status === "failed") {
        throw new Error(job.error || "Background removal failed. Try another image.");
      }

      if (!job.result_url) {
        throw new Error("Background removal finished without a result.");
      }

      setJobStatus(job.cached ? "Loaded from cache" : "Preparing result");

      const resultResponse = await fetch(`${baseUrl}${job.result_url}`);
      if (!resultResponse.ok) {
        throw new Error("Could not download the processed image.");
      }

      const blob = await resultResponse.blob();
      if (afterObjectRef.current) URL.revokeObjectURL(afterObjectRef.current);
      if (refinedObjectRef.current) URL.revokeObjectURL(refinedObjectRef.current);

      const nextAfterUrl = URL.createObjectURL(blob);
      afterObjectRef.current = nextAfterUrl;
      refinedObjectRef.current = "";
      canvasSourceRef.current = "";
      historyRef.current = [];
      historyIndexRef.current = -1;

      setAfterUrl(nextAfterUrl);
      setRefinedUrl("");
      setSlider(50);
      setActiveView("compare");
      setCanvasReady(false);
      setHistoryIndex(-1);
      setHistoryLength(0);
    } catch (err) {
      setError(err.message || "Could not connect to the background remover.");
    } finally {
      setLoading(false);
      setJobStatus("");
    }
  };

  const downloadResult = () => {
    if (!displayAfterUrl) return;

    if (backgroundMode === "color" || (backgroundMode === "image" && customBackgroundUrl)) {
      Promise.all([
        loadImage(displayAfterUrl),
        backgroundMode === "image" ? loadImage(customBackgroundUrl) : Promise.resolve(null),
      ])
        .then(([image, backgroundImage]) => {
          const canvas = document.createElement("canvas");
          canvas.width = image.naturalWidth;
          canvas.height = image.naturalHeight;

          const context = canvas.getContext("2d");
          if (!context) return;

          if (backgroundImage) {
            drawImageCover(context, backgroundImage, canvas.width, canvas.height);
          } else {
            context.fillStyle = backgroundColor;
            context.fillRect(0, 0, canvas.width, canvas.height);
          }

          context.drawImage(image, 0, 0, canvas.width, canvas.height);

          canvas.toBlob((blob) => {
            if (!blob) return;

            const objectUrl = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = objectUrl;
            link.download = refinedUrl
              ? "razex-background-refined-composite.png"
              : "razex-background-composite.png";
            link.click();
            URL.revokeObjectURL(objectUrl);
          }, "image/png");
        })
        .catch(() => {
          setError("Could not prepare the background download.");
        });
      return;
    }

    const link = document.createElement("a");
    link.href = displayAfterUrl;
    link.download = refinedUrl ? "razex-background-refined.png" : "razex-background-removed.png";
    link.click();
  };

  const resetTool = () => {
    if (beforeObjectRef.current) URL.revokeObjectURL(beforeObjectRef.current);
    if (afterObjectRef.current) URL.revokeObjectURL(afterObjectRef.current);
    if (refinedObjectRef.current) URL.revokeObjectURL(refinedObjectRef.current);
    if (customBackgroundObjectRef.current) URL.revokeObjectURL(customBackgroundObjectRef.current);

    beforeObjectRef.current = "";
    afterObjectRef.current = "";
    refinedObjectRef.current = "";
    customBackgroundObjectRef.current = "";
    canvasSourceRef.current = "";
    historyRef.current = [];
    historyIndexRef.current = -1;

    setFile(null);
    setBeforeUrl("");
    setAfterUrl("");
    setRefinedUrl("");
    setSlider(50);
    setLoading(false);
    setJobStatus("");
    setError("");
    setActiveView("compare");
    setBackgroundMode("transparent");
    setCustomBackgroundUrl("");
    setCustomBackgroundName("");
    setCanvasReady(false);
    setHistoryIndex(-1);
    setHistoryLength(0);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    if (backgroundInputRef.current) {
      backgroundInputRef.current.value = "";
    }
  };

  return (
    <main className="app-shell">
      <section className="workspace" aria-label="Background remover">
        <div className="tool-panel">
          <div>
            <p className="eyebrow">Razex Tools</p>
            <h1>Background Remover</h1>
            <p className="subtitle">
              Upload an image, remove the background, compare the result, refine the mask, and
              download a clean PNG.
            </p>
          </div>

          <label
            className={isDragging ? "upload-zone dragging" : "upload-zone"}
            htmlFor="image-upload"
            onDragEnter={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragOver={(event) => event.preventDefault()}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
          >
            <input
              ref={fileInputRef}
              id="image-upload"
              type="file"
              accept="image/*"
              onChange={handleFile}
            />
            <span className="upload-icon" aria-hidden="true">+</span>
            <span className="upload-title">{file ? "Change Image" : "Upload Image"}</span>
            <span className="upload-copy">{file ? fileMeta : `PNG, JPG, or WEBP up to ${MAX_FILE_SIZE_MB} MB`}</span>
          </label>

          {error && <div className="message error">{error}</div>}
          {loading && (
            <div className="message info">
              {jobStatus || "AI is isolating the subject and preparing a transparent PNG."}
            </div>
          )}

          <div className="actions">
            <button className="primary-button" onClick={removeBackground} disabled={!file || loading}>
              {loading ? "Processing..." : afterUrl ? "Process Again" : "Remove Background"}
            </button>
            <button className="ghost-button" onClick={resetTool} disabled={!file && !afterUrl}>
              Reset
            </button>
          </div>

          {afterUrl && (
            <>
              <div className="view-tabs" aria-label="Result tools">
                <button
                  className={activeView === "compare" ? "tab-button active" : "tab-button"}
                  onClick={() => setActiveView("compare")}
                >
                  Compare
                </button>
                <button
                  className={activeView === "refine" ? "tab-button active" : "tab-button"}
                  onClick={() => setActiveView("refine")}
                >
                  Refine
                </button>
              </div>

              {activeView === "refine" && (
                <div className="refine-controls">
                  <div className="segmented-control" aria-label="Brush mode">
                    <button
                      className={brushMode === "erase" ? "active" : ""}
                      onClick={() => setBrushMode("erase")}
                    >
                      Erase
                    </button>
                    <button
                      className={brushMode === "restore" ? "active" : ""}
                      onClick={() => setBrushMode("restore")}
                    >
                      Restore
                    </button>
                  </div>

                  <label className="control-row">
                    <span>Brush</span>
                    <input
                      type="range"
                      min="8"
                      max="96"
                      value={brushSize}
                      onChange={(event) => setBrushSize(Number(event.target.value))}
                    />
                    <output>{brushSize}px</output>
                  </label>

                  <label className="control-row">
                    <span>Zoom</span>
                    <input
                      type="range"
                      min="1"
                      max="2.5"
                      step="0.1"
                      value={zoom}
                      onChange={(event) => setZoom(Number(event.target.value))}
                    />
                    <output>{Math.round(zoom * 100)}%</output>
                  </label>

                  <div className="refine-history">
                    <button className="ghost-button" onClick={undoRefine} disabled={!canUndo}>
                      Undo
                    </button>
                    <button className="ghost-button" onClick={redoRefine} disabled={!canRedo}>
                      Redo
                    </button>
                  </div>
                </div>
              )}

              <div className="background-controls">
                <div className="segmented-control background-mode-control" aria-label="Background preview">
                  <button
                    className={backgroundMode === "transparent" ? "active" : ""}
                    onClick={() => setBackgroundMode("transparent")}
                  >
                    Transparent
                  </button>
                  <button
                    className={backgroundMode === "color" ? "active" : ""}
                    onClick={() => setBackgroundMode("color")}
                  >
                    Color
                  </button>
                  <button
                    className={backgroundMode === "image" ? "active" : ""}
                    onClick={() => {
                      if (customBackgroundUrl) {
                        setBackgroundMode("image");
                      } else {
                        backgroundInputRef.current?.click();
                      }
                    }}
                  >
                    Image
                  </button>
                </div>

                <div className="swatch-row" aria-label="Background colors">
                  {BACKGROUND_SWATCHES.map((color) => (
                    <button
                      key={color}
                      className={backgroundColor === color ? "swatch active" : "swatch"}
                      style={{ backgroundColor: color }}
                      onClick={() => {
                        setBackgroundColor(color);
                        setBackgroundMode("color");
                      }}
                      title={color}
                      aria-label={`Use ${color} background`}
                    />
                  ))}
                  <label className="color-picker">
                    <span>Custom</span>
                    <input
                      type="color"
                      value={backgroundColor}
                      onChange={(event) => {
                        setBackgroundColor(event.target.value);
                        setBackgroundMode("color");
                      }}
                    />
                  </label>
                </div>

                <div className="custom-background-row">
                  <input
                    ref={backgroundInputRef}
                    id="background-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleCustomBackground}
                  />
                  <label className="background-upload-button" htmlFor="background-upload">
                    Choose Image
                  </label>
                  <span className="background-file-name">
                    {customBackgroundName || "No custom background selected"}
                  </span>
                  {customBackgroundUrl && (
                    <button className="background-clear-button" onClick={clearCustomBackground}>
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <button className="download-button" onClick={downloadResult}>
                {backgroundMode === "transparent" ? "Download PNG" : "Download Composite PNG"}
              </button>
            </>
          )}
        </div>

        <div className="preview-panel">
          {!beforeUrl && (
            <div className="empty-preview">
              <div className="empty-frame" />
              <p>Select an image to start.</p>
            </div>
          )}

          {beforeUrl && !afterUrl && (
            <div className="single-preview">
              <img src={beforeUrl} alt="Original upload preview" />
              {loading && (
                <div className="loading-overlay">
                  <span className="spinner" />
                  <span>Removing background</span>
                </div>
              )}
            </div>
          )}

          {beforeUrl && displayAfterUrl && (
            <div className={activeView === "compare" ? "compare-wrap" : "compare-wrap view-hidden"}>
              <div className="compare-header">
                <span>Before</span>
                <span>{refinedUrl ? "Refined" : "After"}</span>
              </div>
              <div className="compare-stage" style={resultBackdropStyle}>
                <img className="compare-image" src={beforeUrl} alt="Original image" />
                <div
                  className={
                    backgroundMode === "color"
                      ? "after-layer color-backdrop"
                      : backgroundMode === "image" && customBackgroundUrl
                        ? "after-layer image-backdrop"
                        : "after-layer"
                  }
                  style={{ clipPath: `inset(0 ${100 - slider}% 0 0)` }}
                >
                  <img
                    className="compare-image"
                    src={displayAfterUrl}
                    alt="Background removed result"
                  />
                </div>
                <div className="slider-line" style={{ left: `${slider}%` }}>
                  <span />
                </div>
                <input
                  aria-label="Compare before and after"
                  className="compare-range"
                  type="range"
                  min="0"
                  max="100"
                  value={slider}
                  onChange={(event) => setSlider(Number(event.target.value))}
                />
              </div>
              <div className="compare-footer">
                <span>Drag the handle to inspect edges.</span>
                <span>{slider}% after</span>
              </div>
            </div>
          )}

          {beforeUrl && afterUrl && (
            <div
              className={
                activeView === "refine" ? "refine-workspace" : "refine-workspace view-hidden"
              }
            >
              <div className="refine-status">
                <span>{brushMode === "erase" ? "Erase background" : "Restore original pixels"}</span>
                <span>{canvasReady ? "Ready" : "Loading canvas"}</span>
              </div>
              <div
                className={
                  backgroundMode === "color"
                    ? "canvas-scroll color-backdrop"
                    : backgroundMode === "image" && customBackgroundUrl
                      ? "canvas-scroll image-backdrop"
                      : "canvas-scroll"
                }
                style={resultBackdropStyle}
              >
                <canvas
                  ref={editCanvasRef}
                  className="edit-canvas"
                  style={{ width: `${zoom * 100}%` }}
                  onPointerDown={startBrushStroke}
                  onPointerMove={continueBrushStroke}
                  onPointerUp={endBrushStroke}
                  onPointerCancel={endBrushStroke}
                  onPointerLeave={endBrushStroke}
                />
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

export default App;
