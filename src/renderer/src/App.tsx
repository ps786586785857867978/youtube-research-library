import { useEffect, useRef, useState } from 'react'
import type { Library, Note, Project, Result } from '../../shared/contracts'
import { formatTime } from '../../shared/content'

type Screen = 'library' | 'workspace' | 'settings'
type IconName = 'library' | 'settings' | 'arrow' | 'plus' | 'play' | 'export' | 'check' | 'link'
function Icon({ name }: { name: IconName }) {
  const paths: Record<IconName, string> = {
    library: 'M4 5h4v15H4z M11 5h4v15h-4z M18 4l4 15',
    settings: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M5 19l2-2 M17 7l2-2',
    arrow: 'M5 12h14 M14 7l5 5-5 5', plus: 'M12 5v14 M5 12h14',
    play: 'M9 5l11 7-11 7z', export: 'M12 15V3 M7 8l5-5 5 5 M4 14v6h16v-6',
    check: 'M5 12l4 4L19 6', link: 'M9 15l6-6 M8 9l-3 3a4 4 0 0 0 6 6l3-3 M10 9l3-3a4 4 0 0 1 6 6l-3 3'
  }
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>
}

export function App() {
  const [library, setLibrary] = useState<Library | null>(null)
  const [activeId, setActiveId] = useState<string>('')
  const [screen, setScreen] = useState<Screen>('library')
  const [notes, setNotes] = useState<Note[]>([])
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const modal = useRef<HTMLDialogElement>(null)
  const active = library?.projects.find(project => project.id === activeId)

  function failure<T>(result: Result<T>): result is { ok: false; error: string } {
    if (!result.ok) { setError(result.error); return true }
    return false
  }
  useEffect(() => {
    let mounted = true
    void window.research.load().then(result => {
      if (!mounted) return
      if (result.ok) setLibrary(result.value)
      else setError(result.error)
    }).catch(() => { if (mounted) setError('The desktop connection is unavailable. Reopen the application.') })
    return () => { mounted = false }
  }, [])
  useEffect(() => { void window.research.setDirty(dirty) }, [dirty])

  async function save(): Promise<boolean> {
    if (!active || busy) return false
    if (!dirty) return true
    setBusy(true); setError('')
    try {
      const result = await window.research.save({ projectId: active.id, expectedRevision: active.revision, notes })
      if (failure(result)) return false
      setLibrary(result.value); setDirty(false); setMessage('Notes saved on this Mac.')
      return true
    } finally { setBusy(false) }
  }
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.metaKey && event.key.toLowerCase() === 's') { event.preventDefault(); void save() }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  })

  function canLeave(): boolean {
    return !busy && (!dirty || window.confirm('Discard the unsaved changes to this project?'))
  }
  function navigate(next: Screen) {
    if (!canLeave()) return
    setDirty(false); setScreen(next); setError(''); setMessage('')
  }
  function openProject(project: Project) {
    if (!canLeave()) return
    setActiveId(project.id); setNotes(structuredClone(project.notes)); setDirty(false)
    setScreen('workspace'); setError(''); setMessage('')
  }
  function editNote(id: string, field: 'heading' | 'text', value: string) {
    setNotes(current => current.map(note => note.id === id ? { ...note, [field]: value } : note))
    setDirty(true); setMessage('')
  }
  async function addProject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    setBusy(true); setError('')
    try {
      const result = await window.research.create({ title: String(data.get('title')), url: String(data.get('url')) })
      if (failure(result)) return
      setLibrary(result.value); setActiveId(result.value.projects[0].id)
      setNotes(result.value.projects[0].notes); setDirty(false); setScreen('workspace')
      modal.current?.close(); form.reset(); setMessage('Source saved locally. Transcription is not connected yet.')
    } finally { setBusy(false) }
  }
  async function exportNotes() {
    if (!active) return
    if (dirty && !await save()) return
    const result = await window.research.export(active.id)
    if (!failure(result) && result.value) setMessage('Speaking notes exported.')
  }
  async function copyNotes() {
    if (busy) return
    try { const result = await window.research.copy(notes); if (!failure(result)) setMessage('Notes copied to clipboard.') }
    catch { setError('Clipboard access is unavailable. You can export the notes instead.') }
  }
  const projects = library?.projects.filter(project => project.title.toLowerCase().includes(search.toLowerCase())) ?? []

  return <div className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="#" onClick={event => { event.preventDefault(); navigate('library') }} aria-label="Research Library home">
        <span className="brand-icon"><Icon name="play" /></span><span>Research<br /><strong>Library</strong></span>
      </a>
      <span className="sidebar-label">YOUR WORKSPACE</span>
      <nav aria-label="Main navigation">
        <button className={screen !== 'settings' ? 'nav-item selected' : 'nav-item'} onClick={() => navigate('library')}><Icon name="library" /> Library <span className="count">{library?.projects.length ?? 0}</span></button>
        <button className={screen === 'settings' ? 'nav-item selected' : 'nav-item'} onClick={() => navigate('settings')}><Icon name="settings" /> Preferences</button>
      </nav>
      <div className="sidebar-note"><span className="status-dot" /> A little more understanding.<p>Keep the ideas.<br />Keep where they came from.</p></div>
      <div className="sidebar-bottom"><span className="local-badge"><span className="status-dot" /> Local workspace</span><p>English · Free to use</p><span className="version">FOUNDATION · 0.1.0</span></div>
    </aside>
    <main>
      <header className="topbar"><div className="breadcrumb"><span>Workspace</span><span>/</span><strong>{screen === 'settings' ? 'Preferences' : screen === 'workspace' ? 'Speaking notes' : 'Library'}</strong></div><span className="environment"><span className="status-dot" /> On your Mac</span></header>
      {error && <div className="notice error" role="alert">{error}</div>}
      {message && <div className="notice success" role="status">{message}</div>}
      {!library && !error && <div className="loading" role="status">Opening your library…</div>}
      {screen === 'library' && library && <section className="library-page">
        <div className="page-eyebrow">A HOME FOR WHAT YOU LEARN</div>
        <div className="page-heading"><div><h1>Your next idea<br /><em>starts here.</em></h1><p>Turn watching into understanding.<br />Keep your sources and speaking notes together.</p></div><button className="button primary" onClick={() => { setError(''); modal.current?.showModal() }}><Icon name="plus" /> Add a video</button></div>
        <div className="library-toolbar"><h2>Your library <span>{library.projects.length}</span></h2><label className="search"><span className="sr-only">Search projects</span><input type="search" placeholder="Find a project…" value={search} onChange={event => setSearch(event.target.value)} /></label></div>
        <div className="project-grid">{projects.map(project => <button className="project-card" key={project.id} onClick={() => openProject(project)}>
          <div className={`project-cover ${project.kind}`}><span className="cover-mark"><Icon name={project.kind === 'sample' ? 'library' : 'play'} /></span><span className="cover-label">{project.kind === 'sample' ? 'MAKE YOURSELF AT HOME' : 'A NEW PERSPECTIVE'}</span><span className="cover-number">{project.kind === 'sample' ? '01' : 'YT'}</span></div>
          <div className="project-card-body"><span className="project-tag">{project.kind === 'sample' ? 'Sample project' : 'Source added'} <span>·</span> English</span><h3>{project.title}</h3><div className="project-meta"><span>{project.notes.length} note{project.notes.length === 1 ? '' : 's'} · Saved locally</span><Icon name="arrow" /></div></div>
        </button>)}</div>
        {projects.length === 0 && <div className="empty-state">No projects match your search.</div>}
        <div className="foundation-note"><Icon name="link" /><div><strong>A foundation for connected research.</strong><p>You can add sources, edit notes, save locally, and export. Video transcription, AI generation, and cloud sync are the next integrations.</p></div></div>
      </section>}
      {screen === 'workspace' && active && <section className="workspace-page">
        <div className="workspace-heading"><div><button className="back-link" onClick={() => navigate('library')}>← Back to library</button><h1>{active.title}</h1><div className="workspace-meta">English <span>·</span> {active.kind === 'sample' ? 'Demonstration content' : 'YouTube source'} <span>·</span> <span className={dirty ? 'unsaved' : ''}>{dirty ? 'Unsaved changes' : 'Saved on this Mac'}</span></div></div><button className="button primary" disabled={!dirty || busy} onClick={() => void save()}><Icon name="check" /> {busy ? 'Saving…' : 'Save notes'} <kbd>⌘S</kbd></button></div>
        <div className="workspace-columns">
          <section className="source-panel" aria-labelledby="source-title"><div className="panel-heading"><h2 id="source-title">Original source</h2><span className="small-label">EN</span></div>
            <div className="source-preview"><div className="source-play"><Icon name="play" /></div><strong>{active.kind === 'sample' ? 'Every idea has a starting point.' : 'Your source, kept close.'}</strong><p>{active.kind === 'sample' ? 'This sample demonstrates the workspace. Its text is not taken from a real video.' : 'Your video opens in your browser. Embedded playback will follow in the next stage.'}</p>{active.videoId && <button className="button secondary" onClick={() => void window.research.openSource(active.id).then(result => { failure(result) })}>Open on YouTube <Icon name="arrow" /></button>}</div>
            <div className="panel-heading transcript-heading"><h2>Transcript</h2><span className="small-label">{active.kind === 'sample' ? 'SAMPLE' : 'NOT PROCESSED'}</span></div>
            {active.transcript.length ? <div className="transcript">{active.transcript.map(segment => <div className="transcript-segment" key={segment.id}><span>{formatTime(segment.start)}</span><p>{segment.text}</p></div>)}</div> : <div className="transcript-empty">Your English transcript will appear here once local transcription is connected. You can already write and save notes.</div>}
          </section>
          <section className="notes-panel" aria-labelledby="notes-title"><div className="notes-toolbar"><div><span className="page-eyebrow">MAKE IT YOUR OWN</span><h2 id="notes-title">Speaking notes</h2></div><div className="toolbar-actions"><button className="button text" disabled={busy} onClick={() => void copyNotes()}>Copy</button><button className="button secondary compact" disabled={busy} onClick={() => void exportNotes()}><Icon name="export" /> Export</button></div></div>
            <p className="editor-intro">Clear prompts. Important ideas. Room for your own words.</p>
            <div className="notes-editor">{notes.map((note, i) => <article className="note-block" key={note.id}><div className="note-marker"><span className="note-number">{String(i + 1).padStart(2, '0')}</span><span className="timestamp">{formatTime(note.start)}</span></div><div className="note-content"><label><span className="sr-only">Note {i + 1} heading</span><input className="note-heading" maxLength={160} value={note.heading} disabled={busy} onChange={event => editNote(note.id, 'heading', event.target.value)} /></label><label><span className="sr-only">Note {i + 1} text</span><textarea rows={3} maxLength={10000} placeholder="Write the idea in your own words…" value={note.text} disabled={busy} onChange={event => editNote(note.id, 'text', event.target.value)} /></label></div></article>)}</div>
            <div className="editor-footer"><span className="status-dot" /> {dirty ? 'Changes will be kept when you save.' : 'Your notes stay on this Mac. Cloud sync is not connected.'}</div>
          </section>
        </div>
      </section>}
      {screen === 'settings' && <section className="settings-page"><span className="page-eyebrow">YOUR WORKSPACE, YOUR WAY</span><h1>Preferences</h1><p className="page-description">A clear view of what is ready and what comes next.</p><div className="settings-list">
        <div className="setting-row"><div><h2>Language</h2><p>English audio, transcripts, and speaking notes.</p></div><span className="pill">English</span></div>
        <div className="setting-row"><div><h2>Local workspace</h2><p>Notes are saved in this app’s private Application Support folder.</p></div><span className="pill ready">Available</span></div>
        <div className="setting-row"><div><h2>Supabase</h2><p>Cloud authentication and synchronization need a configured project and verified access policies.</p></div><span className="pill">Not connected</span></div>
        <div className="setting-row"><div><h2>English transcription</h2><p>Evaluating Whisper through Transformers.js. No models have been downloaded.</p></div><span className="pill">Under evaluation</span></div>
        <div className="setting-row"><div><h2>Speaking-note generation</h2><p>Local models from Hugging Face are being evaluated for accuracy and performance.</p></div><span className="pill">Under evaluation</span></div>
        <div className="setting-row"><div><h2>Cost</h2><p>No paid APIs, subscriptions, or model downloads are triggered by this foundation.</p></div><span className="pill ready">Free</span></div>
      </div></section>}
    </main>
    <dialog ref={modal} className="import-dialog" onCancel={() => { if (busy) return; setError('') }}><form onSubmit={event => void addProject(event)}><span className="page-eyebrow">ONE SOURCE, NEW POSSIBILITIES</span><h2>Add a video</h2><p>Save an English-language YouTube source to your library. Automatic processing is not connected yet.</p><label>Project title<input name="title" required maxLength={160} placeholder="What are you researching?" autoFocus /></label><label>YouTube link<input name="url" type="url" required maxLength={2048} placeholder="https://www.youtube.com/watch?v=…" /></label>{error && <p className="form-error" role="alert">{error}</p>}<div className="dialog-actions"><button type="button" className="button secondary" disabled={busy} onClick={() => { modal.current?.close(); setError('') }}>Cancel</button><button className="button primary" disabled={busy}>{busy ? 'Adding…' : 'Add source'}<Icon name="plus" /></button></div></form></dialog>
  </div>
}
