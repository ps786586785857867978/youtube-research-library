# Foundation decisions

## Accepted constraints

- Electron desktop app; no Rust application code or Python backend.
- macOS only; Apple silicon and Intel build targets. Platform support requires independent testing.
- English audio, transcripts, and speaking notes only in the first version.
- No paid APIs, new subscriptions, or purchases for development or normal app use.
- Supabase is the selected cloud database/authentication service. Free-plan limits must remain visible; recoverable work must survive cloud outages.
- Public GitHub source; private research and credentials stay outside the repository.
- Small dependency set, clear boundaries, meaningful security and recovery checks.

## Initial vertical slice

Users can register a supported YouTube source, edit notes, save/reopen, copy, and export. Demonstration content is labelled and has no real video association. Missing cloud/AI integrations are reported as missing.

## Process boundaries

React owns presentation and unsaved editor state. The preload bridge exposes named operations. The Electron main process validates caller frame/origin and input schemas, serializes writes, handles native dialogs, and constructs canonical source links. Callers cannot supply filesystem paths or shell commands through IPC. New remote video/model content must not gain these privileges.

Production assets use a restricted local protocol and Content Security Policy. The development server binds to 127.0.0.1. Permission requests and unexpected navigation/windows are denied by default.

## Data integrity

Notes retain IDs and timestamps when wording changes. An expected revision prevents stale saves replacing newer content. Writes use a temporary file and atomic rename, bounded data, and private permissions. An invalid existing file blocks mutation and is retained for recovery.

This does not yet provide revision history, automated backups, cloud conflict resolution, or crash-proof autosave.

## Model boundary and next milestone

Inference belongs in a worker/utility process, with bounded input, cancellation, approved revisions, verified asset hashes, and no privileged tools. Model download/execution must be user-visible. Quality and cross-Mac performance must be benchmarked before selection.

Use a permitted short English audio fixture to benchmark a pinned Whisper candidate. Verify transcript text, timestamps, CPU/memory, cancellation, and packaging. Next evaluate note-generation quality against known passages. Neither step automatically solves acquisition of arbitrary YouTube audio/captions.
