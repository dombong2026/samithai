# Mandatory architecture decision: one repository, three autonomous applications

Owner decision (2026-12-27): Web, macOS and Windows must live in **dombong2026/samithai** but execute independently. Shared identity, product design and source repository do not imply shared online service requirements. This takes precedence over earlier hybrid/hosted desktop proposals.

## Repository map
```
samithai/
├── app/, resources/, routes/, config/, database/, public/   # existing Web Laravel source
├── composer.json, package.json, lockfiles                   # Web only
├── apps/
│   ├── web/README.md                                         # Web target entry and compatibility guide
│   ├── desktop/                                              # shared desktop build source, own npm lock
│   │   ├── runtime/                                          # bundled main, IPC, renderer, local data/AI
│   │   ├── scripts/, tests/
│   │   └── package.json, package-lock.json
│   ├── macos/                                                # distinct macOS package target / .app
│   └── windows/                                              # distinct Windows package target / .exe directory
├── docs/ai-v2/                                               # canonical product/roadmap
└── .github/workflows/                                        # independent web/desktop pipelines
```
Do not relocate the working Laravel root just for directory aesthetics: the existing aaPanel/cPanel package, installer, deployment and tests expect it. A future Web move needs separate migration and rollback acceptance. The desktop package's only app-code input is apps/desktop/runtime. Exclude apps/ from web release packaging. Build artifacts and local engine models, data, caches, secrets stay out of Git. Do not copy dependencies or files between platform releases.

## Exact runtime boundaries
| Property | Web | macOS | Windows |
| --- | --- | --- | --- |
| Interface | Laravel / local Web assets | Bundled local renderer | Bundled local renderer |
| Runtime | PHP/Laravel on own host | Native Electron app on Mac | Native Electron app on PC |
| Ollama | Own private server/host | Own Mac local daemon/model | Own PC local daemon/model |
| Local data | Existing server DB + private encrypted AI conversation table | Local user data | Local user data |
| Account | Existing website login/roles | No website login required | No website login required |
| Internet | Browser communicates with own site | None after runtime/model setup | None after runtime/model setup |
| Dependency on other Samith AI app | None | None | None |
| Build | Existing Composer/npm workflow | macOS build script + independent lock | Windows build script + independent lock |

Desktop uses the same underlying source at build time so design changes can be maintained coherently. Each OS artifact contains all UI/application code and its own runtime; no shared deployed backend, remote webview, common database, website session, automatic hosted fallback, mandatory auth or synchronization. Ollama is a separately installed local engine dependency, not another Samith AI application. The web app still needs its own server-side inference infrastructure for AI. No absolute claim of offline capability until an actual configured local model is tested with network blocked.

## Desktop implementation decision
Pinned Electron 45.8.2 plus @electron/packager 20.3.1; local-only UI, secure native IPC, Node HTTP loopback with strict fixed endpoint and no redirect/proxy, no renderer network. Node 24 for build; separate npm lock. Platform-specific CI currently macOS arm64/x64 and Windows x64; Windows arm64 may be added after verified native runner. Store preview conversations in dedicated system app-data namespace. This avoids overwriting unknown old app identities. Version v0.0.1 on all platforms. Portable ZIPs and macOS preview DMG are development-only; no signed production installers yet. Independent Ollama setup, catalog downloads and streaming/cancellation never route through the web application.

## Independence acceptance
- Web is built/tested/deployed without any desktop process/dependency/artifact; no accidental desktop code in web package.
- macOS and Windows each build independently without Composer/PHP/MySQL or Web app. Native executable launches without web network, shows local history with absent engine; configured local-only Ollama can answer even with internet/website down.
- Desktop network boundary test: renderer no external network/website, loopback provider fixed, reject remote-tagged models; physical offline test with outbound network blocked required.
- Test local history create/rename/delete/persistence, both themes, en/km, keyboard/responsive behavior, absent/slow/invalid model, no cross-platform storage.
- Separate signed native installers/updater and backups/restore. Confirm existing install IDs and migration before replacing prior installed products. No changes to production until approved.

## Code cleanup rule
Remove genuinely unrelated generated artifacts or obsolete source only after dependency/route/build/ownership inventory and a reviewed change with regression tests. Retire the former marketplace as specified in LEGACY_RETIREMENT.md; never delete historical customer, creator, admin, policy, entitlement, installer or production data merely because desktop is independent. Never touch the separate Samith-AI-Video-Editor or other repositories. Preserve historical releases and rollback.
