import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { apiUrl } from "../lib/api.js";
import "./HomePage.css";

const TOOLS = [
  {
    id: "background-remover",
    label: "Background Remover",
    category: "image",
    tag: "AI",
    tagColor: "purple",
    description: "Remove backgrounds from any image with AI precision. Export transparent PNGs with edge refinement.",
    accentColor: "#8b5cf6",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="8" r="4" />
        <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
        <line x1="2" y1="2" x2="22" y2="22" />
      </svg>
    ),
  },
  {
    id: "pdf-compressor",
    label: "PDF Compressor",
    category: "pdf",
    description: "Compress image-heavy PDFs with light, balanced, strong, or extreme modes. Keep quality, save space.",
    accentColor: "#06b6d4",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="12" y1="11" x2="12" y2="17" />
        <polyline points="9 14 12 17 15 14" />
      </svg>
    ),
  },
  {
    id: "pdf-merge-split",
    label: "PDF Merge & Split",
    category: "pdf",
    description: "Combine multiple PDFs into one or split pages into ZIP archives and extracted ranges.",
    accentColor: "#14b8a6",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="3" width="8" height="11" rx="2" />
        <rect x="14" y="3" width="8" height="11" rx="2" />
        <path d="M6 14v3M18 14v3" />
        <path d="M4 20h16" />
        <path d="M12 17v4" />
      </svg>
    ),
  },
  {
    id: "jpg-to-pdf",
    label: "JPG to PDF",
    category: "image",
    description: "Create PDFs from one or multiple images. Supports optional OCR text layer embedding.",
    accentColor: "#6366f1",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="10" height="10" rx="1" />
        <circle cx="6.5" cy="6.5" r="1.2" />
        <path d="M3 13l4-4 3 3" />
        <path d="M15 6l5 5M15 11l5-5" />
      </svg>
    ),
  },
  {
    id: "image-converter",
    label: "Image Converter",
    category: "image",
    description: "Convert images between JPG, PNG, WEBP, BMP, TIFF, GIF, ICO, AVIF, and HEIC with batch support.",
    accentColor: "#a855f7",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="1 4 1 10 7 10" />
        <polyline points="23 20 23 14 17 14" />
        <path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10" />
        <path d="M3.51 15a9 9 0 0 0 14.85 3.36L23 14" />
      </svg>
    ),
  },
  {
    id: "pdf-to-jpg",
    label: "PDF to JPG",
    category: "pdf",
    description: "Render every PDF page to high-quality JPG with custom DPI, page ranges, and quality controls.",
    accentColor: "#0ea5e9",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <rect x="7" y="13" width="7" height="6" rx="1" />
        <path d="M7 18l2-2 1.5 1.5L13 15l1 2" />
      </svg>
    ),
  },
  {
    id: "pdf-to-word",
    label: "PDF to Word",
    category: "pdf",
    description: "Convert digital and scanned PDFs to editable DOCX with OCR support and visual fallback modes.",
    accentColor: "#10b981",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="8" y1="13" x2="16" y2="13" />
        <line x1="8" y1="17" x2="16" y2="17" />
        <line x1="8" y1="10" x2="11" y2="10" />
      </svg>
    ),
  },
];

const FEATURES = [
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>
    ),
    color: "#06b6d4",
    title: "Privacy First",
    desc: "All processing happens on your machine. Files never leave your device or get uploaded to any server.",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
      </svg>
    ),
    color: "#8b5cf6",
    title: "AI-Powered",
    desc: "Background removal uses rembg neural networks. OCR powered by Tesseract for scanned document extraction.",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    ),
    color: "#10b981",
    title: "No Account Required",
    desc: "Start immediately with zero required sign-ups. Optional email updates are available if you want follow-ups from the Razex team.",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
      </svg>
    ),
    color: "#f59e0b",
    title: "Lightning Fast",
    desc: "Local backend with Python FastAPI + PyMuPDF delivers near-instant PDF and image processing speeds.",
  },
];

const STATS = [
  { value: "7", label: "Tools" },
  { value: "100%", label: "Free" },
  { value: "Local", label: "Processing" },
  { value: "0", label: "Required" },
];

const CATEGORIES = [
  { id: "all", label: "All Tools" },
  { id: "pdf", label: "PDF Tools" },
  { id: "image", label: "Image Tools" },
];

const LEAD_STORAGE_KEY = "razex-suite-lead-prompt";

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.07, type: "spring", stiffness: 360, damping: 36 },
  }),
};

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};

const cardVariant = {
  hidden: { opacity: 0, y: 30, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring", stiffness: 340, damping: 30 },
  },
  exit: { opacity: 0, scale: 0.96, transition: { duration: 0.15 } },
};

export default function HomePage({ onToolOpen }) {
  const [activeCategory, setActiveCategory] = useState("all");
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [formState, setFormState] = useState({
    email: "",
    name: "",
    company: "",
    useCase: "",
  });
  const [submitState, setSubmitState] = useState({
    status: "idle",
    message: "",
  });

  const filtered = TOOLS.filter(
    (tool) => activeCategory === "all" || tool.category === activeCategory
  );

  useEffect(() => {
    const promptState = window.localStorage.getItem(LEAD_STORAGE_KEY);
    if (promptState) return undefined;

    const timer = window.setTimeout(() => {
      setLeadModalOpen(true);
    }, 3500);

    return () => window.clearTimeout(timer);
  }, []);

  const openLeadModal = () => {
    setSubmitState({ status: "idle", message: "" });
    setLeadModalOpen(true);
  };

  const closeLeadModal = (rememberDismissal = false) => {
    if (rememberDismissal) {
      window.localStorage.setItem(LEAD_STORAGE_KEY, "dismissed");
    }
    setLeadModalOpen(false);
  };

  const updateField = (event) => {
    const { name, value } = event.target;
    setFormState((current) => ({ ...current, [name]: value }));
  };

  const submitLead = async (event) => {
    event.preventDefault();
    setSubmitState({ status: "loading", message: "" });

    try {
      const response = await fetch(apiUrl("/leads/subscribe"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: formState.email,
          name: formState.name,
          company: formState.company,
          use_case: formState.useCase,
          source: "homepage-popup",
          page: window.location.pathname || "/",
        }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload.detail || payload.message || "Could not save email right now.");
      }

      window.localStorage.setItem(LEAD_STORAGE_KEY, "subscribed");
      setSubmitState({
        status: "success",
        message: payload.message || "Thanks. We saved your email for future follow-ups.",
      });
      setFormState({
        email: "",
        name: "",
        company: "",
        useCase: "",
      });
      window.setTimeout(() => setLeadModalOpen(false), 1200);
    } catch (error) {
      setSubmitState({
        status: "error",
        message: error.message || "Could not save email right now.",
      });
    }
  };

  return (
    <div className="home">
      <AnimatePresence>
        {leadModalOpen && (
          <motion.div
            className="lead-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => closeLeadModal(true)}
          >
            <motion.div
              className="lead-modal"
              initial={{ opacity: 0, y: 28, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 18, scale: 0.98 }}
              transition={{ type: "spring", stiffness: 280, damping: 26 }}
              onClick={(event) => event.stopPropagation()}
            >
              <button
                className="lead-modal-close"
                type="button"
                aria-label="Close email popup"
                onClick={() => closeLeadModal(true)}
              >
                ×
              </button>
              <span className="lead-modal-eyebrow">Stay in Touch</span>
              <h3 className="lead-modal-title">Leave your email so we can follow up with future updates</h3>
              <p className="lead-modal-copy">
                We only save the contact details you submit here. Your files are not attached, uploaded, or shared through this form.
              </p>

              <form className="lead-form" onSubmit={submitLead}>
                <label className="lead-field">
                  <span>Email</span>
                  <input
                    type="email"
                    name="email"
                    value={formState.email}
                    onChange={updateField}
                    placeholder="you@company.com"
                    autoComplete="email"
                    required
                  />
                </label>

                <div className="lead-grid">
                  <label className="lead-field">
                    <span>Name</span>
                    <input
                      type="text"
                      name="name"
                      value={formState.name}
                      onChange={updateField}
                      placeholder="Optional"
                      autoComplete="name"
                    />
                  </label>

                  <label className="lead-field">
                    <span>Company</span>
                    <input
                      type="text"
                      name="company"
                      value={formState.company}
                      onChange={updateField}
                      placeholder="Optional"
                      autoComplete="organization"
                    />
                  </label>
                </div>

                <label className="lead-field">
                  <span>What do you want from Razex?</span>
                  <textarea
                    name="useCase"
                    value={formState.useCase}
                    onChange={updateField}
                    rows="3"
                    placeholder="Tool updates, launch alerts, custom requests, bulk usage, etc."
                  />
                </label>

                {submitState.message && (
                  <p className={`lead-form-message lead-form-message--${submitState.status}`}>
                    {submitState.message}
                  </p>
                )}

                <div className="lead-form-actions">
                  <button
                    className="btn-secondary lead-dismiss-btn"
                    type="button"
                    onClick={() => closeLeadModal(true)}
                  >
                    Maybe later
                  </button>
                  <button
                    className="btn-primary lead-submit-btn"
                    type="submit"
                    disabled={submitState.status === "loading"}
                  >
                    {submitState.status === "loading" ? "Saving..." : "Save My Email"}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="home-bg" aria-hidden="true">
        <div className="blob blob-1" />
        <div className="blob blob-2" />
        <div className="blob blob-3" />
        <div className="grid-pattern" />
      </div>

      <section className="hero">
        <div className="hero-inner">
          <motion.div
            className="hero-content"
            variants={stagger}
            initial="hidden"
            animate="visible"
          >
            <motion.div variants={fadeUp} custom={0}>
              <span className="hero-badge">
                <span className="hero-badge-dot" />
                Razex Tools Suite - 7 Professional Tools
              </span>
            </motion.div>

            <motion.h1 className="hero-title" variants={fadeUp} custom={1}>
              Professional Tools
              <br />
              <span className="hero-title-accent">for PDF &amp; Images</span>
            </motion.h1>

            <motion.p className="hero-subtitle" variants={fadeUp} custom={2}>
              Powerful, free, and privacy-first document processing tools that run
              entirely on your local machine - no uploads, no required accounts, no limits.
            </motion.p>

            <motion.div className="hero-actions" variants={fadeUp} custom={3}>
              <motion.button
                className="btn-primary"
                onClick={() => document.getElementById("tools-section")?.scrollIntoView({ behavior: "smooth" })}
                whileHover={{ scale: 1.03, y: -1 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: "spring", stiffness: 400, damping: 20 }}
              >
                <svg viewBox="0 0 20 20" fill="currentColor" width="16" height="16">
                  <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
                Explore All Tools
              </motion.button>
              <motion.button
                className="btn-secondary"
                onClick={() => onToolOpen("background-remover")}
                whileHover={{ scale: 1.03, y: -1 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: "spring", stiffness: 400, damping: 20 }}
              >
                Try Background Remover
                <svg viewBox="0 0 20 20" fill="currentColor" width="14" height="14">
                  <path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </motion.button>
              <motion.button
                className="btn-secondary btn-secondary--accent"
                onClick={openLeadModal}
                whileHover={{ scale: 1.03, y: -1 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: "spring", stiffness: 400, damping: 20 }}
              >
                Get Updates
              </motion.button>
            </motion.div>
          </motion.div>

          <motion.div
            className="hero-visual"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3, type: "spring", stiffness: 200, damping: 28 }}
          >
            <div className="hero-cards-grid">
              {TOOLS.slice(0, 4).map((tool, index) => (
                <motion.button
                  key={tool.id}
                  className="hero-mini-card"
                  onClick={() => onToolOpen(tool.id)}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 + index * 0.1, type: "spring", stiffness: 300, damping: 28 }}
                  whileHover={{ y: -4, scale: 1.03 }}
                  style={{ "--card-accent": tool.accentColor }}
                >
                  <span className="hmc-icon" style={{ color: tool.accentColor, background: `${tool.accentColor}18` }}>
                    {tool.icon}
                  </span>
                  <span className="hmc-label">{tool.label}</span>
                </motion.button>
              ))}
            </div>
          </motion.div>
        </div>

        <motion.div
          className="stats-bar"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55, duration: 0.5 }}
        >
          {STATS.map((stat, index) => (
            <div key={index} className="stat-item">
              <span className="stat-value">{stat.value}</span>
              <span className="stat-label">{stat.label}</span>
            </div>
          ))}
        </motion.div>
      </section>

      <section className="tools-section" id="tools-section">
        <div className="section-inner">
          <motion.div
            className="section-header"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.5 }}
          >
            <span className="section-eyebrow">Tools</span>
            <h2 className="section-title">Everything You Need</h2>
            <p className="section-subtitle">
              Seven specialized tools for all your PDF and image processing tasks - each with a full-featured interface.
            </p>
          </motion.div>

          <motion.div
            className="category-filter"
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ delay: 0.1, duration: 0.4 }}
          >
            {CATEGORIES.map((category) => (
              <button
                key={category.id}
                className={`filter-btn ${activeCategory === category.id ? "filter-btn--active" : ""}`}
                onClick={() => setActiveCategory(category.id)}
              >
                {activeCategory === category.id && (
                  <motion.span
                    className="filter-active-bg"
                    layoutId="filterActiveBg"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
                <span className="filter-btn-text">{category.label}</span>
              </button>
            ))}
          </motion.div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeCategory}
              className="tools-grid"
              variants={stagger}
              initial="hidden"
              animate="visible"
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
            >
              {filtered.map((tool) => (
                <motion.button
                  key={tool.id}
                  className="tool-card"
                  variants={cardVariant}
                  onClick={() => onToolOpen(tool.id)}
                  whileHover={{ y: -6, scale: 1.015 }}
                  whileTap={{ scale: 0.985 }}
                  transition={{ type: "spring", stiffness: 380, damping: 28 }}
                  style={{ "--tool-accent": tool.accentColor }}
                >
                  <div className="tool-card-header">
                    <span
                      className="tool-card-icon"
                      style={{
                        color: tool.accentColor,
                        background: `${tool.accentColor}16`,
                        border: `1px solid ${tool.accentColor}28`,
                      }}
                    >
                      {tool.icon}
                    </span>
                    {tool.tag && (
                      <span className={`tool-card-tag tag--${tool.tagColor}`}>{tool.tag}</span>
                    )}
                  </div>
                  <h3 className="tool-card-title">{tool.label}</h3>
                  <p className="tool-card-desc">{tool.description}</p>
                  <span className="tool-card-cta">
                    Open Tool
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                      <path d="M3 8h10M9 5l4 3-4 3" />
                    </svg>
                  </span>
                </motion.button>
              ))}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      <section className="features-section">
        <div className="section-inner">
          <motion.div
            className="section-header"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.5 }}
          >
            <span className="section-eyebrow">Why Razex</span>
            <h2 className="section-title">Built Different</h2>
            <p className="section-subtitle">
              Unlike cloud-based tools, Razex runs on your machine - giving you full control, maximum speed, and complete privacy.
            </p>
          </motion.div>

          <motion.div
            className="features-grid"
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
          >
            {FEATURES.map((feature, index) => (
              <motion.div
                key={feature.title}
                className="feature-card"
                variants={fadeUp}
                custom={index}
                whileHover={{ y: -4 }}
                transition={{ type: "spring", stiffness: 320, damping: 26 }}
                style={{ "--feat-color": feature.color }}
              >
                <span
                  className="feature-icon"
                  style={{ color: feature.color, background: `${feature.color}14`, border: `1px solid ${feature.color}28` }}
                >
                  {feature.icon}
                </span>
                <h3 className="feature-title">{feature.title}</h3>
                <p className="feature-desc">{feature.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      <section className="cta-section">
        <div className="section-inner">
          <motion.div
            className="cta-card"
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ type: "spring", stiffness: 280, damping: 28 }}
          >
            <div className="cta-glow" aria-hidden="true" />
            <h2 className="cta-title">Ready to Get Started?</h2>
            <p className="cta-subtitle">Pick any tool and start processing in seconds - no setup required.</p>
            <motion.button
              className="btn-primary btn-primary--lg"
              onClick={() => document.getElementById("tools-section")?.scrollIntoView({ behavior: "smooth" })}
              whileHover={{ scale: 1.04, y: -2 }}
              whileTap={{ scale: 0.96 }}
              transition={{ type: "spring", stiffness: 400, damping: 18 }}
            >
              Browse All Tools
              <svg viewBox="0 0 20 20" fill="currentColor" width="16" height="16">
                <path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </motion.button>
          </motion.div>
        </div>
      </section>

      <footer className="footer">
        <div className="section-inner">
          <div className="footer-grid">
            <div className="footer-brand">
              <div className="footer-logo">
                <span className="logo-mark">Rx</span>
                <span className="logo-text">Razex</span>
              </div>
              <p className="footer-tagline">
                Professional PDF &amp; image processing tools that run locally on your machine.
              </p>
            </div>

            <div className="footer-links">
              <p className="footer-group-label">PDF Tools</p>
              {TOOLS.filter((tool) => tool.category === "pdf").map((tool) => (
                <button key={tool.id} className="footer-link" onClick={() => onToolOpen(tool.id)}>
                  {tool.label}
                </button>
              ))}
            </div>

            <div className="footer-links">
              <p className="footer-group-label">Image Tools</p>
              {TOOLS.filter((tool) => tool.category === "image").map((tool) => (
                <button key={tool.id} className="footer-link" onClick={() => onToolOpen(tool.id)}>
                  {tool.label}
                </button>
              ))}
            </div>
          </div>

          <div className="footer-bottom">
            <p className="footer-copy">© {new Date().getFullYear()} Razex Tools Suite. Built for productivity.</p>
            <div className="footer-tech">
              <span>React 19</span>
              <span className="footer-dot">·</span>
              <span>FastAPI</span>
              <span className="footer-dot">·</span>
              <span>Framer Motion</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
