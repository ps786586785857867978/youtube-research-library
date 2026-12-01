import { z } from 'zod'

export const segmentSchema = z.object({
  id: z.uuid(), start: z.number().nonnegative().max(86400),
  text: z.string().max(10000)
}).strict()
export const noteSchema = z.object({
  id: z.uuid(), start: z.number().nonnegative().max(86400),
  heading: z.string().trim().min(1).max(160), text: z.string().max(10000)
}).strict()
export const projectSchema = z.object({
  id: z.uuid(), title: z.string().trim().min(1).max(160),
  videoId: z.string().regex(/^[A-Za-z0-9_-]{11}$/).nullable(),
  language: z.literal('en'), revision: z.number().int().positive(),
  updatedAt: z.iso.datetime(), kind: z.enum(['sample', 'video']),
  transcript: z.array(segmentSchema).max(1000), notes: z.array(noteSchema).max(100)
}).strict()
export const librarySchema = z.object({
  schemaVersion: z.literal(1), projects: z.array(projectSchema).max(100)
}).strict()
export const createProjectSchema = z.object({
  title: z.string().trim().min(1).max(160), url: z.string().min(1).max(2048)
}).strict()
export const saveNotesSchema = z.object({
  projectId: z.uuid(), expectedRevision: z.number().int().positive(),
  notes: z.array(noteSchema).max(100)
}).strict()
export const idSchema = z.uuid()
export { ipcChannels } from './channels'
export type Project = z.infer<typeof projectSchema>
export type Library = z.infer<typeof librarySchema>
export type Note = z.infer<typeof noteSchema>
export type SaveNotes = z.infer<typeof saveNotesSchema>
export type CreateProject = z.infer<typeof createProjectSchema>
export type Result<T> = { ok: true; value: T } | { ok: false; error: string }
export interface DesktopAPI {
  load(): Promise<Result<Library>>
  create(input: CreateProject): Promise<Result<Library>>
  save(input: SaveNotes): Promise<Result<Library>>
  openSource(projectId: string): Promise<Result<void>>
  export(projectId: string): Promise<Result<boolean>>
  copy(notes: Note[]): Promise<Result<void>>
  setDirty(dirty: boolean): Promise<Result<void>>
}
