# Foundation validation

Date: 1 December 2026. This record covers the initial Electron foundation, not a completed video-processing application.

## Automated checks

- `npm run check`: TypeScript checking, 24 tests across two test files, and production builds passed.
- Tests cover supported/deceptive source URLs, trusted renderer origins, static resource paths, bounded IPC schemas, Markdown escaping, local save/reopen, stale-write rejection, corrupted-file preservation, immutable source references, duplicate imports, and private storage permissions.
- Clean dependency installation using the committed lockfile and disabled dependency lifecycle scripts completed successfully; explicit Electron runtime setup followed.
- `npm audit`: zero reported vulnerabilities after a version-scoped minimatch override. This does not constitute a full security audit. Older unaffected minimatch consumers remain on their compatible major versions.
- Both `arm64` and `x64` macOS application directories built successfully after that override; executable architectures and packaged entry/preload files were inspected.

## Packaged Apple silicon application

Native UI checks were performed on the user's Apple silicon Mac, macOS 27.0.1:

1. Open the packaged application and its labelled sample project.
2. Edit a note and observe the unsaved state.
3. Save using Command-S and observe the saved state.
4. Copy notes and observe confirmation.
5. Export through the native save dialog; inspect the resulting neutral Markdown file.
6. Quit/reopen and confirm the edited note persists.
7. Attempt a deceptive YouTube hostname through the Add source dialog and confirm rejection without adding a source.
8. Confirm Preferences accurately reports English-only, Supabase not connected, local models not installed, and no paid services used.
9. Verify an unsaved-change warning appears when closing an edited window.
10. A missing native Close Window menu item was corrected. The rebuilt application was opened and its native Close Window command verified.

A Playwright-driven desktop launcher could not attach in the execution sandbox. Native application inspection was used for the successful UI checks above; automated desktop interaction is not claimed to have passed.

## Reproduction

```sh
npm ci
npm run setup:electron
npm run check
npm audit
npm run package:mac
```

Open the application matching the Mac's architecture from `release/`, then repeat the native steps with the sample project. No keys, service accounts, model files, or paid subscriptions are necessary for these checks.

## Limits and remaining gates

- Intel executables were built and inspected, but not run on an independent Intel Mac.
- macOS 13.0 is Electron's configured minimum; that OS version and other Macs have not been independently tested.
- No Developer ID signing or notarization. Gatekeeper behavior on another machine remains unverified.
- Supabase authentication, ownership policies, synchronization, and offline conflict handling are not configured or tested.
- No real-video transcription, model inference, generation quality, embedded playback, long-video performance, or cancellation tests have been performed.
- Full autosave, revisions, trash/restore, collections, and source-processing jobs remain unimplemented.
- Hugging Face model metadata was reviewed; weights were not downloaded. No hosted inference calls were made.
