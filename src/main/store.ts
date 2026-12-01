import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, stat, unlink, open } from 'node:fs/promises'
import path from 'node:path'
import { librarySchema, type Library, type SaveNotes, type CreateProject } from '../shared/contracts'
import { parseVideoId } from '../shared/content'

export function initialLibrary(): Library {
  const now = new Date().toISOString()
  return { schemaVersion: 1, projects: [{
    id: randomUUID(), title: 'A place for your next idea', videoId: null,
    language: 'en', revision: 1, updatedAt: now, kind: 'sample',
    transcript: [
      { id: randomUUID(), start: 0, text: 'Start with a source. Keep its context alongside the ideas you want to remember.' },
      { id: randomUUID(), start: 42, text: 'Turn important passages into short speaking notes. Make them clear enough to explain in your own words.' },
      { id: randomUUID(), start: 96, text: 'Review your notes, keep the source references, and save the research for another day.' }
    ],
    notes: [
      { id: randomUUID(), start: 0, heading: 'Keep the source close', text: 'Capture the idea and preserve the context that makes it useful.' },
      { id: randomUUID(), start: 42, heading: 'Write for speaking', text: 'Use a short prompt you can explain naturally, with one important point per note.' },
      { id: randomUUID(), start: 96, heading: 'Build a lasting library', text: 'Save, revisit, and refine your research. Export your notes when they are ready.' }
    ]
  }] }
}

/** One writer per app instance; revisions stop stale saves replacing newer work. */
export class LibraryStore {
  private queue: Promise<void> = Promise.resolve()
  private state?: Library
  private readonly file: string
  constructor(private readonly directory: string) { this.file = path.join(directory, 'library.json') }

  private async read(): Promise<Library> {
    if (this.state) return this.state
    try {
      if ((await stat(this.file)).size > 5_000_000) throw new Error('Invalid local data.')
      this.state = librarySchema.parse(JSON.parse(await readFile(this.file, 'utf8')))
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') this.state = initialLibrary()
      else throw new Error('Local data could not be read. The existing file has been preserved for recovery.')
    }
    return this.state
  }

  async load(): Promise<Library> {
    await this.queue
    return structuredClone(await this.read())
  }

  private mutate(change: (state: Library) => void): Promise<Library> {
    const operation = this.queue.then(async () => {
      const next = structuredClone(await this.read())
      change(next)
      librarySchema.parse(next)
      const body = JSON.stringify(next, null, 2)
      if (Buffer.byteLength(body) > 5_000_000) throw new Error('This local library has reached its size limit. Export your work before adding more.')
      await mkdir(this.directory, { recursive: true, mode: 0o700 })
      const temporary = path.join(this.directory, `.library-${randomUUID()}.tmp`)
      const handle = await open(temporary, 'wx', 0o600)
      try {
        await handle.writeFile(body)
        await handle.sync()
      } finally { await handle.close() }
      try { await rename(temporary, this.file) }
      finally { await unlink(temporary).catch(() => undefined) }
      this.state = next
      return structuredClone(next)
    })
    this.queue = operation.then(() => undefined, () => undefined)
    return operation
  }

  create(input: CreateProject): Promise<Library> {
    const videoId = parseVideoId(input.url)
    return this.mutate(state => {
      if (state.projects.some(project => project.videoId === videoId)) throw new Error('That video is already in your local library.')
      state.projects.unshift({
        id: randomUUID(), title: input.title, videoId, language: 'en', revision: 1,
        updatedAt: new Date().toISOString(), kind: 'video', transcript: [],
        notes: [{ id: randomUUID(), start: 0, heading: 'First idea', text: '' }]
      })
    })
  }

  save(input: SaveNotes): Promise<Library> {
    return this.mutate(state => {
      const project = state.projects.find(item => item.id === input.projectId)
      if (!project) throw new Error('Project not found.')
      if (project.revision !== input.expectedRevision) throw new Error('This project changed. Reload it before saving again.')
      // This foundation edits existing blocks only, preserving their source references.
      if (input.notes.length !== project.notes.length || input.notes.some((note, i) =>
        note.id !== project.notes[i].id || note.start !== project.notes[i].start)) {
        throw new Error('Source references cannot be changed through text editing.')
      }
      project.notes = input.notes
      project.revision += 1
      project.updatedAt = new Date().toISOString()
    })
  }
}
