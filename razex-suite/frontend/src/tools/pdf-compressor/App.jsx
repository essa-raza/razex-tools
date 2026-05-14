import { useCallback, useState } from "react";
import { apiUrl } from "../../lib/api.js";
import useFileDrop from "../useFileDrop.js";

const API_BASE_URL = apiUrl("/pdf-compressor");

function formatBytes(bytes) {
  if (!bytes) return "0 KB";

  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(2)} MB`;

  return `${(bytes / 1024).toFixed(2)} KB`;
}

function App() {
  const [file, setFile] = useState(null);
  const [level, setLevel] = useState("balanced");
  const [loading, setLoading] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState("");
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  const handleSelectedFile = useCallback((selected) => {
    setError("");
    setDownloadUrl("");
    setStats(null);

    if (!selected) return;

    if (selected.type !== "application/pdf") {
      setError("Please select a valid PDF file.");
      return;
    }

    setFile(selected);
  }, []);

  const { isDragging, dropZoneProps } = useFileDrop((files) => {
    handleSelectedFile(files[0]);
  });

  const handleFile = (event) => {
    handleSelectedFile(event.target.files?.[0]);
  };

  const compressPdf = async () => {
    if (!file) {
      setError("Select a PDF first.");
      return;
    }

    setLoading(true);
    setError("");
    setDownloadUrl("");
    setStats(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("level", level);

      const response = await fetch(`${API_BASE_URL}/compress-pdf`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Compression failed.");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);

      const originalSize = Number(response.headers.get("X-Original-Size"));
      const compressedSize = Number(response.headers.get("X-Compressed-Size"));
      const percent = response.headers.get("X-Compression-Percent");
      const imagesFound = response.headers.get("X-Images-Found");
      const imagesCompressed = response.headers.get("X-Images-Compressed");

      setDownloadUrl(url);
      setStats({
        originalSize,
        compressedSize,
        percent,
        imagesFound,
        imagesCompressed,
      });
    } catch {
      setError(
        "Could not compress this PDF. Try another file or a lighter compression level."
      );
    } finally {
      setLoading(false);
    }
  };

  const downloadPdf = () => {
    if (!downloadUrl) return;

    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = "razex-compressed.pdf";
    link.click();
  };

  return (
    <main className="app">
      <section className="card">
        <p className="eyebrow">Razex Tools</p>

        <h1>PDF Compressor</h1>

        <p className="subtitle">
          Compress image heavy PDFs while keeping text and layout clear.
        </p>

        <label className={`upload-box${isDragging ? " dragging" : ""}`} {...dropZoneProps}>
          <input type="file" accept="application/pdf" onChange={handleFile} />
          <span>{file ? file.name : "Click to upload PDF"}</span>
          <small>{file ? formatBytes(file.size) : "PDF up to 50 MB"}</small>
        </label>

        <div className="levels">
          {["light", "balanced", "strong", "extreme"].map((item) => (
            <button
              key={item}
              className={level === item ? "active" : ""}
              onClick={() => setLevel(item)}
            >
              {item}
            </button>
          ))}
        </div>

        {level === "extreme" && (
          <div className="warning">
            Extreme mode may reduce image quality. Use only when file size
            matters most.
          </div>
        )}

        <button
          className="primary"
          onClick={compressPdf}
          disabled={!file || loading}
        >
          {loading ? "Compressing..." : "Compress PDF"}
        </button>

        {error && <div className="error">{error}</div>}

        {stats && (
          <>
            <div className="stats">
              <div>
                <span>Original</span>
                <strong>{formatBytes(stats.originalSize)}</strong>
              </div>

              <div>
                <span>Compressed</span>
                <strong>{formatBytes(stats.compressedSize)}</strong>
              </div>

              <div>
                <span>Saved</span>
                <strong>{stats.percent}%</strong>
              </div>
            </div>

            <div className="info-box">
              <span>
                Images found: <strong>{stats.imagesFound || 0}</strong>
              </span>
              <span>
                Images compressed: <strong>{stats.imagesCompressed || 0}</strong>
              </span>
            </div>

            {Number(stats.percent) === 0 && (
              <div className="warning">
                This PDF may already be optimized or mostly text based, so only
                small compression was possible.
              </div>
            )}
          </>
        )}

        {downloadUrl && (
          <button className="download" onClick={downloadPdf}>
            Download Compressed PDF
          </button>
        )}
      </section>
    </main>
  );
}

export default App;
