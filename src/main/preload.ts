// Preload script for Electron
// This file runs in the renderer process before the web page is loaded
// It has access to both DOM APIs and Node.js APIs

window.addEventListener('DOMContentLoaded', () => {
  console.log('Preload script loaded');
});
