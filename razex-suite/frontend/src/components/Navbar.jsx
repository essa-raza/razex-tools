import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import "./Navbar.css";

const PDF_TOOLS = [
  {
    id: "pdf-compressor",
    label: "PDF Compressor",
    desc: "Reduce PDF size with smart compression",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
        <polyline points="14 2 14 8 20 8"/>
        <line x1="12" y1="12" x2="12" y2="18"/>
        <polyline points="9 15 12 18 15 15"/>
      </svg>
    ),
  },
  {
    id: "pdf-merge-split",
    label: "PDF Merge & Split",
    desc: "Combine multiple PDFs or divide into parts",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="3" width="8" height="12" rx="2"/>
        <rect x="14" y="3" width="8" height="12" rx="2"/>
        <path d="M6 15v2a4 4 0 0 0 4 4h4a4 4 0 0 0 4-4v-2"/>
        <line x1="12" y1="19" x2="12" y2="22"/>
      </svg>
    ),
  },
  {
    id: "pdf-to-jpg",
    label: "PDF to JPG",
    desc: "Convert PDF pages to high-quality images",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
        <polyline points="14 2 14 8 20 8"/>
        <rect x="7" y="13" width="7" height="6" rx="1"/>
        <path d="M7 18l2-2 1.5 1.5L13 15l1 2"/>
      </svg>
    ),
  },
  {
    id: "pdf-to-word",
    label: "PDF to Word",
    desc: "Export PDFs to editable DOCX documents",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
        <polyline points="14 2 14 8 20 8"/>
        <line x1="8" y1="13" x2="16" y2="13"/>
        <line x1="8" y1="17" x2="16" y2="17"/>
        <line x1="8" y1="10" x2="11" y2="10"/>
      </svg>
    ),
  },
];

const IMAGE_TOOLS = [
  {
    id: "background-remover",
    label: "Background Remover",
    desc: "AI-powered automatic background removal",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="8" r="4"/>
        <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>
        <line x1="3" y1="3" x2="21" y2="21"/>
      </svg>
    ),
  },
  {
    id: "image-converter",
    label: "Image Converter",
    desc: "Convert between all popular image formats",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="1 4 1 10 7 10"/>
        <polyline points="23 20 23 14 17 14"/>
        <path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10"/>
        <path d="M3.51 15a9 9 0 0 0 14.85 3.36L23 14"/>
      </svg>
    ),
  },
  {
    id: "jpg-to-pdf",
    label: "JPG to PDF",
    desc: "Compile images into a single PDF",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="10" height="10" rx="1"/>
        <circle cx="6.5" cy="6.5" r="1"/>
        <path d="M3 13l4-4 3 3"/>
        <path d="M15 7l5 5M15 12l5-5"/>
      </svg>
    ),
  },
];

const chevronVariants = {
  closed: { rotate: 0 },
  open: { rotate: 180 },
};

const megaMenuVariants = {
  hidden: { opacity: 0, y: -6, scaleY: 0.96 },
  visible: {
    opacity: 1, y: 0, scaleY: 1,
    transition: { type: "spring", stiffness: 350, damping: 28, mass: 0.7 },
  },
  exit: { opacity: 0, y: -6, scaleY: 0.96, transition: { duration: 0.15 } },
};

const itemVariants = {
  hidden: { opacity: 0, x: -8 },
  visible: (i) => ({
    opacity: 1, x: 0,
    transition: { delay: i * 0.04, type: "spring", stiffness: 400, damping: 30 },
  }),
};

export default function Navbar({ onToolOpen, onGoHome }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const timerRef = useRef(null);

  const open = () => { clearTimeout(timerRef.current); setMenuOpen(true); };
  const close = () => { timerRef.current = setTimeout(() => setMenuOpen(false), 120); };

  return (
    <motion.nav
      className="navbar"
      initial={{ y: -64, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 280, damping: 26 }}
    >
      <div className="navbar-inner">
        {/* Logo */}
        <button className="navbar-logo" onClick={onGoHome} aria-label="Go to home">
          <span className="logo-mark">Rx</span>
          <span className="logo-text">Razex</span>
          <span className="logo-sup">Tools</span>
        </button>

        {/* Navigation */}
        <nav className="navbar-nav" aria-label="Main navigation">
          {/* Tools mega-menu trigger */}
          <div
            className="nav-menu-wrapper"
            onMouseEnter={open}
            onMouseLeave={close}
          >
            <button
              className={`nav-link ${menuOpen ? "nav-link--active" : ""}`}
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-haspopup="true"
            >
              Tools
              <motion.svg
                className="nav-chevron"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                variants={chevronVariants}
                animate={menuOpen ? "open" : "closed"}
                transition={{ duration: 0.2 }}
              >
                <polyline points="3 6 8 11 13 6" />
              </motion.svg>
            </button>

            {/* Mega Menu */}
            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  className="mega-menu"
                  role="menu"
                  variants={megaMenuVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  style={{ transformOrigin: "top center" }}
                  onMouseEnter={open}
                  onMouseLeave={close}
                >
                  <div className="mega-menu-grid">
                    {/* PDF Tools Column */}
                    <div className="mega-col">
                      <p className="mega-col-label">
                        <span className="mega-col-icon pdf-col-icon">
                          <svg viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd"/>
                          </svg>
                        </span>
                        PDF Tools
                      </p>
                      {PDF_TOOLS.map((tool, i) => (
                        <motion.button
                          key={tool.id}
                          className="mega-item"
                          role="menuitem"
                          custom={i}
                          variants={itemVariants}
                          initial="hidden"
                          animate="visible"
                          onClick={() => { onToolOpen(tool.id); setMenuOpen(false); }}
                          whileHover={{ x: 4 }}
                          transition={{ type: "spring", stiffness: 400, damping: 30 }}
                        >
                          <span className="mega-item-icon">{tool.icon}</span>
                          <span className="mega-item-body">
                            <span className="mega-item-label">{tool.label}</span>
                            <span className="mega-item-desc">{tool.desc}</span>
                          </span>
                          <svg className="mega-item-arrow" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                            <path d="M4 8h8M9 5l3 3-3 3"/>
                          </svg>
                        </motion.button>
                      ))}
                    </div>

                    {/* Divider */}
                    <div className="mega-divider" />

                    {/* Image Tools Column */}
                    <div className="mega-col">
                      <p className="mega-col-label">
                        <span className="mega-col-icon img-col-icon">
                          <svg viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd"/>
                          </svg>
                        </span>
                        Image Tools
                      </p>
                      {IMAGE_TOOLS.map((tool, i) => (
                        <motion.button
                          key={tool.id}
                          className="mega-item"
                          role="menuitem"
                          custom={i}
                          variants={itemVariants}
                          initial="hidden"
                          animate="visible"
                          onClick={() => { onToolOpen(tool.id); setMenuOpen(false); }}
                          whileHover={{ x: 4 }}
                          transition={{ type: "spring", stiffness: 400, damping: 30 }}
                        >
                          <span className="mega-item-icon">{tool.icon}</span>
                          <span className="mega-item-body">
                            <span className="mega-item-label">{tool.label}</span>
                            <span className="mega-item-desc">{tool.desc}</span>
                          </span>
                          <svg className="mega-item-arrow" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                            <path d="M4 8h8M9 5l3 3-3 3"/>
                          </svg>
                        </motion.button>
                      ))}

                      {/* Bottom CTA */}
                      <div className="mega-footer">
                        <button className="mega-footer-btn" onClick={() => { onGoHome(); setMenuOpen(false); }}>
                          View all 7 tools →
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </nav>

      </div>
    </motion.nav>
  );
}
