import path from 'node:path'

export function isTrustedFrame(url: string, developmentURL?: string): boolean {
  try {
    const candidate = new URL(url)
    if (developmentURL) {
      const development = new URL(developmentURL)
      return development.protocol === 'http:' && development.hostname === '127.0.0.1' &&
        candidate.origin === development.origin && !candidate.username && !candidate.password
    }
    return candidate.protocol === 'research:' && candidate.hostname === 'app' &&
      !candidate.username && !candidate.password && !candidate.port && candidate.pathname === '/index.html'
  } catch { return false }
}

export function assetPath(root: string, requestURL: string): string {
  const url = new URL(requestURL)
  if (url.protocol !== 'research:' || url.hostname !== 'app' || url.username || url.password || url.port || url.search) {
    throw new Error('Invalid application resource.')
  }
  const decoded = decodeURIComponent(url.pathname)
  if (decoded.includes('\0') || decoded.includes('\\') || decoded.split('/').includes('..')) {
    throw new Error('Invalid application resource.')
  }
  const resolved = path.resolve(root, `.${decoded}`)
  const relative = path.relative(root, resolved)
  if (relative.startsWith('..') || path.isAbsolute(relative) || !/\.(html|js|css|svg|png)$/.test(relative)) {
    throw new Error('Invalid application resource.')
  }
  return resolved
}

export const productionCSP = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'"
