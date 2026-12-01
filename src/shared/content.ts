import type { Project } from './contracts'

/** Parse supported links, then construct canonical requests from the ID only. */
export function parseVideoId(value: string): string {
  let url: URL
  try { url = new URL(value) } catch { throw new Error('Enter a complete YouTube video link.') }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) {
    throw new Error('Use an HTTPS YouTube video link without credentials or a custom port.')
  }
  let id: string | null = null
  if (url.hostname === 'youtu.be') {
    if (/^\/[A-Za-z0-9_-]{11}\/?$/.test(url.pathname)) id = url.pathname.split('/')[1]
  } else if (['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(url.hostname)) {
    if (url.pathname === '/watch') id = url.searchParams.get('v')
    else {
      const match = url.pathname.match(/^\/(?:shorts|embed|live)\/([A-Za-z0-9_-]{11})\/?$/)
      id = match?.[1] ?? null
    }
  }
  if (!id || !/^[A-Za-z0-9_-]{11}$/.test(id)) throw new Error('Enter a supported individual YouTube video link.')
  return id
}

export function formatTime(seconds: number): string {
  const total = Math.floor(seconds)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor(total % 3600 / 60)
  const remainder = String(total % 60).padStart(2, '0')
  return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${remainder}` : `${minutes}:${remainder}`
}

export function toMarkdown(project: Project): string {
  const escape = (text: string) => text.replace(/([\\`*_{}\[\]<>#!|])/g, '\\$1')
  const lines = [`# ${escape(project.title)}`, '', 'Language: English', '']
  if (project.videoId) lines.push(`Source: https://www.youtube.com/watch?v=${project.videoId}`, '')
  if (project.kind === 'sample') lines.push('Demonstration content; not a transcript of an actual video.', '')
  for (const note of project.notes) {
    const time = formatTime(note.start)
    const marker = project.videoId ? `[${time}](https://www.youtube.com/watch?v=${project.videoId}&t=${Math.floor(note.start)}s)` : time
    lines.push(`## ${marker} — ${escape(note.heading)}`, '', escape(note.text), '')
  }
  return lines.join('\n')
}
