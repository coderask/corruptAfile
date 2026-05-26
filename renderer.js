const dropEl = document.getElementById('drop');
const statusEl = document.getElementById('status');
const sevWrap = document.getElementById('severity');
const browseBtn = document.getElementById('browse');

let severity = 'medium';

sevWrap.addEventListener('click', (e) => {
  const btn = e.target.closest('.sev-btn');
  if (!btn) return;
  for (const b of sevWrap.querySelectorAll('.sev-btn')) b.classList.remove('active');
  btn.classList.add('active');
  severity = btn.dataset.sev;
});

function setStatus(msg, kind) {
  statusEl.className = 'status' + (kind ? ' ' + kind : '');
  statusEl.innerHTML = msg;
}

async function corrupt(filePath) {
  if (!filePath) {
    setStatus('No file selected.', 'err');
    return;
  }
  if (!filePath.toLowerCase().endsWith('.pdf')) {
    setStatus('That is not a .pdf file.', 'err');
    return;
  }
  setStatus(`Corrupting <b>${escapeHtml(filePath)}</b>…`);
  const res = await window.api.corruptFile(filePath, severity);
  if (res.ok) {
    setStatus(
      `Done. Wrote <b>${escapeHtml(res.outPath)}</b> (${res.bytes.toLocaleString()} bytes). ` +
      `<a id="reveal">Show in folder</a>`,
      'ok'
    );
    document.getElementById('reveal').onclick = () => window.api.revealFile(res.outPath);
  } else {
    setStatus('Error: ' + escapeHtml(res.error || 'unknown'), 'err');
  }
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

['dragenter', 'dragover'].forEach(evt => {
  dropEl.addEventListener(evt, (e) => {
    e.preventDefault(); e.stopPropagation();
    dropEl.classList.add('dragover');
  });
});
['dragleave', 'drop'].forEach(evt => {
  dropEl.addEventListener(evt, (e) => {
    e.preventDefault(); e.stopPropagation();
    dropEl.classList.remove('dragover');
  });
});

dropEl.addEventListener('drop', (e) => {
  const file = e.dataTransfer.files && e.dataTransfer.files[0];
  if (!file) {
    setStatus('No file detected in drop.', 'err');
    return;
  }
  const filePath = window.api.pathForFile(file);
  corrupt(filePath);
});

dropEl.addEventListener('click', async () => {
  const p = await window.api.pickFile();
  if (p) corrupt(p);
});

browseBtn.addEventListener('click', async (e) => {
  e.stopPropagation();
  const p = await window.api.pickFile();
  if (p) corrupt(p);
});

window.addEventListener('dragover', (e) => e.preventDefault());
window.addEventListener('drop', (e) => e.preventDefault());
