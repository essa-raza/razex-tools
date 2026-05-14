import { useCallback, useState } from "react";
import { apiUrl } from "../../lib/api.js";
import useFileDrop from "../useFileDrop.js";

const API_BASE_URL = apiUrl("/pdf-to-jpg");

function formatBytes(bytes) {
  if (!bytes) return "0 KB";

  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(2)} MB`;

  return `${(bytes / 1024).toFixed(2)} KB`;
}

function App() {
  const [file, setFile] = useState(null);
  const [ranges, setRanges] = useState("");
  const [dpi, setDpi] = useState(180);
  const [quality, setQuality] = useState(92);
  const [loading, setLoading] = useState(false);
  const [download, setDownload] = useState(null);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  const resetResult = useCallback(() => {
    if (download?.url) URL.revokeObjectURL(download.url);
    setDownload(null);
    setStats(null);
    setError("");
  }, [download]);

  const chooseSelectedFile = useCallback((selected) => {
    resetResult();

    if (!selected) return;

    if (selected.type !== "application/pdf") {
      setFile(null);
      setError("Please select a valid PDF file.");
      return;
    }

    setFile(selected);
  }, [resetResult]);

  const { isDragging, dropZoneProps } = useFileDrop((files) => {
    chooseSelectedFile(files[0]);
  });

  const chooseFile = (event) => {
    chooseSelectedFile(event.target.files?.[0]);
    event.target.value = "";
  };

  const convert = async () => {
    if (!file) {
      setError("Select a PDF first.");
      return;
    }

    setLoading(true);
    resetResult();

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("ranges", ranges);
      formData.append("dpi", String(dpi));
      formData.append("quality", String(quality));

      const response = await fetch(`${API_BASE_URL}/convert`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const detail = await response.json().catch(() => null);
        throw new Error(detail?.detail || "PDF conversion failed.");
      }

      const blob = await response.blob();
      const contentDisposition = response.headers.get("Content-Disposition") || "";
      const match = contentDisposition.match(/filename=([^;]+)/i);
      const filename = match?.[1]?.replaceAll('"', "") || "razex-pdf-pages-jpg.zip";
      const url = URL.createObjectURL(blob);

      setDownload({ url, filename });
      setStats({
        pages: response.headers.get("X-Rendered-Pages"),
        size: Number(response.headers.get("X-Output-Size")),
        kind: response.headers.get("X-Output-Kind"),
        dpi: response.headers.get("X-DPI"),
        quality: response.headers.get("X-Quality"),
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
            <h1>PDF to JPG</h1>
          </div>
        </header>

        <div className="layout">
          <section className="panel">
            <label className={`upload-box${isDragging ? " dragging" : ""}`} {...dropZoneProps}>
              <input type="file" accept="application/pdf" onChange={chooseFile} />
              <span>{file ? file.name : "Choose PDF"}</span>
              <small>{file ? formatBytes(file.size) : "Every selected page becomes a JPG"}</small>
            </label>

            <div className="controls">
              <label className="range-field">
                <span>Pages</span>
                <input
                  value={ranges}
                  onChange={(event) => {
                    setRanges(event.target.value);
                    resetResult();
                  }}
                  placeholder="All pages, or 1-3,5,8"
                />
              </label>

              <label className="slider-field">
                <span>DPI</span>
                <input
                  type="range"
                  min="72"
                  max="400"
                  value={dpi}
                  onChange={(event) => {
                    setDpi(Number(event.target.value));
                    resetResult();
                  }}
                />
                <strong>{dpi}</strong>
              </label>

              <label className="slider-field">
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

            <button className="primary" onClick={convert} disabled={loading || !file}>
              {loading ? "Converting..." : "Convert to JPG"}
            </button>
          </section>

          <aside className="summary">
            <h2>Output</h2>

            <div className="metric-grid">
              <div>
                <span>PDF</span>
                <strong>{file ? "1 file" : "None"}</strong>
              </div>
              <div>
                <span>Pages</span>
                <strong>{ranges.trim() ? ranges : "All"}</strong>
              </div>
              <div>
                <span>DPI</span>
                <strong>{dpi}</strong>
              </div>
              <div>
                <span>Quality</span>
                <strong>{quality}</strong>
              </div>
            </div>

            {error && <div className="error">{error}</div>}

            {stats && (
              <div className="result">
                <div>
                  <span>Rendered</span>
                  <strong>{stats.pages}</strong>
                </div>
                <div>
                  <span>Download</span>
                  <strong>{stats.kind === "zip" ? "ZIP" : "JPG"}</strong>
                </div>
                <div>
                  <span>Size</span>
                  <strong>{formatBytes(stats.size)}</strong>
                </div>
                <div>
                  <span>Settings</span>
                  <strong>{stats.dpi} DPI</strong>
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
