import { describe, it, expect } from 'vitest'
import { saveNotesSchema } from '../src/shared/contracts'
import { parseVideoId, toMarkdown } from '../src/shared/content'
import { assetPath, isTrustedFrame } from '../src/main/security'
import { initialLibrary } from '../src/main/store'

describe('YouTube source boundary', () => {
  it.each([
    'https://www.youtube.com/watch?v=M7lc1UVf-VE&list=ignored',
    'https://youtu.be/M7lc1UVf-VE?t=20',
    'https://youtube.com/shorts/M7lc1UVf-VE'
  ])('extracts only the video ID from %s', url => expect(parseVideoId(url)).toBe('M7lc1UVf-VE'))
  it.each([
    'http://www.youtube.com/watch?v=M7lc1UVf-VE',
    'https://youtube.com.evil.example/watch?v=M7lc1UVf-VE',
    'https://youtube.com@evil.example/watch?v=M7lc1UVf-VE',
    'https://user:secret@youtube.com/watch?v=M7lc1UVf-VE',
    'https://youtube.com:8080/watch?v=M7lc1UVf-VE',
    'https://127.0.0.1/watch?v=M7lc1UVf-VE',
    'file:///etc/passwd', 'javascript:alert(1)',
    'https://youtu.be/M7lc1UVf-VE/extra',
    'https://www.youtube.com/playlist?list=PLdemo',
    'https://www.youtube.com/watch?v=bad;rm -rf /'
  ])('rejects unsupported or deceptive input %s', url => expect(() => parseVideoId(url)).toThrow())
})

describe('desktop boundaries', () => {
  it('trusts only the intended production document', () => {
    expect(isTrustedFrame('research://app/index.html')).toBe(true)
    for (const url of ['research://evil/index.html', 'research://app/assets/script.js', 'https://example.com/', 'file:///index.html']) {
      expect(isTrustedFrame(url)).toBe(false)
    }
  })
  it('restricts development to the configured loopback origin', () => {
    const dev = 'http://127.0.0.1:5173'
    expect(isTrustedFrame(`${dev}/`, dev)).toBe(true)
    expect(isTrustedFrame('http://127.0.0.1:5174', dev)).toBe(false)
    expect(isTrustedFrame('http://127.0.0.1.evil.example:5173', dev)).toBe(false)
    expect(isTrustedFrame('https://example.com/', 'https://example.com/')).toBe(false)
  })
  it('restricts resource paths and file types', () => {
    expect(assetPath('/application/renderer', 'research://app/assets/main.js')).toBe('/application/renderer/assets/main.js')
    for (const url of ['research://app/..%2f..%2fsecret.js', 'research://app/.env', 'research://app/index.html?file=secret', 'file:///secret.js', 'research://evil/index.html']) {
      expect(() => assetPath('/application/renderer', url)).toThrow()
    }
  })
  it('rejects unexpected fields and oversized notes at the shared boundary', () => {
    const project = initialLibrary().projects[0]
    const input = { projectId: project.id, expectedRevision: 1, notes: project.notes }
    expect(saveNotesSchema.safeParse({ ...input, path: '/private/file' }).success).toBe(false)
    expect(saveNotesSchema.safeParse({ ...input, notes: [{ ...project.notes[0], text: 'a'.repeat(10001) }] }).success).toBe(false)
  })
  it('exports only canonical source links and escapes content markup', () => {
    const project = initialLibrary().projects[0]
    project.videoId = 'M7lc1UVf-VE'
    project.kind = 'video'
    project.notes[0].text = '<script>alert(1)</script> [click](javascript:alert(1))'
    const output = toMarkdown(project)
    expect(output).toContain('https://www.youtube.com/watch?v=M7lc1UVf-VE&t=0s')
    expect(output).not.toContain('<script>')
    expect(output).not.toContain('[click]')
  })
})
