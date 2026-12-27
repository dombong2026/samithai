# Original design system and UI/UX specification

## Design target
Create an independent premium Samith AI workspace recognizable by restrained forest-green accents, warm neutral light mode, deep charcoal-green dark mode, simple spacious composition, compact familiar controls and readable typography. No copying an existing proprietary AI product, no rebranding Open WebUI. Current marketplace visuals are not a baseline. Use existing Samith AI name/logo identity where appropriate; review refreshed visual assets with owner. This design system is the authoritative target even in future chats.

## Tokens
| Token | Light | Dark |
| --- | --- | --- |
| Canvas | #F7F9F7 | #111815 |
| Sidebar | #EDF2EE | #19241E |
| Surface | #FFFFFF | #202D25 |
| Hover/active | #DCE9DF | #2A4032 |
| Text | #16251C | #EDF5EF |
| Muted text | #53665A | #A6B9AC |
| Border | #CDD9D0 | #394C40 |
| Primary button | #276341 | #85D7A0 on dark text |
| Focus | #287B4C | #A2E4B5 |

Use semantic success/error/warning, not color alone. Use 4/8/12/16/24/32 spacing, 10–16 radius, restrained shadows. Text 14–16 body, 16–20 section, 28–36 main, adjust Khmer line-height/weight and wrapping. Prefer locally bundled, licensed Inter and Noto Sans Khmer after audit; use system fallbacks initially. No mandatory CDN. Use original or licensed consistent line icons, meaningful accessible names. Subtle 120–200 ms transitions; respects reduced motion.

## Workspace
- Collapsible sidebar: brand, New chat, actual conversation list and search when implemented, AI Assistant, functional modules (Writer, Developer, Documents, Creative, Voice, Translator, Agents, Knowledge Base, Model Manager), settings; for web only, account and marketplace/admin links conditional on role. Desktop includes local model manager and local-only settings, never web navigation or authentication as a required action. Avoid empty decoration or unimplemented buttons.
- Top bar: sidebar toggle, precise AI mode (local on desktop, hosted on web), actual selected model and availability, theme/language and account; on smaller widths keep compact icon affordances and accessible labels, not a dropped-down header.
- Main empty state: calm greeting, four starter actions (write/create, build/code, analyze files only when implemented, translate Khmer), clear mode/privacy disclosure. Chat occupies a centered readable column; messages distinguish author, retain whitespace, copy/retry/stop when supported, accessible status and errors.
- Composer: multiline, explicit send, model readiness, attachment/voice/tools only when real; return handling and mobile keyboard safe area. No fabricated conversations, metrics, status or model names.
- Model manager: installed versus available, verification/licensing, size/free disk, recommendation rationale, progress and cancel, errors. Web models read-only by user; only operator can install server models.
- Desktop: native window conventions, shared tokens, local engine status, bundled original renderer, no remote page, account or website dependency and no arbitrary shell commands.
- Public entry, marketplace, account/creator/admin tools, authentication, installer, support, legal and settings get new coherent versions in parity phases. Preserve all actions/permissions/content; use route-by-route migration rather than deleting old surfaces.

## Layout and accessibility acceptance
- Desktop ≥ 1024: persistent sidebar, 720–800px chat measure. Tablet 768–1023: compact/collapsible navigation. Mobile 320–767: drawer or collapsible sidebar, fixed-safe composer and usable keyboard; no horizontal scrolling. Test 320, 390, 768, 1024 and 1440 widths, long copy and Khmer.
- Light/dark/system preferences persist without flash where feasible. Contrast target WCAG 2.2 AA, visible focus, 44px targets for major touch affordances, semantic landmarks/labels, keyboard order, Escape for dismissible panels, no motion dependency. Verify 200% zoom and RTL on legacy paths; do not call automated checks a complete accessibility audit.
- Test all states: initial, loading, empty models, disconnected, busy, invalid prompt, unauthorized, reply, network failure, expiry, mobile collapse and themes. No fake success.
- New UI may launch beside existing site behind a default-off flag. Once acceptance and owner signoff complete, route replacement is staged; no visual changes should inadvertently alter legacy pages.

The first alpha uses an independent Blade/CSS/JS UI to fit the verified Laravel architecture. The desktop preview uses a separate original local HTML/CSS/JS renderer bundled in a secured Electron native application. Share color tokens/UX conventions but never load or import the live web interface or require a web endpoint. The visual design and functional independence, not a specific framework, are the requirements.

## Khmer typography asset (verified package license)
The original workspaces bundle the unmodified Khmer variable-weight WOFF2 subset from @fontsource-variable/noto-sans-khmer 6.0.0 (Fontsource Google Noto Sans Khmer; Copyright 2022 The Noto Project Authors). SIL Open Font License 1.1 text is retained alongside each copy, SHA-256 480cc619886cb6b793156737c7df76fb83f91a94f99597d8d025d519c5517aa4. Web serves its own asset under public/assets/fonts; desktop bundles its copy under runtime/renderer/fonts and permits only that exact asset. No live CDN dependency, no cross-application runtime. Latin and other scripts use existing system fallback. For the web workspace, header and composer stay outside the independently scrollable transcript; when viewport height is very short use document scrolling to avoid clipping. Verify physical reply visibility, Khmer load and readability, light/dark, compact devices, keyboard and accessibility before production.
