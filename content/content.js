(() => {
  'use strict';

  const memoCache = new Map();
  let popoverEl = null;
  let activeIconEl = null;
  let activeHandle = null;
  let processPending = false;
  const pendingTweets = new Set();

  // --- Storage ---

  async function loadMemos() {
    const data = await chrome.storage.local.get('xmemo_data');
    const xmemoData = data.xmemo_data || { version: 1, memos: {} };
    memoCache.clear();
    for (const [handle, entry] of Object.entries(xmemoData.memos)) {
      memoCache.set(handle, entry);
    }
  }

  async function saveMemo(handle, memoText) {
    const data = await chrome.storage.local.get('xmemo_data');
    const xmemoData = data.xmemo_data || { version: 1, memos: {} };
    const key = handle.toLowerCase();
    const now = new Date().toISOString();

    if (xmemoData.memos[key]) {
      xmemoData.memos[key].memo = memoText;
      xmemoData.memos[key].updatedAt = now;
    } else {
      xmemoData.memos[key] = {
        handle: handle,
        memo: memoText,
        createdAt: now,
        updatedAt: now,
      };
    }

    await chrome.storage.local.set({ xmemo_data: xmemoData });
    memoCache.set(key, xmemoData.memos[key]);
  }

  async function deleteMemo(handle) {
    const data = await chrome.storage.local.get('xmemo_data');
    const xmemoData = data.xmemo_data || { version: 1, memos: {} };
    const key = handle.toLowerCase();
    delete xmemoData.memos[key];
    await chrome.storage.local.set({ xmemo_data: xmemoData });
    memoCache.delete(key);
  }

  // --- Theme detection ---

  function detectTheme() {
    const cs = getComputedStyle(document.documentElement).colorScheme;
    if (cs === 'dark') return 'dark';
    if (cs === 'light') return 'light';
    const bg = getComputedStyle(document.body).backgroundColor;
    if (bg && bg !== 'rgba(0, 0, 0, 0)') {
      const match = bg.match(/\d+/g);
      if (match) {
        const brightness = (parseInt(match[0]) + parseInt(match[1]) + parseInt(match[2])) / 3;
        return brightness < 128 ? 'dark' : 'light';
      }
    }
    return 'dark';
  }

  // --- Popover ---

  function ensurePopover() {
    if (popoverEl) return popoverEl;
    popoverEl = document.createElement('div');
    popoverEl.className = 'xmemo-popover';
    popoverEl.innerHTML = `
      <div class="xmemo-popover-header"></div>
      <textarea class="xmemo-popover-textarea" rows="4" placeholder="${chrome.i18n.getMessage('popoverPlaceholder')}"></textarea>
      <div class="xmemo-popover-actions">
        <button class="xmemo-btn xmemo-btn-save">${chrome.i18n.getMessage('btnSave')}</button>
        <button class="xmemo-btn xmemo-btn-delete">${chrome.i18n.getMessage('btnDelete')}</button>
      </div>
      <div class="xmemo-popover-meta"></div>
    `;

    popoverEl.querySelector('.xmemo-btn-save').addEventListener('click', onSave);
    popoverEl.querySelector('.xmemo-btn-delete').addEventListener('click', onDelete);

    document.body.appendChild(popoverEl);
    return popoverEl;
  }

  async function onSave() {
    if (!activeHandle) return;
    const textarea = popoverEl.querySelector('.xmemo-popover-textarea');
    const text = textarea.value.trim();
    if (!text) return;

    await saveMemo(activeHandle, text);
    hidePopover();
    reprocessAllTweets();
  }

  async function onDelete() {
    if (!activeHandle) return;
    await deleteMemo(activeHandle);
    hidePopover();
    reprocessAllTweets();
  }

  function showPopover(iconEl, handle) {
    const pop = ensurePopover();
    const theme = detectTheme();
    pop.classList.remove('xmemo-dark', 'xmemo-light');
    pop.classList.add(`xmemo-${theme}`);

    const entry = memoCache.get(handle.toLowerCase());

    pop.querySelector('.xmemo-popover-header').textContent = `@${handle}`;

    const textarea = pop.querySelector('.xmemo-popover-textarea');
    textarea.value = entry ? entry.memo : '';

    const deleteBtn = pop.querySelector('.xmemo-btn-delete');
    deleteBtn.style.display = entry ? 'inline-block' : 'none';

    const metaEl = pop.querySelector('.xmemo-popover-meta');
    if (entry) {
      const updatedAt = new Date(entry.updatedAt);
      metaEl.textContent =
        `${updatedAt.toLocaleDateString('ja-JP')} ${updatedAt.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })}`;
    } else {
      metaEl.textContent = '';
    }

    activeHandle = handle;
    activeIconEl = iconEl;

    // Position
    const rect = iconEl.getBoundingClientRect();
    pop.classList.remove('xmemo-visible');
    pop.style.left = '0px';
    pop.style.top = '0px';
    pop.style.display = 'block';

    requestAnimationFrame(() => {
      const popRect = pop.getBoundingClientRect();
      let left = rect.left + rect.width / 2 - popRect.width / 2;
      let top = rect.bottom + 8;

      if (left < 8) left = 8;
      if (left + popRect.width > window.innerWidth - 8) {
        left = window.innerWidth - popRect.width - 8;
      }
      if (top + popRect.height > window.innerHeight - 8) {
        top = rect.top - popRect.height - 8;
      }

      pop.style.left = `${left}px`;
      pop.style.top = `${top}px`;
      pop.classList.add('xmemo-visible');
      textarea.focus();
    });
  }

  function hidePopover() {
    if (popoverEl) {
      popoverEl.classList.remove('xmemo-visible');
      popoverEl.style.display = 'none';
    }
    activeIconEl = null;
    activeHandle = null;
  }

  // Close popover on outside click
  document.addEventListener('click', (e) => {
    if (!popoverEl) return;
    if (popoverEl.contains(e.target)) return;
    if (e.target.closest('.xmemo-icon')) return;
    hidePopover();
  }, true);

  // --- Tweet processing ---

  function extractHandle(userNameEl) {
    const links = userNameEl.querySelectorAll('a[role="link"]');
    for (const link of links) {
      const href = link.getAttribute('href');
      if (href && href.startsWith('/')) {
        const span = link.querySelector('span');
        if (span && span.textContent.startsWith('@')) {
          return href.slice(1);
        }
      }
    }
    return null;
  }

  function injectMemoIcon(userNameEl, handle) {
    if (userNameEl.querySelector('.xmemo-icon')) return;

    const key = handle.toLowerCase();
    const hasMemo = memoCache.has(key);

    const icon = document.createElement('span');
    icon.className = 'xmemo-icon' + (hasMemo ? ' xmemo-has-memo' : '');
    icon.setAttribute('data-xmemo-handle', key);
    icon.textContent = hasMemo ? '\uD83D\uDCDD' : '\u002B';
    icon.title = hasMemo ? chrome.i18n.getMessage('tooltipShowEdit') : chrome.i18n.getMessage('tooltipAdd');

    icon.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (activeIconEl === icon) {
        hidePopover();
      } else {
        showPopover(icon, handle);
      }
    });

    userNameEl.appendChild(icon);
  }

  function processTweet(tweetEl) {
    if (tweetEl.hasAttribute('data-xmemo-processed')) return;
    tweetEl.setAttribute('data-xmemo-processed', 'true');

    const userNameEls = tweetEl.querySelectorAll('[data-testid="User-Name"]');
    for (const userNameEl of userNameEls) {
      const handle = extractHandle(userNameEl);
      if (!handle) continue;
      injectMemoIcon(userNameEl, handle);
    }
  }

  function processAllTweets() {
    const tweets = document.querySelectorAll('[data-testid="tweet"]');
    for (const tweet of tweets) {
      processTweet(tweet);
    }
  }

  function scheduleBatchProcess() {
    if (processPending) return;
    processPending = true;
    requestAnimationFrame(() => {
      for (const tweet of pendingTweets) {
        processTweet(tweet);
      }
      pendingTweets.clear();
      processPending = false;
    });
  }

  // --- Re-process on data change ---

  function reprocessAllTweets() {
    document.querySelectorAll('.xmemo-icon').forEach((el) => el.remove());
    document.querySelectorAll('[data-xmemo-processed]').forEach((el) => {
      el.removeAttribute('data-xmemo-processed');
    });
    hidePopover();
    processAllTweets();
  }

  // --- MutationObserver ---

  function setupObserver() {
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type !== 'childList') continue;
        for (const node of mutation.addedNodes) {
          if (node.nodeType !== Node.ELEMENT_NODE) continue;
          if (node.matches?.('[data-testid="tweet"]')) {
            pendingTweets.add(node);
          } else {
            const tweets = node.querySelectorAll?.('[data-testid="tweet"]');
            if (tweets) {
              for (const tweet of tweets) {
                pendingTweets.add(tweet);
              }
            }
          }
        }
      }
      if (pendingTweets.size > 0) {
        scheduleBatchProcess();
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });
  }

  // --- Message listener ---

  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === 'XMEMO_DATA_CHANGED') {
      loadMemos().then(() => reprocessAllTweets());
    }
  });

  // --- Init ---

  async function init() {
    await loadMemos();
    processAllTweets();
    setupObserver();
  }

  init();
})();
