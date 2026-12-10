'use strict';
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('hd', {
  carregar: () => ipcRenderer.invoke('hd:carregar'),
  guardar: texto => ipcRenderer.invoke('hd:guardar', texto),
  info: () => ipcRenderer.invoke('hd:info'),
  pdf: (html, nome) => ipcRenderer.invoke('hd:pdf', html, nome),
  guardarComo: (conteudo, nome) => ipcRenderer.invoke('hd:guardarComo', conteudo, nome),
  abrirBackup: () => ipcRenderer.invoke('hd:abrirBackup'),
  abrirPasta: () => ipcRenderer.invoke('hd:abrirPasta'),
  apagarTudo: () => ipcRenderer.invoke('hd:apagarTudo'),
  actVerificar: () => ipcRenderer.invoke('hd:actVerificar'),
  actInstalar: () => ipcRenderer.invoke('hd:actInstalar'),
  arranqueOk: () => ipcRenderer.invoke('hd:arranqueOk'),
  reiniciar: () => ipcRenderer.invoke('hd:reiniciar'),
});
