import { app, BrowserWindow, clipboard, dialog, ipcMain, Menu, net, protocol, session, shell, type IpcMainInvokeEvent } from 'electron'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { writeFile } from 'node:fs/promises'
import { z } from 'zod'
import { ipcChannels, createProjectSchema, saveNotesSchema, noteSchema, idSchema, type Result } from '../shared/contracts'
import { formatTime, toMarkdown } from '../shared/content'
import { assetPath, isTrustedFrame, productionCSP } from './security'
import { LibraryStore } from './store'

const here = path.dirname(fileURLToPath(import.meta.url))
protocol.registerSchemesAsPrivileged([{ scheme: 'research', privileges: { standard: true, secure: true, supportFetchAPI: true } }])
app.setName('YouTube Research Library')
// Test profiles are supported only in development; packaged apps use standard macOS app storage.
if (!app.isPackaged && process.env.RESEARCH_TEST_USER_DATA) app.setPath('userData', path.resolve(process.env.RESEARCH_TEST_USER_DATA))
const developmentURL = !app.isPackaged ? process.env.ELECTRON_RENDERER_URL : undefined
let window: BrowserWindow | null = null
let dirty = false
const lock = app.requestSingleInstanceLock()
if (!lock) app.quit()
else {
  app.on('second-instance', () => { if (window?.isMinimized()) window.restore(); window?.focus() })
  void app.whenReady().then(start)
}

async function start(): Promise<void> {
  if (developmentURL && !isTrustedFrame(developmentURL, developmentURL)) throw new Error('Only a loopback development server is allowed.')
  const store = new LibraryStore(path.join(app.getPath('userData'), 'drafts'))
  const renderer = path.resolve(here, '../renderer')
  protocol.handle('research', async request => {
    try {
      if (request.method !== 'GET') return new Response('Method not allowed', { status: 405 })
      const response = await net.fetch(pathToFileURL(assetPath(renderer, request.url)).toString())
      const headers = new Headers(response.headers)
      headers.set('Content-Security-Policy', productionCSP)
      headers.set('X-Content-Type-Options', 'nosniff')
      return new Response(response.body, { status: response.status, headers })
    } catch { return new Response('Resource unavailable', { status: 404 }) }
  })
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false))
  session.defaultSession.setPermissionCheckHandler(() => false)
  if (developmentURL) {
    const origin = new URL(developmentURL).origin
    session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
      callback({ responseHeaders: { ...details.responseHeaders, 'Content-Security-Policy': [
        `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' ${origin.replace('http:', 'ws:')}; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'`
      ] } })
    })
  }

  function trusted(event: IpcMainInvokeEvent): void {
    if (!window || event.sender !== window.webContents || event.senderFrame !== window.webContents.mainFrame ||
      !isTrustedFrame(event.senderFrame.url, developmentURL)) throw new Error('Request denied.')
  }
  function handle<T>(channel: string, action: (input: unknown) => Promise<T>): void {
    ipcMain.handle(channel, async (event, input): Promise<Result<T>> => {
      try { trusted(event); return { ok: true, value: await action(input) } }
      catch (error) {
        if (error instanceof z.ZodError) return { ok: false, error: 'The request contains invalid data.' }
        // Filesystem errors can include private paths. Only expose our controlled messages.
        const message = error instanceof Error && !('code' in error) ? error.message : 'The operation could not be completed. Your saved work has been preserved.'
        return { ok: false, error: message }
      }
    })
  }
  handle(ipcChannels.load, async input => { z.undefined().parse(input); return store.load() })
  handle(ipcChannels.create, async input => store.create(createProjectSchema.parse(input)))
  handle(ipcChannels.save, async input => {
    const result = await store.save(saveNotesSchema.parse(input)); dirty = false; return result
  })
  handle(ipcChannels.dirty, async input => { dirty = z.boolean().parse(input) })
  handle(ipcChannels.copy, async input => {
    const notes = z.array(noteSchema).max(100).parse(input)
    const text = notes.map(note => `${formatTime(note.start)} — ${note.heading}\n${note.text}`).join('\n\n')
    clipboard.writeText(text)
  })
  handle(ipcChannels.openSource, async input => {
    const id = idSchema.parse(input)
    const project = (await store.load()).projects.find(item => item.id === id)
    if (!project?.videoId) throw new Error('This demonstration project has no video source.')
    await shell.openExternal(`https://www.youtube.com/watch?v=${project.videoId}`)
  })
  handle(ipcChannels.export, async input => {
    const id = idSchema.parse(input)
    const project = (await store.load()).projects.find(item => item.id === id)
    if (!project || !window) throw new Error('Project not found.')
    const { canceled, filePath } = await dialog.showSaveDialog(window, {
      title: 'Export speaking notes', defaultPath: 'research-notes.md',
      filters: [{ name: 'Markdown', extensions: ['md'] }], properties: ['showOverwriteConfirmation']
    })
    if (canceled || !filePath) return false
    await writeFile(filePath, toMarkdown(project), { mode: 0o600 })
    return true
  })
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: app.name, submenu: [{ role: 'about' }, { type: 'separator' }, { role: 'hide' }, { role: 'hideOthers' }, { role: 'unhide' }, { type: 'separator' }, { role: 'quit' }] },
    { label: 'Edit', submenu: [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
    { label: 'Window', submenu: [{ role: 'close' }, { role: 'minimize' }, { role: 'zoom' }, { role: 'front' }] }
  ]))
  function createWindow(): void {
    window = new BrowserWindow({
      width: 1380, height: 900, minWidth: 1050, minHeight: 700,
      title: app.name, backgroundColor: '#f7f6f2', show: false,
      webPreferences: { preload: path.join(here, '../preload/index.cjs'), sandbox: true, contextIsolation: true, nodeIntegration: false, webviewTag: false, spellcheck: true }
    })
    window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    window.webContents.on('will-navigate', (event, url) => { if (!isTrustedFrame(url, developmentURL)) event.preventDefault() })
    window.webContents.on('will-attach-webview', event => event.preventDefault())
    window.on('close', event => {
      if (dirty && window) {
        const decision = dialog.showMessageBoxSync(window, { type: 'question', buttons: ['Keep editing', 'Discard changes'], defaultId: 0, cancelId: 0, message: 'You have unsaved notes.', detail: 'Save your changes before closing to keep them in your local library.' })
        if (decision === 0) event.preventDefault()
        else dirty = false
      }
    })
    window.on('closed', () => { window = null })
    window.once('ready-to-show', () => window?.show())
    void window.loadURL(developmentURL ?? 'research://app/index.html')
  }
  createWindow()
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow() })
}

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
