# YouTube Research Library

A free, English-only macOS application for keeping educational YouTube sources and editable speaking notes together.

## Current status

This is the working Electron foundation, not the completed assignment. It opens without service accounts, API credentials, or AI model downloads.

Implemented:

- Local library with a clearly labelled demonstration project.
- Individual YouTube source registration with strict URL validation and duplicate prevention.
- Editable note blocks with protected timestamps and explicit save/unsaved states.
- Local save/reopen, stale-write detection, atomic writes, and preservation of damaged data for recovery.
- Native clipboard copy and Markdown export.
- Native macOS menu, Command-S, and unsaved-change protection on close.
- Sandboxed interface, context isolation, narrow validated IPC, restricted navigation, and production Content Security Policy.
- Build configuration for Apple silicon and Intel Macs.

Not connected yet: Supabase authentication/sync, embedded playback, transcript acquisition, local speech recognition, AI note generation, collections, revision history, and trash/restore. Preferences reports these limitations explicitly. Sample transcript text is original demonstration content, not a transcription of a real video.

## Run locally

Prerequisites: macOS, Node.js 26.x, npm, and internet for the initial package/runtime downloads. No paid services, Python, Rust toolchain, Docker, or Apple Developer membership are required to develop this foundation.

```sh
git clone https://github.com/ps786586785857867978/youtube-research-library.git
cd youtube-research-library
npm ci
npm run setup:electron
npm run dev
```

Dependency installation scripts are disabled in `.npmrc`. `setup:electron` explicitly downloads the pinned Electron runtime using its bundled checksums. The development server is restricted to the loopback interface.

## Check and build

```sh
npm run check
npm audit
npm run package:mac
```

`package:mac` produces separate Apple silicon (`arm64`) and Intel (`x64`) application directories under `release/`. `npm run dist:mac` additionally creates DMG installers. Other users run a packaged application without installing development tools.

Electron's configured minimum macOS version is 13.0; our actual support claims depend on independent testing. A successful build for another architecture is not evidence that it has run on that hardware. See [validation](docs/VALIDATION.md) for what was actually tested.

Builds do not use Developer ID signing or notarization. Other Macs may show Gatekeeper warnings or block installation. Warning-free public distribution requires suitable signing access; no paid membership or hosted service is purchased by this project.

## Architecture and data

```text
src/main/       macOS lifecycle, validated actions, local storage, export
src/preload/    small context-isolated bridge
src/renderer/   React interface and CSS
src/shared/     shared schemas, types, URL validation, export formatting
tests/          boundary and persistence checks
docs/           architecture, security, research, verification records
```

Local drafts live in the app's macOS Application Support directory, outside the source repository. This stage uses explicit Save notes / Command-S; full autosave and revision history are planned. Invalid existing local data is preserved, not silently replaced.

Supabase remains the selected cloud data platform. Its official client is installed, but no project is configured and no research is sent to Supabase. Only publishable configuration may eventually ship; secret/service-role keys must never be embedded in desktop code or builds.

## Free English-only processing

Hugging Face is useful as a source of downloadable models and JavaScript integration examples. Transformers.js can run speech recognition and text generation locally; Hugging Face hosted inference is not used as a free unlimited backend.

See [Hugging Face evaluation](docs/HUGGING_FACE.md) for English model candidates, revision/hash metadata, licensing questions, costs, and feasibility checks. No models are installed or fetched by this application yet.

YouTube transcript/audio acquisition remains a separate unresolved integration. Public playback access does not imply authorization to download captions or audio. The sample workspace is not evidence that arbitrary YouTube transcription works.

## Dependencies and security

Direct application dependencies: React, React DOM, Zod, and Supabase's official client. The rich-text editor and model runtime are deferred until their integration milestones; the foundation uses native text fields. TypeScript, electron-vite/Vite, Vitest, and electron-builder support development and packaging.

The lockfile is committed. A version-scoped `minimatch` override addresses a packaging-tool dependency advisory while retaining older major versions needed by unrelated consumers. Packaging and clean-install checks must be repeated when updating it.

See the [security design and risk register](docs/SECURITY_DESIGN.md). A clean dependency audit is not proof that the application is secure.

## Assignment roadmap

- [x] Local Electron workspace connected to GitHub.
- [x] Local source registration, editable sample notes, save/reopen, copy, export.
- [ ] Prove free local English transcription with source timestamps.
- [ ] Prove chronological note generation with valid source references.
- [ ] Configure Supabase authentication, ownership policies, and sync safely.
- [ ] Add source preview, embedded playback, collections, processing progress.
- [ ] Add transcript editing, autosave, revisions, deletion recovery.
- [ ] Verify the completed workflow on other supported Macs.

## Attribution and licensing

Application code in this foundation was written for this project. The toolchain follows official electron-vite documentation; model evaluation cites Hugging Face and upstream documentation. Preserve dependency license notices. No project-wide license has been selected yet.
