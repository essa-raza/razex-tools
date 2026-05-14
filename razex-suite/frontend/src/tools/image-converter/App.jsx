import { useCallback, useMemo, useState } from "react";
import { apiUrl } from "../../lib/api.js";
import useFileDrop from "../useFileDrop.js";

const API_BASE_URL = apiUrl("/image-converter");

const FORMATS = [
  { value: "auto", label: "Auto detect" },
  { value: "jpg", label: "JPG" },
  { value: "png", label: "PNG" },
  { value: "webp", label: "WEBP" },
  { value: "bmp", label: "BMP" },
  { value: "tiff", label: "TIFF" },
  { value: "gif", label: "GIF" },
  { value: "ico", label: "ICO" },
  { value: "avif", label: "AVIF" },
  { value: "heic", label: "HEIC" },
];

const OUTPUT_FORMATS = FORMATS.filter((format) => format.value !== "auto");

function formatBytes(bytes) {
  if (!bytes) return "0 KB";

  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(2)} MB`;

  return `${(bytes / 1024).toFixed(2)} KB`;
}

function App() {
  const [files, setFiles] = useState([]);
  const [sourceFormat, setSourceFormat] = useState("auto");
  const [outputFormat, setOutputFormat] = useState("png");
  const [quality, setQuality] = useState(92);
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
    setFiles((current) => [...current, ...selected].slice(0, 80));
  }, [resetResult]);

  const { isDragging, dropZoneProps } = useFileDrop((files) => {
    addSelectedFiles(files);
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
      formData.append("source_format", sourceFormat);
      formData.append("output_format", outputFormat);
      formData.append("quality", String(quality));

      const response = await fetch(`${API_BASE_URL}/convert`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const detail = await response.json().catch(() => null);
        throw new Error(detail?.detail || "Image conversion failed.");
      }

      const blob = await response.blob();
      const contentDisposition = response.headers.get("Content-Disposition") || "";
      const match = contentDisposition.match(/filename=([^;]+)/i);
      const filename = match?.[1]?.replaceAll('"', "") || `razex-converted.${outputFormat}`;
      const url = URL.createObjectURL(blob);

      setDownload({ url, filename });
      setStats({
        files: response.headers.get("X-File-Count"),
        format: response.headers.get("X-Output-Format"),
        size: Number(response.headers.get("X-Output-Size")),
        kind: response.headers.get("X-Output-Kind"),
      });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  const downloadFile = () => {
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
            <h1>Image Converter</h1>
          </div>
        </header>

        <div className="layout">
          <section className="panel">
            <div className="controls">
              <label>
                <span>From</span>
                <select
                  value={sourceFormat}
                  onChange={(event) => {
                    setSourceFormat(event.target.value);
                    resetResult();
                  }}
                >
                  {FORMATS.map((format) => (
                    <option key={format.value} value={format.value}>
                      {format.label}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span>To</span>
                <select
                  value={outputFormat}
                  onChange={(event) => {
                    setOutputFormat(event.target.value);
                    resetResult();
                  }}
                >
                  {OUTPUT_FORMATS.map((format) => (
                    <option key={format.value} value={format.value}>
                      {format.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="quality-field">
                <span>Quality</span>
                <input
                  type="range"
                  min="1"
                  max="100"
                  value={quality}
                  onChange={(event) => {
                    setQuality(Number(event.target.value));
                    resetResult();
                  }}
                />
                <strong>{quality}</strong>
              </label>
            </div>

            <label className={`upload-box${isDragging ? " dragging" : ""}`} {...dropZoneProps}>
              <input type="file" accept="image/*,.heic,.heif,.avif" multiple onChange={addFiles} />
              <span>Add images</span>
              <small>Batch conversion returns a ZIP automatically</small>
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
              {loading ? "Converting..." : "Convert Images"}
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
                <span>From</span>
                <strong>{sourceFormat === "auto" ? "Auto" : sourceFormat.toUpperCase()}</strong>
              </div>
              <div>
                <span>To</span>
                <strong>{outputFormat.toUpperCase()}</strong>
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
                  <span>Download</span>
                  <strong>{stats.kind === "zip" ? "ZIP" : stats.format?.toUpperCase()}</strong>
                </div>
              </div>
            )}

            {download && (
              <button className="download" onClick={downloadFile}>
                Download result
              </button>
            )}
          </aside>
        </div>
      </section>
    </main>
  );
}

export default App;
