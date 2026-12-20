// Stops the whole page zooming by accident on iPhone and iPad (a double tap on a button, or a pinch on a list).
// iOS Safari ignores user-scalable=no, so: CSS touch-action: manipulation (style.css) ends double-tap zoom, and
// cancelling Safari's own gesture events here ends pinch zoom. The map and the Map editor pinch-zoom with their
// own code from touch/pointer events, which these don't touch, so they still zoom.
export function init() {
  const stop = e => e.preventDefault();
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, stop, { passive: false }));
}
