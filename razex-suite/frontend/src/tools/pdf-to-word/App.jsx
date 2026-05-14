import { useCallback, useState } from "react";
import { apiUrl } from "../../lib/api.js";
import useFileDrop from "../useFileDrop.js";

const API_BASE_URL = apiUrl("/pdf-to-word");

const MODES = [
  { value: "auto", label: "Auto" },
  { value: "editable", label: "Editable" },
  { value: "ocr", label: "OCR" },
  { value: "visual", label: "Visual" },
];

function formatBytes(bytes) {
  if (!bytes) return "0 KB";

  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(2)} MB`;

  return `${(bytes / 1024).toFixed(2)} KB`;
}

function App() {
  const [file, setFile] = useState(null);
  const [mode, setMode] = useState("auto");
  const [ranges, setRanges] = useState("");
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
      formData.append("mode", mode);
      formData.append("ranges", ranges);

      const response = await fetch(`${API_BASE_URL}/convert`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const detail = await response.json().catch(() => null);
        throw new Error(detail?.detail || "PDF to Word conversion failed.");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);

      setDownload({ url, filename: "razex-converted.docx" });
      setStats({
        pages: response.headers.get("X-Converted-Pages"),
        size: Number(response.headers.get("X-Output-Size")),
        mode: response.headers.get("X-Mode"),
        ocr: response.headers.get("X-OCR-Applied") === "true",
        fallback: response.headers.get("X-Fallback-Used") === "true",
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
      <section className="hero">
        <div className="hero-content">
          <p className="eyebrow">Razex Tools</p>
          <h1>PDF to Word</h1>
          <p className="subtitle">
            Convert digital and scanned PDFs into DOCX with layout-first extraction, OCR support,
            and visual fallback for difficult files.
          </p>
        </div>
      </section>

      <section className="workspace">
        <div className="layout">
          <section className="panel">
            <label className={`upload-box${isDragging ? " dragging" : ""}`} {...dropZoneProps}>
              <input type="file" accept="application/pdf" onChange={chooseFile} />
              <span>{file ? file.name : "Choose PDF"}</span>
              <small>{file ? formatBytes(file.size) : "DOCX output, up to 100 MB"}</small>
            </label>

            <div className="controls">
              <label>
                <span>Conversion mode</span>
                <select
                  value={mode}
                  onChange={(event) => {
                    setMode(event.target.value);
                    resetResult();
                  }}
                >
                  {MODES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>

              <label>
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
            </div>

            <button className="primary" onClick={convert} disabled={loading || !file}>
              {loading ? "Converting..." : "Convert to DOCX"}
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
                <span>Mode</span>
                <strong>{mode.toUpperCase()}</strong>
              </div>
              <div>
                <span>Format</span>
                <strong>DOCX</strong>
              </div>
            </div>

            {error && <div className="error">{error}</div>}

            {stats && (
              <div className="result">
                <div>
                  <span>Pages</span>
                  <strong>{stats.pages}</strong>
                </div>
                <div>
                  <span>Size</span>
                  <strong>{formatBytes(stats.size)}</strong>
                </div>
              </div>
            )}

            {stats?.ocr && <div className="note">OCR was applied before DOCX conversion.</div>}
            {stats?.fallback && (
              <div className="note">
                Visual fallback was used to preserve the page appearance where editable conversion struggled.
              </div>
            )}

            {download && (
              <button className="download" onClick={downloadFile}>
                Download DOCX
              </button>
            )}
          </aside>
        </div>
      </section>
    </main>
  );
}

export default App;
