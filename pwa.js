// Home Quests: the installable app (platform 2.11, docs/plans/20-installable-app.md). Behind flag('installable').
// Registers sw.js after sign-in; with the switch off, removes any worker already installed and its caches.
// The Profile card on the Me tab offers "Install" when the browser does, or says how on an iPhone.
import { $ } from './util.js';
import { feature, flag, lab, onRender } from './core.js';

let offer = null, // the browser's install prompt, kept until she taps the button
  state = ''; // '', 'on' (registered) or 'off' (removed)
const standalone = () => matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
const ios = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

function sync() {
  if (!('serviceWorker' in navigator) || lab || window.WORLD_TRY) return;
  const want = flag('installable') ? 'on' : 'off';
  if (want === state) return;
  state = want;
  if (want === 'on') {
    navigator.serviceWorker.register('sw.js').catch(e => console.warn('Service worker not registered', e));
    return;
  }
  navigator.serviceWorker
    .getRegistrations()
    .then(rs => Promise.all(rs.map(r => r.unregister())))
    .then(() => (window.caches ? caches.keys() : []))
    .then(keys => Promise.all(keys.filter(k => k.startsWith('hq-')).map(k => caches.delete(k))))
    .catch(() => {});
}
function installLine() {
  const box = $('pwaBox');
  if (!box) return;
  const show = flag('installable') && !standalone() && (offer || ios());
  box.hidden = !show;
  if (!show) return;
  box.innerHTML = offer
    ? '<button type="button" class="ghost" id="pwaInstall">Install Home Quests on this device</button>'
    : '<p class="sub">To keep Home Quests on your home screen: tap Share, then <b>Add to Home Screen</b>.</p>';
}

export function init() {
  feature('installable', 'Installable app: works offline and installs on a phone (docs/plans/20-installable-app.md)');
  addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    offer = e;
    installLine();
  });
  addEventListener('appinstalled', () => {
    offer = null;
    installLine();
  });
  onRender(sync);
  onRender(installLine, { view: 'character' });
  document.addEventListener('click', e => {
    if (!e.target.closest('#pwaInstall') || !offer) return;
    offer.prompt();
    offer.userChoice.finally(() => {
      offer = null;
      installLine();
    });
  });
}
