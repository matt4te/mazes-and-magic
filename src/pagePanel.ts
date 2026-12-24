// A panel made of real page elements, over the game, because phones only offer copy and paste on those.
const BUTTON = 'flex:1;padding:14px 8px;font:bold 17px sans-serif;color:#e9d8ff;background:#2a2140;border:2px solid #9a78dc;border-radius:4px';
const BOX = 'box-sizing:border-box;width:100%;height:84px;padding:8px;font:16px monospace;color:#e9d8ff;background:#0b0813;border:2px solid #6a5c8c;border-radius:4px;resize:none;word-break:break-all;-webkit-user-select:text;user-select:text'; // under 16px, iPhones zoom in on it

export function pagePanel(title: string) {
  const shade = document.createElement('div');
  shade.style.cssText = 'position:fixed;inset:0;z-index:2;display:flex;align-items:center;justify-content:center;background:rgba(7,5,13,.88);touch-action:auto';
  const panel = document.createElement('div');
  panel.style.cssText = 'box-sizing:border-box;width:min(92vw,430px);max-height:94vh;overflow:auto;padding:18px;background:#1d1630;border:3px solid #d9a94a;border-radius:6px;font:16px/1.4 sans-serif;color:#cbbbe8';
  shade.append(panel);

  const add = <K extends keyof HTMLElementTagNameMap>(tag: K, css: string, text = '', to: HTMLElement = panel) => {
    const el = document.createElement(tag);
    el.style.cssText = css;
    el.textContent = text;
    to.append(el);
    return el;
  };
  const row = () => add('div', 'display:flex;gap:10px;margin-top:10px');
  const button = (label: string, to: HTMLElement) => add('button', BUTTON, label, to);
  const box = () => add('textarea', BOX);
  add('div', 'font:bold 24px sans-serif;color:#ffd166;margin-bottom:6px', title);

  /** A box with this text in it, and a button that copies it. */
  const copyBox = (text: string, label: string) => {
    const mine = box();
    mine.readOnly = true;
    mine.value = text;
    const copy = button(label, row());
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(mine.value);
        copy.textContent = 'Copied!';
      } catch {
        mine.select();
        copy.textContent = document.execCommand('copy') ? 'Copied!' : 'Press and hold the text to copy it';
      }
    };
  };
  return { add, row, button, box, copyBox, open: () => document.body.append(shade), close: () => shade.remove() };
}
