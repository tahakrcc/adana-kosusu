// Read the existing credential before making any requests or downloading the 3D scene.
const storeKey = 'adana.player';
const switchKey = 'adana.connecting';
const instagram = /Instagram/i.test(navigator.userAgent);
const appleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let storageReady = false;
try {
  localStorage.setItem('adana.check', '1');
  storageReady = localStorage.getItem('adana.check') === '1';
  localStorage.removeItem('adana.check');
} catch {}
const gameStorage = {
  getItem(k) {
    try { return localStorage.getItem(k); } catch { return null; }
  },
  setItem(k, v) {
    try { localStorage.setItem(k, v); } catch { return false; }
    return this.getItem(k) === v;
  },
};
let installPrompt;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installPrompt = e;
});
const isInstalled = () => navigator.standalone || matchMedia('(display-mode: standalone)').matches;
