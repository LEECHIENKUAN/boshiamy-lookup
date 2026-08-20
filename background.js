let DATA = null;

async function loadData() {
  if (DATA) return DATA;
  const res = await fetch(chrome.runtime.getURL('data.json'));
  DATA = await res.json();
  return DATA;
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'boshiamy-lookup',
    title: '查嘸蝦米拆碼：「%s」',
    contexts: ['selection'],
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== 'boshiamy-lookup' || !info.selectionText || !tab?.id) return;

  const data = await loadData();
  const seen = new Set();
  const results = [];
  for (const ch of Array.from(info.selectionText)) {
    if (ch.trim().length === 0 || seen.has(ch)) continue;
    seen.add(ch);
    results.push({ ch, codes: data[ch] || [] });
    if (results.length >= 40) break;
  }

  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: showOverlay,
      args: [results],
    });
  } catch (e) {
    // Restricted pages (chrome://, web store, PDF viewer) block injection.
    // Fall back to opening the popup pre-filled with the selection.
    await chrome.storage.local.set({ pendingQuery: info.selectionText.slice(0, 40) });
    try { await chrome.action.openPopup(); } catch (_) {}
  }
});

// Runs in the page context. Keep self-contained (no external refs).
function showOverlay(results) {
  const OLD = document.getElementById('boshiamy-overlay-host');
  if (OLD) OLD.remove();

  const host = document.createElement('div');
  host.id = 'boshiamy-overlay-host';
  host.style.cssText =
    'all:initial;position:fixed;top:16px;right:16px;z-index:2147483647;';
  const root = host.attachShadow({ mode: 'open' });

  const css = `
    :host{ all:initial; }
    .card{
      font-family:"PingFang TC","Noto Sans TC","Microsoft JhengHei",system-ui,sans-serif;
      width:300px;max-height:70vh;overflow:auto;
      background:#1b1e24;color:#e9ecf1;
      border:1px solid #39404c;border-radius:12px;
      box-shadow:0 12px 32px rgba(0,0,0,.5);
      padding:0;
    }
    .head{
      display:flex;align-items:center;justify-content:space-between;
      padding:10px 14px;border-bottom:1px solid #39404c;
      background:#242932;border-radius:12px 12px 0 0;
    }
    .head b{font-size:13px;font-weight:600;letter-spacing:.06em;color:#e9ecf1}
    .x{cursor:pointer;font-size:18px;color:#9aa3b2;line-height:1;border:none;background:none;padding:2px 4px}
    .x:hover{color:#e9ecf1}
    .body{padding:6px 12px 10px}
    .row{display:flex;align-items:center;gap:12px;padding:10px 4px;border-bottom:1px solid #39404c}
    .row:last-child{border-bottom:none}
    .glyph{font-size:30px;min-width:38px;text-align:center;color:#e9ecf1}
    .codes{display:flex;flex-direction:column;gap:7px;min-width:0}
    .line{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
    .tag{font-size:10px;letter-spacing:.05em;color:#e8b04b;background:#3a3320;border:1px solid #3a3320;border-radius:5px;padding:2px 6px}
    .tag.s{color:#9aa3b2;background:transparent;border-color:#39404c}
    .keys{display:flex;gap:4px;cursor:pointer;border-radius:6px;padding:2px}
    .keys:hover{background:#242932}
    .key{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:14px;font-weight:700;color:#23262c;background:#f2f0e9;border-radius:5px;padding:7px 8px;min-width:13px;text-align:center;box-shadow:0 1px 0 #c9c5b8,0 3px 4px rgba(0,0,0,.4)}
    .none{color:#9aa3b2;font-size:12px}
    .copied{color:#e8b04b;font-size:11px;margin-left:2px}
  `;

  const style = document.createElement('style');
  style.textContent = css;
  root.appendChild(style);

  const card = document.createElement('div');
  card.className = 'card';

  const head = document.createElement('div');
  head.className = 'head';
  const title = document.createElement('b');
  title.textContent = '嘸蝦米拆碼';
  const x = document.createElement('button');
  x.className = 'x';
  x.textContent = '×';
  x.addEventListener('click', () => host.remove());
  head.appendChild(title);
  head.appendChild(x);
  card.appendChild(head);

  const body = document.createElement('div');
  body.className = 'body';

  for (const { ch, codes } of results) {
    const row = document.createElement('div');
    row.className = 'row';

    const g = document.createElement('div');
    g.className = 'glyph';
    g.textContent = ch;
    row.appendChild(g);

    const cwrap = document.createElement('div');
    cwrap.className = 'codes';

    if (!codes || codes.length === 0) {
      const n = document.createElement('div');
      n.className = 'none';
      n.textContent = '查無拆碼';
      cwrap.appendChild(n);
    } else {
      const maxLen = codes[0].length;
      codes.forEach((code) => {
        const line = document.createElement('div');
        line.className = 'line';
        const tag = document.createElement('span');
        const full = code.length === maxLen;
        tag.className = 'tag' + (full ? '' : ' s');
        tag.textContent = full ? '全碼' : '簡碼';
        line.appendChild(tag);

        const keys = document.createElement('span');
        keys.className = 'keys';
        keys.title = '點一下複製 ' + code;
        for (const k of code) {
          const kk = document.createElement('span');
          kk.className = 'key';
          kk.textContent = k;
          keys.appendChild(kk);
        }
        keys.addEventListener('click', () => {
          navigator.clipboard.writeText(code).catch(() => {});
          const note = document.createElement('span');
          note.className = 'copied';
          note.textContent = '已複製';
          keys.after(note);
          setTimeout(() => note.remove(), 900);
        });
        line.appendChild(keys);
        cwrap.appendChild(line);
      });
    }

    row.appendChild(cwrap);
    body.appendChild(row);
  }

  card.appendChild(body);
  root.appendChild(card);
  document.body.appendChild(host);

  const onKey = (e) => {
    if (e.key === 'Escape') { host.remove(); document.removeEventListener('keydown', onKey); }
  };
  document.addEventListener('keydown', onKey);
  setTimeout(() => {
    const off = (e) => {
      if (!host.contains(e.target)) { host.remove(); document.removeEventListener('mousedown', off); }
    };
    document.addEventListener('mousedown', off);
  }, 0);
}
