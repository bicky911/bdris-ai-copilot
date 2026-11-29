// BDRIS AI Co-Pilot - Background Service Worker

// Enable native side panel opening on extension icon click
chrome.runtime.onInstalled.addListener(() => {
  if (chrome.sidePanel && chrome.sidePanel.setPanelBehavior) {
    chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })
      .catch((error) => console.warn('Could not set side panel behavior:', error));
  }
  console.log('BDRIS AI Co-Pilot installed successfully.');
});

// Relay messages between Side Panel and Content Script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'PING_CONTENT_SCRIPT') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (!tabs || tabs.length === 0) {
        sendResponse({ success: false, error: 'No active tab found' });
        return;
      }
      const activeTab = tabs[0];
      chrome.tabs.sendMessage(activeTab.id, { action: 'PING' }, (res) => {
        if (chrome.runtime.lastError) {
          sendResponse({ success: false, error: chrome.runtime.lastError.message });
        } else {
          sendResponse({ success: true, pageInfo: res });
        }
      });
    });
    return true; // Keep message channel open for async response
  }

  if (message.action === 'AUTOFILL_BDRIS') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (!tabs || tabs.length === 0) {
        sendResponse({ success: false, error: 'No active tab found' });
        return;
      }
      const activeTab = tabs[0];
      chrome.tabs.sendMessage(activeTab.id, message, (res) => {
        if (chrome.runtime.lastError) {
          sendResponse({ success: false, error: chrome.runtime.lastError.message });
        } else {
          sendResponse(res || { success: true });
        }
      });
    });
    return true;
  }
});
