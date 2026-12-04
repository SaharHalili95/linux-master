/* global closePop */
// Runs only inside the iPhone and Android apps; the website never loads this file.
(() => {
  const cap = window.Capacitor;
  if (!cap?.isNativePlatform?.()) return;
  const { App, Filesystem, Share } = cap.Plugins;
  const $ = id => document.getElementById(id);
  const shown = id => !!$(id) && !$(id).hidden;

  // The phone's own share sheet, for the backup file and the question reports. A WebView cannot share files, and
  // a closed sheet must end like a cancelled Web Share, or the backup would fall back to a download that goes nowhere.
  async function share({ title, text, files = [] } = {}) {
    try {
      const uris = [];
      for (const file of files) uris.push((await Filesystem.writeFile({ path: file.name, data: await file.text(), directory: 'CACHE', encoding: 'utf8' })).uri);
      await Share.share({ title, text, ...(uris.length ? { files: uris } : {}) });
    } catch (err) {
      throw /cancel/i.test(err?.message || '') ? new DOMException('Share canceled', 'AbortError') : err;
    }
  }
  Object.defineProperty(navigator, 'share', { value: share, configurable: true });
  Object.defineProperty(navigator, 'canShare', { value: data => !!(data && (data.files?.length || data.text || data.url)), configurable: true });

  // Android's back button closes whatever is on top, as that screen's own button would, and leaves the app last.
  const layers = [
    [() => shown('editor'), () => $('edCancel').click()],
    [() => shown('trackSheet'), () => $('trackClose').click()],
    [() => shown('livesSheet'), () => $('livesClose').click()],
    [() => !!$('pop'), () => closePop()],
    [() => shown('streakScreen'), () => $('streakBtn').click()],
    [() => shown('end'), () => (shown('endAlt') ? $('endAlt') : $('endBtn')).click()],
    [() => shown('lesson'), () => $('quitBtn').click()],
    [() => !$('learn').classList.contains('active'), () => document.querySelector('.tabbar button[data-tab="learn"]').click()],
  ];
  App.addListener('backButton', () => {
    if (!$('learn')) return location.assign('./');
    const layer = layers.find(([open]) => open());
    if (layer) layer[1](); else App.minimizeApp();
  });
})();
