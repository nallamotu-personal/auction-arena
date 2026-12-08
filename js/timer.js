// The auctioneer's clock. Browsers slow page timers to once a second (or once a minute) when a tab
// is in the background, which used to freeze the room if the host switched tabs. Timers inside a
// Web Worker keep their pace, so the host loop runs on one when the browser allows it.
export function steadyInterval(fn, ms) {
  try {
    const url = URL.createObjectURL(new Blob([`setInterval(() => postMessage(0), ${ms});`], { type: 'text/javascript' }));
    const w = new Worker(url); w.onmessage = () => fn();
    return () => { w.terminate(); URL.revokeObjectURL(url); };
  } catch { const id = setInterval(fn, ms); return () => clearInterval(id); }
}
