import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

import Navbar from "./components/Navbar.jsx";
import HomePage from "./components/HomePage.jsx";

import BackgroundRemover from "./tools/background-remover/App.jsx";
import ImageConverter from "./tools/image-converter/App.jsx";
import JpgToPdf from "./tools/jpg-to-pdf/App.jsx";
import PdfCompressor from "./tools/pdf-compressor/App.jsx";
import PdfMergeSplit from "./tools/pdf-merge-split/App.jsx";
import PdfToJpg from "./tools/pdf-to-jpg/App.jsx";
import PdfToWord from "./tools/pdf-to-word/App.jsx";
import { apiUrl } from "./lib/api.js";
import "./tools/tool-ui.css";

const TOOLS = [
  { id: "background-remover", label: "Background Remover", accentColor: "#8b5cf6", component: BackgroundRemover },
  { id: "pdf-compressor", label: "PDF Compressor", accentColor: "#06b6d4", component: PdfCompressor },
  { id: "pdf-merge-split", label: "PDF Merge & Split", accentColor: "#14b8a6", component: PdfMergeSplit },
  { id: "jpg-to-pdf", label: "JPG to PDF", accentColor: "#6366f1", component: JpgToPdf },
  { id: "image-converter", label: "Image Converter", accentColor: "#a855f7", component: ImageConverter },
  { id: "pdf-to-jpg", label: "PDF to JPG", accentColor: "#0ea5e9", component: PdfToJpg },
  { id: "pdf-to-word", label: "PDF to Word", accentColor: "#10b981", component: PdfToWord },
];

function getToolFromPath() {
  const slug = window.location.pathname.replace(/^\/+/, "").split("/")[0];
  return TOOLS.some((t) => t.id === slug) ? slug : "";
}

const pageVariants = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 340, damping: 32 } },
  exit: { opacity: 0, y: -8, transition: { duration: 0.18 } },
};

export default function App() {
  const [activeTool, setActiveTool] = useState(getToolFromPath);
  const [backendStatus, setBackendStatus] = useState("checking");

  const selectedTool = useMemo(
    () => TOOLS.find((t) => t.id === activeTool),
    [activeTool]
  );

  const ActiveToolComponent = selectedTool?.component ?? null;

  useEffect(() => {
    const onPopState = () => setActiveTool(getToolFromPath());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function checkBackend() {
      try {
        const res = await fetch(apiUrl("/"));
        if (!cancelled) setBackendStatus(res.ok ? "online" : "offline");
      } catch {
        if (!cancelled) setBackendStatus("offline");
      }
    }

    checkBackend();
    const interval = window.setInterval(checkBackend, 15000);
    return () => { cancelled = true; window.clearInterval(interval); };
  }, []);

  const openTool = (toolId) => {
    window.history.pushState({}, "", `/${toolId}`);
    setActiveTool(toolId);
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const goHome = () => {
    window.history.pushState({}, "", "/");
    setActiveTool("");
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  return (
    <>
      <Navbar
        onToolOpen={openTool}
        onGoHome={goHome}
      />

      <div className="app-content">
        <AnimatePresence mode="wait">
          {selectedTool ? (
            <motion.div
              key={selectedTool.id}
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              {/* Breadcrumb bar */}
              <div className="suite-breadcrumb">
                <button className="breadcrumb-back" onClick={goHome} aria-label="Back to all tools">
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                    <path d="M10 3L5 8l5 5"/>
                  </svg>
                  All Tools
                </button>
                <span className="breadcrumb-sep">/</span>
                <span className="breadcrumb-current">{selectedTool.label}</span>
                <span className="breadcrumb-spacer" />
                <span className={`status-pill ${backendStatus}`}>
                  <span className="pill-dot" />
                  Backend {backendStatus}
                </span>
              </div>

              <div
                className="suite-tool-page"
                style={{ "--tool-accent": selectedTool.accentColor }}
              >
                {ActiveToolComponent && <ActiveToolComponent />}
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="home"
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              <HomePage onToolOpen={openTool} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
