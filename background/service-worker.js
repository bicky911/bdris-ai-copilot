// BDRIS AI Co-Pilot - Background Service Worker

// Enable the side panel on every browser start as well as installation/update.
// Opening the extension from any tab opens the panel; the panel then finds or launches
// the BDRIS application tab automatically.
function enableActionSidePanel() {
  if (chrome.sidePanel?.setPanelBehavior) {
    chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })
      .catch((error) => console.warn('Could not set side panel behavior:', error));
  }
}
enableActionSidePanel();
chrome.runtime.onInstalled.addListener(() => {
  enableActionSidePanel();
  console.log('BDRIS AI Co-Pilot installed successfully.');
});
chrome.runtime.onStartup.addListener(enableActionSidePanel);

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
