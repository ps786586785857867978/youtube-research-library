# YouTube Research Library

A desktop research library that turns educational YouTube videos into concise, editable speaking notes, with references to the relevant moments in the original source.

## Status

Planning and repository setup. The application is not implemented yet.

## Planned stack

- Electron for the desktop application and local processing coordination.
- React and TypeScript for the interface and application code.
- electron-vite for development and builds.
- Supabase PostgreSQL for projects, collections, transcripts, notes, revisions, and processing status.
- GitHub for source control, issues, and assignment submission.

Transcript access, speech recognition, and note-generation providers still need to be evaluated. Hosted versus local Supabase is also undecided.

## Assignment checklist

- [ ] Import individual YouTube videos and collections.
- [ ] Preview source information before processing.
- [ ] Choose output structure and presentation.
- [ ] Obtain or generate timestamped transcripts through a supported source-access route.
- [ ] Generate concise, chronological speaking notes with source references.
- [ ] Show processing progress, completion, and useful error states.
- [ ] Review and edit transcripts and notes beside video playback.
- [ ] Copy and export finished content.
- [ ] Browse, organize, and reopen saved projects.
- [ ] Manage preferences and service connections.
- [ ] Protect edited work with autosave, revisions, and deletion recovery.

## First implementation milestone

Process one short video, produce five source-linked notes, verify their timestamps, edit a note, and save and reopen the project. Transcript access must be proven before expanding the interface.

## Privacy and configuration

The public repository contains source code and project documentation. Personal research, credentials, local settings, and generated exports must stay out of version control.

- Do not commit paid-service API keys, Supabase secret/service-role keys, access tokens, or passwords.
- Do not bundle developer-owned secret keys in a distributed desktop app.
- Use Supabase authentication and Row Level Security when exposing a hosted personal library.
- Add an `.env.example` with placeholders once configuration names are established.
- Commit database migrations and neutral sample data so the setup can be reproduced.

Obsidian integration is not required. Markdown export is planned as a portable way to reuse notes in other tools.

## Development setup

Installation and run instructions will be added when the Electron scaffold is implemented. No application commands are available yet.

## Reuse and attribution

Existing libraries will be evaluated for maintenance, security, and license requirements. Required notices and attribution will be preserved. A project license has not been selected yet.
