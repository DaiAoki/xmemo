(() => {
  'use strict';

  const msg = chrome.i18n.getMessage;

  // --- i18n DOM ---

  function localizeUI() {
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = msg(el.dataset.i18n);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      el.placeholder = msg(el.dataset.i18nPlaceholder);
    });
  }

  localizeUI();

  const handleInput = document.getElementById('handle-input');
  const memoInput = document.getElementById('memo-input');
  const saveBtn = document.getElementById('save-btn');
  const cancelBtn = document.getElementById('cancel-btn');
  const statusMsg = document.getElementById('status-msg');
  const memoCount = document.getElementById('memo-count');
  const memoList = document.getElementById('memo-list');
  const searchInput = document.getElementById('search-input');

  let editingHandle = null;

  // --- Storage helpers ---

  async function loadData() {
    const data = await chrome.storage.local.get('xmemo_data');
    return data.xmemo_data || { version: 1, memos: {} };
  }

  async function saveData(xmemoData) {
    await chrome.storage.local.set({ xmemo_data: xmemoData });
  }

  // --- Status message ---

  function showStatus(text, type = 'success') {
    statusMsg.textContent = text;
    statusMsg.className = `status-msg ${type}`;
    setTimeout(() => {
      statusMsg.textContent = '';
      statusMsg.className = 'status-msg';
    }, 3000);
  }

  // --- Render memo list ---

  async function renderList(filter = '') {
    const data = await loadData();
    const entries = Object.values(data.memos);

    const filtered = filter
      ? entries.filter((e) =>
          e.handle.toLowerCase().includes(filter.toLowerCase()) ||
          e.memo.toLowerCase().includes(filter.toLowerCase())
        )
      : entries;

    filtered.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

    memoCount.textContent = msg('memoListTitle', [String(Object.keys(data.memos).length)]);

    if (filtered.length === 0) {
      memoList.innerHTML = `<div class="empty-state">${
        escapeHtml(filter ? msg('emptySearchResult') : msg('emptyState'))
      }</div>`;
      return;
    }

    memoList.innerHTML = filtered
      .map((entry) => {
        const key = entry.handle.toLowerCase();
        const updated = new Date(entry.updatedAt);
        const dateStr = updated.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
        return `
          <div class="memo-item" data-handle="${key}">
            <div class="memo-item-header">
              <span class="memo-item-handle">@${escapeHtml(entry.handle)}</span>
              <div class="memo-item-actions">
                <button class="btn btn-secondary edit-btn" data-handle="${key}" style="padding:4px 8px;font-size:12px;">${escapeHtml(msg('btnEdit'))}</button>
                <button class="btn btn-danger delete-btn" data-handle="${key}">${escapeHtml(msg('btnDelete'))}</button>
              </div>
            </div>
            <div class="memo-item-body">${escapeHtml(entry.memo)}</div>
            <div class="memo-item-meta">${dateStr}</div>
          </div>
        `;
      })
      .join('');

    memoList.querySelectorAll('.edit-btn').forEach((btn) => {
      btn.addEventListener('click', () => startEdit(btn.dataset.handle));
    });
    memoList.querySelectorAll('.delete-btn').forEach((btn) => {
      btn.addEventListener('click', () => deleteMemo(btn.dataset.handle));
    });
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // --- Save memo ---

  saveBtn.addEventListener('click', async () => {
    let handle = handleInput.value.trim().replace(/^@/, '');
    const memo = memoInput.value.trim();

    if (!handle) {
      showStatus(msg('errorEmptyHandle'), 'error');
      return;
    }
    if (!memo) {
      showStatus(msg('errorEmptyMemo'), 'error');
      return;
    }
    if (!/^[a-zA-Z0-9_]{1,15}$/.test(handle)) {
      showStatus(msg('errorInvalidHandle'), 'error');
      return;
    }

    const key = handle.toLowerCase();
    const data = await loadData();
    const now = new Date().toISOString();

    if (data.memos[key]) {
      data.memos[key].memo = memo;
      data.memos[key].updatedAt = now;
    } else {
      data.memos[key] = {
        handle: handle,
        memo: memo,
        createdAt: now,
        updatedAt: now,
      };
    }

    await saveData(data);
    showStatus(msg('statusSaved'));
    clearForm();
    renderList(searchInput.value.trim());
  });

  // --- Edit memo ---

  async function startEdit(handleKey) {
    const data = await loadData();
    const entry = data.memos[handleKey];
    if (!entry) return;

    handleInput.value = entry.handle;
    handleInput.readOnly = true;
    memoInput.value = entry.memo;
    editingHandle = handleKey;
    saveBtn.textContent = msg('btnUpdate');
    cancelBtn.style.display = 'inline-block';
    handleInput.focus();
  }

  cancelBtn.addEventListener('click', () => {
    clearForm();
  });

  function clearForm() {
    handleInput.value = '';
    handleInput.readOnly = false;
    memoInput.value = '';
    editingHandle = null;
    saveBtn.textContent = msg('btnSave');
    cancelBtn.style.display = 'none';
  }

  // --- Delete memo ---

  async function deleteMemo(handleKey) {
    const data = await loadData();
    const entry = data.memos[handleKey];
    if (!entry) return;

    delete data.memos[handleKey];
    await saveData(data);
    showStatus(msg('statusDeleted', [entry.handle]));

    if (editingHandle === handleKey) {
      clearForm();
    }
    renderList(searchInput.value.trim());
  }

  // --- Search ---

  searchInput.addEventListener('input', () => {
    renderList(searchInput.value.trim());
  });

  // --- Auto-fill handle from profile page ---

  async function autoFillHandle() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.url) return;
      const match = tab.url.match(/^https:\/\/(www\.)?x\.com\/([a-zA-Z0-9_]{1,15})\/?$/);
      if (!match) return;
      const reserved = ['home', 'explore', 'search', 'notifications', 'messages', 'settings', 'i', 'compose'];
      if (reserved.includes(match[2].toLowerCase())) return;
      handleInput.value = match[2];
    } catch {
      // tabs API might not be available
    }
  }

  // --- Init ---

  autoFillHandle();
  renderList();
})();
