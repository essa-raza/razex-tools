import { useCallback, useMemo, useState } from "react";
import { apiUrl } from "../../lib/api.js";
import useFileDrop from "../useFileDrop.js";

const API_BASE_URL = apiUrl("/jpg-to-pdf");

function formatBytes(bytes) {
  if (!bytes) return "0 KB";

  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(2)} MB`;

  return `${(bytes / 1024).toFixed(2)} KB`;
}

function App() {
  const [files, setFiles] = useState([]);
  const [mode, setMode] = useState("standard");
  const [loading, setLoading] = useState(false);
  const [download, setDownload] = useState(null);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  const totalSize = useMemo(
    () => files.reduce((total, file) => total + file.size, 0),
    [files]
  );

  const resetResult = useCallback(() => {
    if (download?.url) URL.revokeObjectURL(download.url);
    setDownload(null);
    setStats(null);
    setError("");
  }, [download]);

  const addSelectedFiles = useCallback((selected) => {
    resetResult();

    const images = selected.filter((file) =>
      ["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(file.type)
    );

    if (images.length !== selected.length) {
      setError("Only JPG, PNG, or WEBP images can be added.");
    }

    setFiles((current) => [...current, ...images].slice(0, 60));
  }, [resetResult]);

  const { isDragging, dropZoneProps } = useFileDrop((droppedFiles) => {
    addSelectedFiles(droppedFiles);
  });

  const addFiles = (event) => {
    const selected = Array.from(event.target.files || []);
    addSelectedFiles(selected);
    event.target.value = "";
  };

  const moveFile = (index, direction) => {
    setFiles((current) => {
      const next = [...current];
      const target = index + direction;

      if (target < 0 || target >= next.length) return current;

      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    resetResult();
  };

  const removeFile = (index) => {
    setFiles((current) => current.filter((_, itemIndex) => itemIndex !== index));
    resetResult();
  };

  const convert = async () => {
    if (files.length === 0) {
      setError("Add at least one image.");
      return;
    }

    setLoading(true);
    resetResult();

    try {
      const formData = new FormData();
      files.forEach((file) => formData.append("files", file));
      formData.append("mode", mode);

      const response = await fetch(`${API_BASE_URL}/convert`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const detail = await response.json().catch(() => null);
        throw new Error(detail?.detail || "Image conversion failed.");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);

      setDownload({ url, filename: "razex-images.pdf" });
      setStats({
        images: response.headers.get("X-Image-Count"),
        size: Number(response.headers.get("X-Output-Size")),
        ocrRequested: response.headers.get("X-OCR-Requested") === "true",
        ocrApplied: response.headers.get("X-OCR-Applied") === "true",
        ocrEngine: response.headers.get("X-OCR-Engine") === "true",
        ocrBlocks: response.headers.get("X-OCR-Text-Blocks") || "0",
      });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  const downloadPdf = () => {
    if (!download) return;

    const link = document.createElement("a");
    link.href = download.url;
    link.download = download.filename;
    link.click();
  };

  return (
    <main className="app">
      <section className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">Razex Tools</p>
            <h1>JPG to PDF</h1>
          </div>
          <div className="mode-toggle" aria-label="Conversion mode">
            <button
              className={mode === "standard" ? "active" : ""}
              onClick={() => {
                setMode("standard");
                resetResult();
              }}
            >
              No OCR
            </button>
            <button
              className={mode === "ocr" ? "active" : ""}
              onClick={() => {
                setMode("ocr");
                resetResult();
              }}
            >
              With OCR
            </button>
          </div>
        </header>

        <div className="layout">
          <section className="panel">
            <label className={`upload-box${isDragging ? " dragging" : ""}`} {...dropZoneProps}>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={addFiles}
              />
              <span>Add images</span>
              <small>JPG, PNG, or WEBP files become PDF pages in order</small>
            </label>

            <div className="file-list">
              {files.length === 0 && <div className="empty-state">No images added yet.</div>}

              {files.map((file, index) => (
                <div className="file-row" key={`${file.name}-${file.lastModified}-${index}`}>
                  <div className="file-index">{index + 1}</div>
                  <div className="file-meta">
                    <strong>{file.name}</strong>
                    <span>{formatBytes(file.size)}</span>
                  </div>
                  <div className="row-actions">
                    <button onClick={() => moveFile(index, -1)} disabled={index === 0}>
                      Up
                    </button>
                    <button
                      onClick={() => moveFile(index, 1)}
                      disabled={index === files.length - 1}
                    >
                      Down
                    </button>
                    <button onClick={() => removeFile(index)}>Remove</button>
                  </div>
                </div>
              ))}
            </div>

            <button className="primary" onClick={convert} disabled={loading || files.length === 0}>
              {loading ? "Creating PDF..." : "Create PDF"}
            </button>
          </section>

          <aside className="summary">
            <h2>Output</h2>

            <div className="metric-grid">
              <div>
                <span>Images</span>
                <strong>{files.length}</strong>
              </div>
              <div>
                <span>Total size</span>
                <strong>{formatBytes(totalSize)}</strong>
              </div>
              <div>
                <span>Mode</span>
                <strong>{mode === "ocr" ? "OCR" : "Image"}</strong>
              </div>
              <div>
                <span>Format</span>
                <strong>PDF</strong>
              </div>
            </div>

            {error && <div className="error">{error}</div>}

            {stats && (
              <div className="result">
                <div>
                  <span>Output</span>
                  <strong>{formatBytes(stats.size)}</strong>
                </div>
                <div>
                  <span>OCR text</span>
                  <strong>{stats.ocrRequested ? stats.ocrBlocks : "Off"}</strong>
                </div>
              </div>
            )}

            {stats?.ocrRequested && !stats.ocrEngine && (
              <div className="note">
                OCR was selected, but Tesseract is not available on this machine. The PDF was still created normally.
              </div>
            )}

            {stats?.ocrRequested && stats.ocrEngine && !stats.ocrApplied && (
              <div className="note">
                OCR was selected, but no text was detected. The PDF was still created normally.
              </div>
            )}

            {download && (
              <button className="download" onClick={downloadPdf}>
                Download PDF
              </button>
            )}
          </aside>
        </div>
      </section>
    </main>
  );
}

export default App;
