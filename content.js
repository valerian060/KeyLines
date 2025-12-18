// content.js
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "GET_SELECTED_TEXT") {
    
    const selection = window.getSelection();
    let selectedText = '';
    
    if (selection) {
      selectedText = selection.toString(); 
    }

    sendResponse({ selectedText: selectedText , windowUrl: window.location.href });
    
    return true; 
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "SCROLL_TO" && message.text) {
    const fullText = message.text.trim();
    
    // 1. Helper to find text even if broken by HTML tags
    const findAndScroll = (searchText) => {
      const selection = window.getSelection();
      selection.removeAllRanges();
      return window.find(searchText, false, false, true, false, true, false);
    };

    // Try finding the whole string first
    let found = findAndScroll(fullText);

    // 2. If not found, fall back to matching by Start and End markers
    if (!found && fullText.length > 40) {
      const startMarker = fullText.substring(0, 20);
      const endMarker = fullText.substring(fullText.length - 20);
      
      // Attempt to find the start marker
      found = findAndScroll(startMarker);
    }

    if (found) {
      const selection = window.getSelection();
      const range = selection.getRangeAt(0);
      const targetElement = range.startContainer.parentElement;

      targetElement.scrollIntoView({
        behavior: "smooth",
        block: "center"
      });

      // Visual feedback
      const originalBg = targetElement.style.backgroundColor;
      targetElement.style.transition = "background-color 0.5s";
      targetElement.style.backgroundColor = "#fff3bf";
      setTimeout(() => {
        targetElement.style.backgroundColor = originalBg || "transparent";
      }, 2000);
    } else {
      console.warn("Could not find summary text on page.");
    }
  }
});