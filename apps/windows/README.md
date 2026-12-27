# Samith AI for Windows

Standalone local desktop application. Bundles the shared original desktop UI at build time and uses its own local runtime, local storage and installed Ollama engine. It never loads samithai.com, requires a web account, or connects to the macOS application.

Development on Windows with Node 24:
```powershell
cd apps/desktop
npm ci
npm test
npm start
npm run smoke
npm run package:windows
```

The build target produces a portable Windows application directory containing Samith AI.exe under apps/windows/dist. Builds use v0.0.1. A platform-specific portable ZIP and SHA-256 checksum preserve the executable package. Run the platform CI on Windows; Authenticode signing, a full installer/updater and existing-app upgrade compatibility remain release gates. Keep the whole packaged directory together. The preview uses its own storage namespace.

Install and configure a reviewed local-only Ollama engine and model once; then desktop chat can operate with no internet. See ../desktop/README.md.
