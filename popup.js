let DATA = null;

const q = document.getElementById('q');
const out = document.getElementById('out');
const clearBtn = document.getElementById('clear');

async function loadData() {
  if (DATA) return DATA;
  const res = await fetch(chrome.runtime.getURL('data.json'));
  DATA = await res.json();
  return DATA;
}

// Split a string into individual characters (surrogate-pair aware).
function chars(str) {
  return Array.from(str).filter((c) => c.trim().length > 0);
}

function makeKeys(code, onCopy) {
  const wrap = document.createElement('span');
  wrap.className = 'keys';
  wrap.title = '點一下複製 ' + code;
  for (const ch of code) {
    const k = document.createElement('span');
    k.className = 'key';
    k.textContent = ch;
    wrap.appendChild(k);
  }
  wrap.addEventListener('click', () => onCopy(code, wrap));
  return wrap;
}

function copyCode(code, el) {
  navigator.clipboard.writeText(code).then(() => {
    el.classList.add('copied');
    setTimeout(() => el.classList.remove('copied'), 900);
  }).catch(() => {});
}

function render(text) {
  out.innerHTML = '';
  const list = chars(text);

  if (list.length === 0) {
    const p = document.createElement('p');
    p.className = 'hint';
    p.innerHTML = '在上面輸入中文字，下面會顯示每個字的嘸蝦米拆碼。<br>點一下拆碼即可複製。';
    out.appendChild(p);
    return;
  }

  const seen = new Set();
  for (const ch of list) {
    if (seen.has(ch)) continue;   // de-duplicate repeated characters
    seen.add(ch);

    const row = document.createElement('div');
    row.className = 'row';

    const glyph = document.createElement('div');
    glyph.className = 'glyph';
    glyph.textContent = ch;
    row.appendChild(glyph);

    const codes = document.createElement('div');
    codes.className = 'codes';

    const found = DATA[ch];
    if (!found || found.length === 0) {
      const none = document.createElement('div');
      none.className = 'nocode';
      none.textContent = '查無拆碼';
      codes.appendChild(none);
    } else {
      const maxLen = found[0].length; // list is sorted longest-first
      found.forEach((code) => {
        const line = document.createElement('div');
        line.className = 'codeline';

        const tag = document.createElement('span');
        const isFull = code.length === maxLen;
        tag.className = 'tag' + (isFull ? '' : ' short');
        tag.textContent = isFull ? '全碼' : '簡碼';
        line.appendChild(tag);

        line.appendChild(makeKeys(code, copyCode));
        codes.appendChild(line);
      });
    }

    row.appendChild(codes);
    out.appendChild(row);
  }
}

q.addEventListener('input', () => {
  document.body.classList.toggle('has-text', q.value.length > 0);
  render(q.value);
});

clearBtn.addEventListener('click', () => {
  q.value = '';
  document.body.classList.remove('has-text');
  render('');
  q.focus();
});

(async () => {
  await loadData();
  q.focus();
  // If launched with a pending selection (from context menu fallback), prefill.
  const { pendingQuery } = await chrome.storage.local.get('pendingQuery');
  if (pendingQuery) {
    q.value = pendingQuery;
    document.body.classList.add('has-text');
    render(pendingQuery);
    chrome.storage.local.remove('pendingQuery');
  }
})();
