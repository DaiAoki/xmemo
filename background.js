chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local' || !changes.xmemo_data) return;

  chrome.tabs.query({ url: '*://*.x.com/*' }, (tabs) => {
    for (const tab of tabs) {
      chrome.tabs.sendMessage(tab.id, { type: 'XMEMO_DATA_CHANGED' }).catch(() => {
        // Ignore tabs where the content script is not yet loaded
      });
    }
  });
});
