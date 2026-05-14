# Graph Report - Razex-TOOLS  (2026-05-09)

## Corpus Check
- 79 files · ~30,215 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 289 nodes · 398 edges · 56 communities (54 shown, 2 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 2 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `5c57a9a7`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 4|Community 4]]
- [[_COMMUNITY_Community 5|Community 5]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 7|Community 7]]
- [[_COMMUNITY_Community 8|Community 8]]
- [[_COMMUNITY_Community 9|Community 9]]
- [[_COMMUNITY_Community 10|Community 10]]
- [[_COMMUNITY_Community 11|Community 11]]
- [[_COMMUNITY_Community 12|Community 12]]
- [[_COMMUNITY_Community 13|Community 13]]
- [[_COMMUNITY_Community 14|Community 14]]
- [[_COMMUNITY_Community 15|Community 15]]
- [[_COMMUNITY_Community 16|Community 16]]
- [[_COMMUNITY_Community 17|Community 17]]
- [[_COMMUNITY_Community 20|Community 20]]
- [[_COMMUNITY_Community 21|Community 21]]

## God Nodes (most connected - your core abstractions)
1. `apiUrl()` - 11 edges
2. `convert_images()` - 10 edges
3. `validate_pdf()` - 10 edges
4. `health_check()` - 9 edges
5. `App()` - 9 edges
6. `convert_pdf_to_word()` - 9 edges
7. `convert_pdf_to_word()` - 9 edges
8. `formatBytes()` - 8 edges
9. `useFileDrop()` - 7 edges
10. `convert_one()` - 6 edges

## Surprising Connections (you probably didn't know these)
- `convert_images()` --calls--> `find_tesseract()`  [EXTRACTED]
  jpg-to-pdf/backend/app/routes.py → pdf-to-word/backend/app/routes.py
- `apiFetchWithTimeout()` --calls--> `apiFetch()`  [EXTRACTED]
  razex-suite/frontend/src/App.jsx → pdf-merge-split/frontend/src/App.jsx
- `App()` --calls--> `formatBytes()`  [EXTRACTED]
  razex-suite/frontend/src/App.jsx → pdf-to-word/frontend/src/App.jsx
- `convert_images()` --calls--> `convert_one()`  [EXTRACTED]
  jpg-to-pdf/backend/app/routes.py → image-converter/backend/app/routes.py
- `compress_pdf()` --calls--> `validate_pdf()`  [EXTRACTED]
  D:/Razex Solutions LLC (Codex)/Tools/pdf-compressor/backend/app/routes.py → pdf-to-word/backend/app/routes.py

## Communities (56 total, 2 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.07
Nodes (30): API_BASE_URLS, BACKGROUND_SWATCHES, PRIMARY_API_BASE_URL, API_BASE_URL, App(), formatBytes(), FORMATS, OUTPUT_FORMATS (+22 more)

### Community 1 - "Community 1"
Cohesion: 0.11
Nodes (9): API_BASE_URLS, apiFetch(), apiFetchWithTimeout(), App(), BACKGROUND_SWATCHES, formatBytes(), FORMATS, MODES (+1 more)

### Community 2 - "Community 2"
Cohesion: 0.2
Nodes (19): compress_image(), compress_pdf(), convert_pdf_to_jpg(), convert_pdf_to_word(), convert_with_pdf2docx(), create_ocr_pdf(), create_selected_pdf(), create_visual_fallback_docx() (+11 more)

### Community 3 - "Community 3"
Cohesion: 0.23
Nodes (15): add_ocr_text_layer(), append_searchable_page(), append_standard_page(), clean_name(), convert_images(), convert_one(), detect_format(), ensure_source_format() (+7 more)

### Community 4 - "Community 4"
Cohesion: 0.25
Nodes (11): create_remove_background_job(), get_job_or_404(), get_remove_background_job(), get_remove_background_job_result(), normalize_for_processing(), process_job(), public_job(), remove_background() (+3 more)

### Community 5 - "Community 5"
Cohesion: 0.28
Nodes (11): create_remove_background_job(), get_job_or_404(), get_remove_background_job(), get_remove_background_job_result(), normalize_for_processing(), process_job(), public_job(), remove_background() (+3 more)

### Community 6 - "Community 6"
Cohesion: 0.26
Nodes (10): _build_delivery_modes(), _env_flag(), send_lead_notification(), _send_with_mode(), smtp_is_configured(), BaseModel, leads_health(), LeadSubmission (+2 more)

### Community 7 - "Community 7"
Cohesion: 0.17
Nodes (11): Backend, code:text (razex-suite/frontend), code:text (VITE_API_BASE_URL=https://api.razexsolutions.com/tools), code:text (CORS_ALLOW_ORIGINS=https://tools.razexsolutions.com), code:ini ([Unit]), code:nginx (location /tools/ {), Example backend `.env`, Example Nginx location (+3 more)

### Community 8 - "Community 8"
Cohesion: 0.35
Nodes (10): convert_pdf_to_word(), convert_with_pdf2docx(), create_ocr_pdf(), create_selected_pdf(), create_visual_fallback_docx(), find_tesseract(), health_check(), parse_page_ranges() (+2 more)

### Community 9 - "Community 9"
Cohesion: 0.36
Nodes (8): clean_name(), convert_images(), convert_one(), detect_format(), ensure_source_format(), flatten_transparency(), normalize_for_output(), save_image()

### Community 10 - "Community 10"
Cohesion: 0.39
Nodes (7): append_searchable_page(), append_standard_page(), convert_images(), find_tesseract(), normalize_image(), OcrResult, validate_image()

### Community 11 - "Community 11"
Cohesion: 0.47
Nodes (7): merge_pdfs(), open_pdf(), parse_page_ranges(), save_pdf(), split_pdf(), validate_pdf(), zip_pages()

### Community 12 - "Community 12"
Cohesion: 0.22
Nodes (7): cardVariant, CATEGORIES, fadeUp, FEATURES, stagger, STATS, TOOLS

### Community 13 - "Community 13"
Cohesion: 0.29
Nodes (5): chevronVariants, IMAGE_TOOLS, itemVariants, megaMenuVariants, PDF_TOOLS

### Community 14 - "Community 14"
Cohesion: 0.67
Nodes (4): compress_image(), compress_pdf(), health_check(), validate_pdf()

### Community 15 - "Community 15"
Cohesion: 0.53
Nodes (4): convert_pdf_to_jpg(), parse_page_ranges(), render_page_to_jpg(), validate_pdf()

### Community 16 - "Community 16"
Cohesion: 0.4
Nodes (4): Background Remover, Current Tool, Project Structure, Razex TOOLS

### Community 17 - "Community 17"
Cohesion: 0.4
Nodes (3): Expanding the ESLint configuration, React Compiler, React + Vite

## Knowledge Gaps
- **42 isolated node(s):** `BACKGROUND_SWATCHES`, `FORMATS`, `OUTPUT_FORMATS`, `MODES`, `TOOLS` (+37 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `health_check()` connect `Community 2` to `Community 3`, `Community 5`?**
  _High betweenness centrality (0.021) - this node is a cross-community bridge._
- **Why does `App()` connect `Community 1` to `Community 0`?**
  _High betweenness centrality (0.020) - this node is a cross-community bridge._
- **Why does `formatBytes()` connect `Community 1` to `Community 0`?**
  _High betweenness centrality (0.013) - this node is a cross-community bridge._
- **What connects `BACKGROUND_SWATCHES`, `FORMATS`, `OUTPUT_FORMATS` to the rest of the system?**
  _42 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.07 - nodes in this community are weakly interconnected._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.11 - nodes in this community are weakly interconnected._