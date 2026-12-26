chrome.action.onClicked.addListener(function (tab) {
  if (!tab.url || tab.url.indexOf('http') !== 0) return;
  chrome.scripting.executeScript({
    target: { tabId: tab.id, allFrames: true },
    files: ['fill.js']
  });
});
