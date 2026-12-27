# Samith AI for macOS

Standalone local desktop application. Bundles the shared original desktop UI at build time and uses its own local runtime, local storage and installed Ollama engine. It never loads samithai.com, requires a web account, or connects to the Windows application.

Development on macOS with Node 24:
```sh
cd apps/desktop
npm ci
npm test
npm start
npm run smoke
npm run package:macos
```

The build target produces a portable .app under apps/macos/dist. Builds use v0.0.1. A platform-specific portable ZIP, unsigned preview DMG (hdiutil verify), and SHA-256 checksums preserve the executable package. Run the platform CI on macOS; physical DMG install/launch, Developer ID signing/notarization, and upgrade compatibility remain release gates. Do not bypass Gatekeeper or present the DMG as a signed release. The preview uses a distinct bundle identifier and storage namespace so it will not replace an existing installed app without an explicitly reviewed upgrade plan.

Install and configure a reviewed local-only Ollama engine and model once; then desktop chat can operate with no internet. See ../desktop/README.md.
