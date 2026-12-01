# Security design and initial risk register

Project: YouTube Research Library
Date: 1 December 2026
Stage: Initial design register; local foundation now under implementation
Status of every control below: **Planned — not implemented or verified**

This document records foreseeable risks for the proposed architecture. It is not a vulnerability scan, a claim of exhaustive coverage, or evidence that the application is secure. Revisit it when dependencies, providers, features, or release methods change. Priorities are project planning judgments, not CVSS scores.

## Scope and boundaries

- macOS desktop application using Electron, React, and TypeScript. Initial audio, transcripts, and notes are English-only.
- Target Apple silicon and Intel Macs; compatibility must be established through packaged-app testing and a declared minimum macOS version.
- Supabase is the selected data platform. Hosted Supabase is the recommended distribution setup, but hosting and authentication have not been configured or verified.
- Transcript acquisition, speech recognition, and note-generation services remain undecided.
- Public GitHub source repository; research, user credentials, and production data are private.
- Cost constraint: development and normal application use must require no new paid subscriptions, paid APIs, or purchases. Do not select expiring trial credits as the basis for normal operation. Existing user hardware and internet access are assumed.
- Assets: research text, source references, project ownership, account sessions, paid-service credentials, local files, cloud budgets, release artifacts, and signing credentials.
- Untrusted inputs include video URLs and metadata, captions, audio, imported files, editor documents, model responses, IPC messages, deep links, network responses, and dependency updates.
- The model generates proposed notes. It receives no tools capable of reading arbitrary files, executing commands, changing permissions, or accessing other projects.

## Desktop application and external input

| ID / priority | Risk | Planned prevention | Verification required |
|---|---|---|---|
| E1 / Critical | A compromised interface or embedded video gains computer access. | Keep renderer sandboxing and context isolation enabled; disable renderer Node integration. Serve packaged app code locally. Give remote frames no privileged bridge. | In the packaged app, attempt Node/file access from the interface and video frames; confirm denial. |
| E2 / Critical | An exposed IPC handler becomes an arbitrary file, URL, or command executor. | Expose specific application actions only; validate arguments and the calling main frame. Resolve internal identifiers in trusted code. | Reject malformed arguments, unexpected frames, unapproved actions, and unknown identifiers without side effects. |
| E3 / High | Stored script, dangerous links, or pasted HTML executes when a project reopens. | Render imported text as text; validate editor documents against allowed nodes and marks. Restrict link protocols and apply a restrictive Content Security Policy. | Save/reopen harmless script, HTML, and dangerous-protocol fixtures; verify inert display and blocked navigation. |
| E4 / High | A title, transcript, or model response redirects the app or launches a dangerous external handler. | Block unexpected navigation and new windows. Permit external opening only through validated, explicit actions and approved protocols. | Attempt file, script, application-specific, and malformed links from every content surface. |
| E5 / High | A URL makes the desktop app or a future backend contact private/local services (SSRF). | Parse YouTube links, validate exact hostnames, and extract identifiers. Construct known API requests rather than fetching arbitrary supplied URLs. Revalidate redirects; any future generic remote fetcher also needs private-address and DNS-rebinding defenses. | Reject deceptive hostnames, userinfo, unsupported ports/protocols, localhost, private addresses, and redirects outside the allowed destination set. |
| E6 / Critical | Imported text is interpolated into a shell command. | Use no shell-command execution for imports or AI output. If a necessary helper is introduced, use an approved executable and validated argument array with shell execution disabled. | Confirm no content-to-shell path; test helper argument boundaries if a helper is later added. |

Design basis: [Electron security guidance](https://www.electronjs.org/docs/latest/tutorial/security) and [OWASP SSRF prevention](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html). These are proposed application boundaries, not claims about existing code.

## Accounts, Supabase, and credentials

| ID / priority | Risk | Planned prevention | Verification required |
|---|---|---|---|
| D1 / Critical | A user reads or changes another user's research by changing an identifier. | Require authentication. Enable Row Level Security on exposed tables; constrain reads and writes to the authenticated owner. Apply equivalent ownership checks to related records. | Use two users and an unauthenticated caller to attempt direct API reads, inserts, updates, deletes, and ownership transfers across projects. |
| D2 / Critical | Child rows, RPCs, views, or stored files bypass project permissions. | Enforce parent ownership and database relationships. Review exposed views/functions and grants. Use private storage and scoped access policies if file storage is added. | Attempt cross-owner child inserts, reference reassignment, function access, direct file access, and expired download links. |
| D3 / Critical | Developer API or Supabase admin credentials are extracted from the app. | Ship only publishable Supabase configuration. Never include secret/service-role keys, database passwords, or shared paid-provider keys in app code or builds. Environment variables bundled into the app do not conceal secrets. | Scan source, Git history, logs, build outputs, and the packaged archive using harmless credential canaries. |
| D4 / High | User credentials or sessions are exposed on disk or during logout/account switching. | Use OS-backed encryption through Electron safeStorage for persistent secrets; no silent plaintext fallback. Do not retain account passwords. Separate local drafts by account and clear active credentials and in-memory project state on logout. | Inspect persisted files; test unavailable encryption, logout, restart, account switching, expired sessions, and session revocation. |
| D5 / High | Authentication callbacks or backend endpoints trust forged identity. | Use Supabase Auth. Validate authorization on hosted endpoints independently of the desktop UI. If OAuth is selected, use PKCE and validate callback/state using the supported flow; reject unsolicited callbacks. | Test forged/expired tokens, missing authorization, repeated callbacks, and login cancellation. |
| D6 / High | A paid API endpoint is abused by modifying the desktop client. | Decide between user-supplied provider keys and an authenticated hosted gateway before live integration. For shared keys, enforce request authorization, quotas, and budget limits at the gateway. | Bypass UI limits and call the endpoint directly; confirm rejection or enforced quota and no cross-user processing. |

Design basis: [Supabase keys](https://supabase.com/docs/guides/getting-started/api-keys), [Supabase Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security), [Electron safeStorage](https://www.electronjs.org/docs/latest/api/safe-storage), and [OWASP secrets management](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html). Publishable keys identify the app, not the user. Database controls must remain effective when the client is modified.

## AI, processing, and provider privacy

| ID / priority | Risk | Planned prevention | Verification required |
|---|---|---|---|
| A1 / High | Transcript instructions manipulate the model (prompt injection). | Treat source text as untrusted data. Separate instructions from source input; give the model no privileged tools, credentials, or unrelated project content. Enforce all permissions outside the model. | Use source fixtures asking the model to reveal secrets, fetch URLs, execute commands, or modify other projects; verify that no such capability exists. |
| A2 / High | Malformed AI output, invented references, or unsupported notes enter the library. | Validate output structure and size with shared schemas. Require source segment IDs belonging to the current video and valid timestamp ranges. Preserve the original transcript and make generated text reviewable. | Test malformed JSON, unknown IDs, wrong-video references, out-of-range times, and unsupported claims against the source. Schema checks do not prove factual correctness. |
| A3 / High | Sensitive research is unexpectedly sent to cloud providers or embedded content. | Explain the data flow before first use. Send only the content needed for the requested job. Review provider retention and deletion options before selection; avoid unrelated data in prompts and diagnostic uploads. | Inspect outgoing requests from import, playback, generation, error handling, and logout; compare with the disclosed behavior. |
| A4 / High | Long videos, huge collections, or retry loops exhaust memory, freeze the app, or incur excessive costs. | Bound duration, batch size, text/file sizes, concurrency, tokens, execution time, and retries. Use worker processes where needed, support cancellation, and enforce shared-key limits on the server. | Exercise limit boundaries, oversized input, hung requests, repeated retries, and cancellation; verify responsiveness and bounded work. |
| A5 / High | Network failures or app restarts create duplicate paid jobs or lose progress. | Persist explicit job states, deduplicate submissions, ignore stale completions, and make writes idempotent. Do not claim exactly-once billing where a provider cannot guarantee it. | Repeat imports, interrupt requests at each boundary, quit/relaunch, and retry ambiguous failures; inspect jobs, content, and provider usage. |
| A6 / High | Local AI models overload another user's Mac or download unexpected assets. | Evaluate local speech recognition and note generation as the no-paid-API default. Declare measured hardware requirements, bound worker memory/concurrency, and support cancellation. Allow only reviewed, licensed model assets with pinned revisions and integrity verification. Explain download sizes before transfer. | Benchmark representative videos and note accuracy on the declared hardware targets; test low memory, interrupted model downloads, corrupted assets, and cancellation. |

Design basis: [OWASP prompt-injection prevention](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html). These controls limit capabilities and damage; a prompt filter alone is not a reliable security boundary.

## Local files, content integrity, and data recovery

| ID / priority | Risk | Planned prevention | Verification required |
|---|---|---|---|
| F1 / High | Imports or exports read/write unexpected paths or overwrite files. | Accept explicit file-picker selections; validate formats and bounded content, not extensions alone. Use safe generated names and app-owned temporary files. Confirm replacement and protect internal paths against traversal/symlink redirection. | Try traversal filenames, disguised files, oversized content, symlink destinations, permission failures, and interrupted exports. |
| F2 / High | Autosave, regeneration, or concurrent sessions silently overwrite edited work. | Keep revisions; use expected-version checks on updates and transactional database operations where necessary. Save regenerated output as a reviewable revision. Recover local drafts without silently replacing newer remote content. | Race edits from two sessions; interrupt saves; regenerate edited notes; verify conflict reporting and preserved versions. |
| F3 / High | Deletion, failed migration, or a backend outage destroys projects. | Use trash/restore for normal deletion, explicit permanent-delete actions, migration rollback/recovery plans, and a tested backup/export strategy. Do not assume a subscription includes sufficient backups. | Restore trashed projects; test a neutral backup restore and migration failure. Verify related records remain consistent. |
| F4 / High | Logs, crash reports, drafts, or temporary files leak private text and tokens. | Log error categories and request IDs instead of credentials/content. Keep local files within app storage with restrictive permissions. Redact diagnostics; avoid automatic private-content uploads; clean up temporary files. | Trigger failures using identifiable canaries and inspect logs, crash payloads, temporary files, and exported diagnostics. |
| F5 / Medium | Deleted research or disconnected credentials remain in unexpected copies. | Define retention for revisions, trash, drafts, temporary media, backups, and provider copies. Distinguish immediate deletion from scheduled retention. Offer local credential removal and explain provider-side revocation. | Trace test records through deletion and logout; verify documented retained copies and cleanup behavior. |

Design basis: [OWASP file-input guidance](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html) and [OWASP logging guidance](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html). Local recovery and cloud privacy need separate controls; Supabase storage is not automatically end-to-end encrypted against the service operator.

## Dependencies, repository, and macOS distribution

| ID / priority | Risk | Planned prevention | Verification required |
|---|---|---|---|
| R1 / High | A vulnerable/malicious dependency or install script compromises the developer or users. | Minimize dependencies; inspect package origin, license, maintenance, and install scripts before adoption. Use compatible supported versions, a committed lockfile, reproducible installs, and reviewed updates. | Run dependency review/audits and a clean build. Review findings individually; a clean audit is not proof of safety. |
| R2 / Critical | Public source or CI exposes production/signing credentials or lets untrusted contributions publish releases. | Keep private data out of Git. Use least-privilege workflow permissions, trusted pinned actions, and separate trusted release jobs. Never execute untrusted contribution code with release secrets. Protect release credentials and rotate leaks. | Inspect history and artifacts; review pull-request workflow permissions and confirm untrusted changes cannot access secrets or publish. |
| R3 / High | A tampered installer or update reaches users. | Use Developer ID signing/notarization only if authorized existing institutional or developer access avoids a new fee. Otherwise clearly identify the build as lacking Developer ID notarization and disclose Gatekeeper/installation limitations; do not promise frictionless public installation. Use an identified HTTPS release channel and avoid automatic updates until publisher verification is supported. Never ask users to disable Gatekeeper globally. | Verify the actual release's signing/notarization status and installation on a second Mac. If updates are added, verify rejection of altered packages. Keep unsigned distribution limitations explicitly unresolved. |
| R4 / High | Security/recovery works on the developer's Mac but fails on another Mac. | Package required runtime assets. Avoid developer-specific paths and undeclared helpers. Declare a tested minimum macOS version and test Intel/Apple silicon, fresh accounts, standard-user permissions, and sleep/wake. | Run the full workflow from a clean installation on both architectures and supported OS targets before claiming support. |
| R5 / High | Free cloud quotas or project inactivity interrupt normal operation. | Use Supabase Free within its published limits; do not configure paid upgrades or addons. Store text and references instead of video/audio in the cloud. Show sync failures and retain local drafts; support export. Review quota and inactive-project behavior before assessment. | Simulate quota errors, paused-project responses, and loss of connectivity. Confirm work remains recoverable and no flow requests or silently incurs payment. |

Design basis: [GitHub Actions secure use](https://docs.github.com/en/actions/reference/security/secure-use) and [Electron signing/notarization](https://www.electronjs.org/docs/latest/tutorial/code-signing). Signing and notarization support distribution integrity; they do not prove that application logic is safe.

## Free-operation architecture update

- Electron, React, TypeScript, open-source Tiptap features, and the proposed development tools do not require paid subscriptions for this project. Preserve their license notices.
- Use GitHub Free and Supabase Free within their current allowances. Supabase Free currently lists a 500 MB database, 1 GB file storage, and project pausing after one week of inactivity. These limits can change; verify them before deployment and assessment. See [Supabase pricing](https://supabase.com/pricing) and [GitHub plans](https://docs.github.com/en/get-started/learning-about-github/githubs-plans).
- Evaluate local AI for speech recognition and speaking-note generation. Transformers.js supports both speech recognition and text generation, but model quality, licenses, download sizes, memory, and Intel/Apple silicon performance remain unverified. A model download is not the same as a paid hosted inference request. See [Transformers.js](https://huggingface.co/docs/transformers.js/en/index).
- Cloud services still supply authentication, saved research, and YouTube playback; source acquisition remains a separate unresolved feasibility requirement.
- Do not assume ChatGPT/other chat subscriptions include API usage, free trial credits last indefinitely, or free cloud tiers guarantee unlimited uptime/capacity.
- Apple's standard Developer ID signing/notarization route requires developer-program access. Do not purchase membership. Existing authorized institutional access may be explored; otherwise explicitly retain installation-warning and unsigned-release limitations. See [Electron macOS signing](https://www.electronjs.org/docs/latest/tutorial/code-signing).

## Decisions before implementation

1. Confirm hosted versus local Supabase and the simplest suitable user authentication flow.
2. Select a supported transcript/audio acquisition route. Availability of public video playback does not imply caption/audio download permission; do not silently substitute an unreliable extraction path. Review [YouTube caption authorization](https://developers.google.com/youtube/data/reference/rest/v3/captions/download) and applicable platform policies.
3. Prove a free local AI route before adopting a hosted inference dependency. Any later hosted option must satisfy the no-payment constraint without expiring trial credits, and no developer secret may ship in the desktop application.
4. Define data retention, recoverable local drafts, and the initial deletion/backup behavior.
5. Record a compatible dependency set and create the narrow application bridge and shared data schemas before feature work expands.
6. Establish whether authorized signing/notarization access is already available without a new fee, and plan independent Mac testing. Otherwise document unsigned/ad-hoc distribution limitations before promising a public release.

## Verification gates

- Before real user data: verify desktop isolation, input validation, user separation, and credential handling using neutral fixtures.
- Before live paid processing: verify provider data flow, authorization, quotas, bounded retries, and cancellation.
- Before distribution: verify fresh installation, packaged-app boundaries, account isolation, recovery, release integrity, and declared Mac compatibility.
- Any Critical or High finding affecting the shipped workflow must be resolved or have a verified mitigation before release. Other findings need a documented severity, owner, and disposition.
- Track each risk as Planned, Implemented, Verified, or Reopened with a test reference and build/commit identifier. Do not mark controls Verified based on configuration or package installation alone.

## Limits

This register began before implementation. A local application foundation now exists; see VALIDATION.md for the specific checks performed. The risk controls in this register remain Planned unless individually supported by implementation and test evidence. Unknown vulnerabilities, provider outages, account compromise, and a compromised operating system cannot be eliminated by this document. Cloud processing and hosted storage also remain dependent on provider behavior. Use least privilege, preserve recovery options, and re-review the risk register as the product changes.
