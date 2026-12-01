import { afterEach, describe, expect, it } from 'vitest'
import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import { LibraryStore } from '../src/main/store'

const directories: string[] = []
async function setup() {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'research-library-test-'))
  directories.push(directory)
  return { directory, store: new LibraryStore(directory) }
}
afterEach(async () => { await Promise.all(directories.splice(0).map(directory => rm(directory, { recursive: true, force: true }))) })

describe('local project integrity', () => {
  it('persists edited notes across app/store restarts with private file permissions', async () => {
    const { directory, store } = await setup()
    const project = (await store.load()).projects[0]
    project.notes[0].text = 'An edited idea.'
    await store.save({ projectId: project.id, expectedRevision: 1, notes: project.notes })
    const reopened = await new LibraryStore(directory).load()
    expect(reopened.projects[0].notes[0].text).toBe('An edited idea.')
    expect(reopened.projects[0].revision).toBe(2)
    expect((await stat(path.join(directory, 'library.json'))).mode & 0o777).toBe(0o600)
  })
  it('rejects competing stale saves and allows a later valid save', async () => {
    const { store } = await setup()
    const project = (await store.load()).projects[0]
    const result = await Promise.allSettled([
      store.save({ projectId: project.id, expectedRevision: 1, notes: project.notes }),
      store.save({ projectId: project.id, expectedRevision: 1, notes: project.notes })
    ])
    expect(result.map(item => item.status)).toEqual(['fulfilled', 'rejected'])
    await expect(store.save({ projectId: project.id, expectedRevision: 2, notes: project.notes })).resolves.toBeDefined()
  })
  it('keeps damaged data intact and refuses to overwrite it', async () => {
    const { directory, store } = await setup()
    const file = path.join(directory, 'library.json')
    await writeFile(file, 'damaged content')
    await expect(store.load()).rejects.toThrow('preserved for recovery')
    await expect(store.create({ title: 'Test', url: 'https://youtu.be/M7lc1UVf-VE' })).rejects.toThrow('preserved for recovery')
    expect(await readFile(file, 'utf8')).toBe('damaged content')
  })
  it('preserves source references when editing note text', async () => {
    const { store } = await setup()
    const project = (await store.load()).projects[0]
    project.notes[0].start = 999
    await expect(store.save({ projectId: project.id, expectedRevision: 1, notes: project.notes })).rejects.toThrow('Source references')
    expect((await store.load()).projects[0].notes[0].start).toBe(0)
  })
  it('prevents duplicate video imports even when submitted together', async () => {
    const { store } = await setup()
    await store.load()
    const input = { title: 'Source', url: 'https://youtu.be/M7lc1UVf-VE' }
    const results = await Promise.allSettled([store.create(input), store.create(input)])
    expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(1)
    expect((await store.load()).projects.filter(project => project.videoId === 'M7lc1UVf-VE')).toHaveLength(1)
  })
})
