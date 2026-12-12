/*!
 * Fizz Studio Desktop — the bridge between the pages and the computer.
 * Pages only get these few safe functions (no direct file or Node access).
 */
'use strict';
const { contextBridge, ipcRenderer } = require('electron');
const call = (ch, ...a) => ipcRenderer.invoke(ch, ...a);
let settings = {};
try { settings = ipcRenderer.sendSync('settings:get') || {}; } catch (e) { /* */ }
contextBridge.exposeInMainWorld('fizzNative', {
  isDesktop: true,
  platform: process.platform,
  settings: () => Object.assign({}, settings),
  setSettings: async patch => { settings = await call('settings:set', patch); return Object.assign({}, settings); },
  info: () => call('app:info'),
  listProjects: () => call('projects:list'),
  createProject: o => call('projects:create', o),
  openProject: f => call('projects:open', f),
  addProject: () => call('projects:add'),
  forgetProject: f => call('projects:forget', f),
  revealProject: f => call('projects:reveal', f),
  trashProject: f => call('projects:trash', f),
  renameProject: (f, n) => call('projects:rename', f, n),
  readProject: f => call('project:read', f),
  writeProject: (f, text, name) => call('project:write', f, text, name),
  writeThumb: (f, url) => call('project:thumb', f, url),
  saveAsNew: name => call('project:saveAsNew', name),
  openHub: () => call('hub:open'),
  pickFolder: () => call('pick:folder'),
  openExternal: url => call('open:external', url),
  openPage: rel => call('open:page', rel),
  relaunch: () => call('app:relaunch'),
  playGame: (html, name) => call('game:play', html, name),
  exportApp: o => call('game:exportApp', o),
  revealExport: f => call('game:revealExport', f),
  espConnect: (host, port) => call('esp:connect', host, port),
  espSend: line => call('esp:send', line),
  espClose: () => call('esp:close'),
  onEspLine: fn => { const h = (e, d) => fn(d); ipcRenderer.on('esp-line', h); return () => ipcRenderer.removeListener('esp-line', h); },
  onExportProgress: fn => { const h = (e, d) => fn(d); ipcRenderer.on('export-progress', h); return () => ipcRenderer.removeListener('export-progress', h); },
  setTitle: t => ipcRenderer.send('win:title', t),
  onProjectsChanged: fn => ipcRenderer.on('projects-changed', () => fn()),
  onFlush: fn => ipcRenderer.on('flush', async () => { try { await fn(); } catch (e) { /* */ } ipcRenderer.send('flushed'); })
});
