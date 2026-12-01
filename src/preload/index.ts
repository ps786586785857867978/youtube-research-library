import { contextBridge, ipcRenderer } from 'electron'
import { ipcChannels } from '../shared/channels'
import type { DesktopAPI } from '../shared/contracts'

const api: DesktopAPI = {
  load: () => ipcRenderer.invoke(ipcChannels.load),
  create: input => ipcRenderer.invoke(ipcChannels.create, input),
  save: input => ipcRenderer.invoke(ipcChannels.save, input),
  openSource: id => ipcRenderer.invoke(ipcChannels.openSource, id),
  export: id => ipcRenderer.invoke(ipcChannels.export, id),
  copy: notes => ipcRenderer.invoke(ipcChannels.copy, notes),
  setDirty: dirty => ipcRenderer.invoke(ipcChannels.dirty, dirty)
}
contextBridge.exposeInMainWorld('research', Object.freeze(api))
