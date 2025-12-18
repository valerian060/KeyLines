import { parseText } from "./utils/parser.js";

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "logSelectedText",
    title: "Log selected text",
    contexts: ["selection"]
  });
});

function sendTabMessage(tabId, message) {
  return new Promise((resolve, reject) => {
    chrome.tabs.sendMessage(tabId, message, (response) => {
      if (chrome.runtime.lastError) {
        return reject(new Error(chrome.runtime.lastError.message));
      }
      resolve(response);
    });
  });
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
    if (info.menuItemId !== "logSelectedText") return;

    try {
        // 1. Open the side panel first
        await chrome.sidePanel.open({ tabId: tab.id });

        // 2. Get text from the content script
        const response = await sendTabMessage(tab.id, { action: "GET_SELECTED_TEXT" });
        const selectedText = response.selectedText;

        // 3. Process and API Call
        const parsedTextChunks = parseText(selectedText, info.pageUrl);
        const nlpData = await callNLPApi(parsedTextChunks);

        // 4. THE BRIDGE: Save to local storage for persistence/race condition
        await chrome.storage.local.set({ "lastResult": nlpData });

        // 5. BROADCAST: Send to the Side Panel UI
        // Use chrome.runtime.sendMessage instead of sendTabMessage here!
        chrome.runtime.sendMessage({ 
            action: "DISPLAY_NLP_RESULT", 
            nlpData: nlpData 
        }).catch(() => {
            console.log("Side panel not active yet; using storage fallback.");
        });

    } catch (error) {
        console.error("NLP Pipeline Error:", error.message);
        
        // Broadcast error to the UI
        chrome.runtime.sendMessage({ 
            action: "DISPLAY_NLP_ERROR", 
            message: "Failed to process text: " + error.message
        }).catch(() => {});
    }
});

async function callNLPApi(textChunks) {
    const apiUrl = "http://127.0.0.1:8000/api/plugin";
    const response = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chunks: textChunks })
    });
    
    if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
    }
    return await response.json();
}