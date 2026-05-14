import { useCallback, useMemo, useState } from "react";
import { apiUrl } from "../../lib/api.js";
import useFileDrop from "../useFileDrop.js";

const PRIMARY_API_BASE_URL = apiUrl("/pdf-merge-split");
const API_BASE_URLS = [PRIMARY_API_BASE_URL];

function formatBytes(bytes) {
  if (!bytes) return "0 KB";

  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(2)} MB`;

  return `${(bytes / 1024).toFixed(2)} KB`;
}

async function apiFetch(path, options = {}) {
  let lastError;

  for (const [index, baseUrl] of API_BASE_URLS.entries()) {
    try {
      const response = await fetch(`${baseUrl}${path}`, options);

      if (response.ok) {
        return response;
      }

      const contentType = response.headers.get("content-type") || "";
      const isLastApi = index === API_BASE_URLS.length - 1;

      if (response.status < 500 && (contentType.includes("application/json") || isLastApi)) {
        return response;
      }

      lastError = new Error(`API returned ${response.status}`);
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError || new Error("Could not connect to the PDF merge split backend.");
}

function App() {
  const [mode, setMode] = useState("merge");
  const [mergeFiles, setMergeFiles] = useState([]);
  const [splitFile, setSplitFile] = useState(null);
  const [splitMode, setSplitMode] = useState("pages");
  const [ranges, setRanges] = useState("1-3");
  const [loading, setLoading] = useState(false);
  const [download, setDownload] = useState(null);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  const mergeTotal = useMemo(
    () => mergeFiles.reduce((total, file) => total + file.size, 0),
    [mergeFiles]
  );

  const resetResult = useCallback(() => {
    if (download?.url) URL.revokeObjectURL(download.url);
    setDownload(null);
    setStats(null);
    setError("");
  }, [download]);

  const addSelectedMergeFiles = useCallback((selected) => {
    resetResult();

    const pdfs = selected.filter((file) => file.type === "application/pdf");

    if (pdfs.length !== selected.length) {
      setError("Only PDF files can be added.");
    }

    setMergeFiles((current) => [...current, ...pdfs].slice(0, 20));
  }, [resetResult]);

  const addMergeFiles = (event) => {
    const selected = Array.from(event.target.files || []);
    addSelectedMergeFiles(selected);
    event.target.value = "";
  };

  const chooseSelectedSplitFile = useCallback((selected) => {
    resetResult();

    if (!selected) return;

    if (selected.type !== "application/pdf") {
      setSplitFile(null);
      setError("Please select a valid PDF file.");
      return;
    }

    setSplitFile(selected);
  }, [resetResult]);

  const { isDragging: isMergeDragging, dropZoneProps: mergeDropZoneProps } = useFileDrop((files) => {
    addSelectedMergeFiles(files);
  });

  const { isDragging: isSplitDragging, dropZoneProps: splitDropZoneProps } = useFileDrop((files) => {
    chooseSelectedSplitFile(files[0]);
  });

  const chooseSplitFile = (event) => {
    chooseSelectedSplitFile(event.target.files?.[0]);
    event.target.value = "";
  };

  const moveMergeFile = (index, direction) => {
    setMergeFiles((current) => {
      const next = [...current];
      const target = index + direction;

      if (target < 0 || target >= next.length) return current;

      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    resetResult();
  };

  const removeMergeFile = (index) => {
    setMergeFiles((current) => current.filter((_, itemIndex) => itemIndex !== index));
    resetResult();
  };

  const runRequest = async (endpoint, formData, filename) => {
    setLoading(true);
    resetResult();

    try {
      const response = await apiFetch(`/${endpoint}`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const detail = await response.json().catch(() => null);
        throw new Error(detail?.detail || "The PDF operation failed.");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const outputName = filename || "razex-output.pdf";

      setDownload({ url, filename: outputName });
      setStats({
        files: response.headers.get("X-File-Count"),
        pages: response.headers.get("X-Page-Count"),
        size: Number(response.headers.get("X-Output-Size")),
        mode: response.headers.get("X-Mode"),
      });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  const mergePdfs = () => {
    if (mergeFiles.length < 2) {
      setError("Add at least two PDFs to merge.");
      return;
    }

    const formData = new FormData();
    mergeFiles.forEach((file) => formData.append("files", file));
    runRequest("merge-pdfs", formData, "razex-merged.pdf");
  };

  const splitPdf = () => {
    if (!splitFile) {
      setError("Select a PDF first.");
      return;
    }

    if (splitMode === "ranges" && !ranges.trim()) {
      setError("Enter pages to extract, for example 1-3,5,8.");
      return;
    }

    const formData = new FormData();
    formData.append("file", splitFile);
    formData.append("mode", splitMode);
    formData.append("ranges", ranges);

    runRequest(
      "split-pdf",
      formData,
      splitMode === "pages" ? "razex-split-pages.zip" : "razex-extracted-pages.pdf"
    );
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
            <h1>PDF Merge Split</h1>
          </div>

          <div className="tabs" aria-label="PDF operation">
            <button className={mode === "merge" ? "active" : ""} onClick={() => setMode("merge")}>
              Merge
            </button>
            <button className={mode === "split" ? "active" : ""} onClick={() => setMode("split")}>
              Split
            </button>
          </div>
        </header>

        <div className="layout">
          <section className="panel">
            {mode === "merge" ? (
              <>
                <label className={`upload-box${isMergeDragging ? " dragging" : ""}`} {...mergeDropZoneProps}>
                  <input type="file" accept="application/pdf" multiple onChange={addMergeFiles} />
                  <span>Add PDFs</span>
                  <small>Files merge in the order shown below</small>
                </label>

                <div className="file-list">
                  {mergeFiles.length === 0 && (
                    <div className="empty-state">No PDFs added yet.</div>
                  )}

                  {mergeFiles.map((file, index) => (
                    <div className="file-row" key={`${file.name}-${file.lastModified}-${index}`}>
                      <div className="file-index">{index + 1}</div>
                      <div className="file-meta">
                        <strong>{file.name}</strong>
                        <span>{formatBytes(file.size)}</span>
                      </div>
                      <div className="row-actions">
                        <button onClick={() => moveMergeFile(index, -1)} disabled={index === 0}>
                          Up
                        </button>
                        <button
                          onClick={() => moveMergeFile(index, 1)}
                          disabled={index === mergeFiles.length - 1}
                        >
                          Down
                        </button>
                        <button onClick={() => removeMergeFile(index)}>Remove</button>
                      </div>
                    </div>
                  ))}
                </div>

                <button className="primary" onClick={mergePdfs} disabled={loading || mergeFiles.length < 2}>
                  {loading ? "Merging..." : "Merge PDFs"}
                </button>
              </>
            ) : (
              <>
                <label className={`upload-box${isSplitDragging ? " dragging" : ""}`} {...splitDropZoneProps}>
                  <input type="file" accept="application/pdf" onChange={chooseSplitFile} />
                  <span>{splitFile ? splitFile.name : "Choose PDF"}</span>
                  <small>{splitFile ? formatBytes(splitFile.size) : "Split one PDF at a time"}</small>
                </label>

                <div className="segmented">
                  <button
                    className={splitMode === "pages" ? "active" : ""}
                    onClick={() => {
                      setSplitMode("pages");
                      resetResult();
                    }}
                  >
                    Every page
                  </button>
                  <button
                    className={splitMode === "ranges" ? "active" : ""}
                    onClick={() => {
                      setSplitMode("ranges");
                      resetResult();
                    }}
                  >
                    Page ranges
                  </button>
                </div>

                {splitMode === "ranges" && (
                  <label className="range-field">
                    <span>Pages to extract</span>
                    <input
                      value={ranges}
                      onChange={(event) => setRanges(event.target.value)}
                      placeholder="1-3,5,8"
                    />
                  </label>
                )}

                <button className="primary" onClick={splitPdf} disabled={loading || !splitFile}>
                  {loading ? "Splitting..." : "Split PDF"}
                </button>
              </>
            )}
          </section>

          <aside className="summary">
            <h2>{mode === "merge" ? "Merge queue" : "Split output"}</h2>

            {mode === "merge" ? (
              <div className="metric-grid">
                <div>
                  <span>Files</span>
                  <strong>{mergeFiles.length}</strong>
                </div>
                <div>
                  <span>Total size</span>
                  <strong>{formatBytes(mergeTotal)}</strong>
                </div>
              </div>
            ) : (
              <div className="metric-grid">
                <div>
                  <span>Selected</span>
                  <strong>{splitFile ? "1 PDF" : "None"}</strong>
                </div>
                <div>
                  <span>Mode</span>
                  <strong>{splitMode === "pages" ? "ZIP" : "PDF"}</strong>
                </div>
              </div>
            )}

            {error && <div className="error">{error}</div>}

            {stats && (
              <div className="result">
                <div>
                  <span>Pages</span>
                  <strong>{stats.pages || 0}</strong>
                </div>
                <div>
                  <span>Output</span>
                  <strong>{formatBytes(stats.size)}</strong>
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
