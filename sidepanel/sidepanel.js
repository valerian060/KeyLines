import { db, saveBookmark } from '../utils/db.js';
import { computeSimilarity } from '../utils/cosine.js';
import { generateStableJumpUrl } from '../utils/jumpurl.js';

// --- UI UPDATE FUNCTION ---

async function updateUI(nlpData) {
  if (!nlpData) return;
  const { summary = [], keywords = [] } = nlpData;
  if (!nlpData.url){
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    nlpData.url = tab.url;
  }

  document.getElementById("header").textContent = "Page Insights";
  document.getElementById("summaryHeader").textContent = "Key Points:";
  
  const summaryDiv = document.getElementById("summary");
  summaryDiv.innerHTML = "";
  summary.forEach(point => {
    // 1. Create a wrapper for cleaner layout
    const itemContainer = document.createElement("div");
    itemContainer.className = "summary-item";

    const p = document.createElement("p");
    p.textContent = "• " + point;

    // 2. Correctly scope jumpUrl inside the loop
    const jumpUrl = generateStableJumpUrl(nlpData.url, point);

    const jumpTo = document.createElement("button");
    jumpTo.className = "jump-button";
    jumpTo.textContent = "Jump to Context";
    
    jumpTo.onclick = async (e) => {
      e.stopPropagation();
      // Use chrome.tabs.query to find the current state
      const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      // Use the destructured sourceUrl to compare
      if (activeTab && activeTab.url === nlpData.url) {
        chrome.tabs.sendMessage(activeTab.id, { action: "SCROLL_TO", text: point });
      } else {
        chrome.tabs.create({ url: jumpUrl });
      }
    };

    // 3. Append to container instead of nesting button inside <p>
    itemContainer.appendChild(p);
    itemContainer.appendChild(jumpTo);
    summaryDiv.appendChild(itemContainer);
  });

  document.getElementById("keywordsSection").style.display = "block";
  const keywordsDiv = document.getElementById("keywords");
  keywordsDiv.innerHTML = "";
  keywords.forEach(kw => {
    const span = document.createElement("span");
    span.className = "keyword-pill";
    span.textContent = kw;
    keywordsDiv.appendChild(span);
  });

  window.currentData = nlpData;
  // Re-enable save button for new data
  document.getElementById("bookmarkBtn").disabled = false;
  document.getElementById("bookmarkBtn").textContent = "Bookmark to Vault";
}

// --- LISTENERS ---

chrome.runtime.onMessage.addListener((request) => {
  if (request.action === "DISPLAY_NLP_RESULT") {
    updateUI(request.nlpData);
  }
});

document.addEventListener("DOMContentLoaded", async () => {
  try {
    const stored = await chrome.storage.local.get("lastResult");
    if (stored.lastResult) {
      updateUI(stored.lastResult);
    }
  } catch (err) {
    console.error("Error loading storage:", err);
  }
});

// --- BUTTONS ---

document.getElementById("bookmarkBtn").onclick = async () => {
  if (!window.currentData) {
    alert("No data to save!");
    return;
  }

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const pageMetadata = { url: tab.url, title: tab.title };

    const id = await saveBookmark(window.currentData, pageMetadata);
    alert(`Saved to Vault! ID: ${id}`);
    
    document.getElementById("bookmarkBtn").disabled = true;
    document.getElementById("bookmarkBtn").textContent = "Saved to Vault";
  } catch (error) {
    console.error("Save error:", error);
  }
};

document.getElementById("allBookmarksBtn").onclick = async () => {
  try {
    const allBookmarks = await db.bookmarks.toArray();
    const summaryDiv = document.getElementById("summary");
    summaryDiv.innerHTML = "";

    if (allBookmarks.length === 0) {
      summaryDiv.innerHTML = "<p class='empty-msg'>Your vault is empty.</p>";
    } else {
      allBookmarks.forEach(bm => {
        const item = document.createElement("div");
        item.className = "bookmark-item";
        
        // 1. Generate the HTML for the tags
        // We take the first 3 keywords so the card doesn't get too crowded
        const tagHTML = (bm.keywords || [])
          .slice(0, 3) 
          .map(kw => `<span class="mini-tag">#${kw}</span>`)
          .join(" ");

        item.innerHTML = `
          <div class="bm-title">${bm.title}</div>
          <div class="bm-tags">${tagHTML}</div>
          <div class="bm-meta">
            <span class="open-link">🌐 Open Page</span> • 
            <span>${new Date(bm.timestamp).toLocaleDateString()}</span>
          </div>
        `;

        // Action: View Summary
        item.onclick = async () => {
          await chrome.storage.local.set({ "lastResult": bm });
          updateUI(bm);
          document.getElementById("bookmarkBtn").disabled = true;
          document.getElementById("bookmarkBtn").textContent = "Already in Vault";
        };

        // Action: Open Tab
        const openBtn = item.querySelector('.open-link');
        openBtn.onclick = (e) => {
          e.stopPropagation();
          chrome.tabs.create({ url: bm.url, active: true });
        };

        summaryDiv.appendChild(item);
      });
    }

    document.getElementById("header").textContent = "Vault: All Saved";
    document.getElementById("keywordsSection").style.display = "none";
    document.getElementById("summaryHeader").textContent = "";
  } catch (error) {
    console.error("Fetch error:", error);
  }
};

document.getElementById("similarBtn").onclick = async () => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const queryBookmark = await chrome.storage.local.get("lastResult").then(res => res.lastResult);
    if (!queryBookmark) {
      alert("This page is not bookmarked in the vault.");
      return;
    }
    if (!queryBookmark || !queryBookmark.id) {
      alert("Please select or save a bookmark first to find similarities.");
      return;
    }
    alert("Finding similar bookmarks...");
    //clean up
    document.getElementById("header").textContent = "Similar Bookmarks";
    document.getElementById("keywordsSection").style.display = "none";
    document.getElementById("summaryHeader").textContent = "";

    const similarBookmarks = await computeSimilarity(queryBookmark.id, 0.70);
    alert(`Found ${similarBookmarks.length} similar bookmarks.`);
    const summaryDiv = document.getElementById("summary");
    summaryDiv.innerHTML = "";
    if (similarBookmarks.length === 0) {
      summaryDiv.innerHTML = "<p class='empty-msg'>No similar bookmarks found.</p>";
    } else {
      for (const bm of similarBookmarks) {
        const item = document.createElement("div");
        item.className = "bookmark-item";
        
        // 1. Generate the HTML for the tags
        // We take the first 3 keywords so the card doesn't get too crowded
        const tagHTML = (bm.keywords || [])
          .slice(0, 3) 
          .map(kw => `<span class="mini-tag">#${kw}</span>`)
          .join(" ");

        item.innerHTML = `
          <div class="bm-title">${bm.title}</div>
          <div class="bm-tags">${tagHTML}</div>
          <div class="bm-meta">
            <span class="open-link">🌐 Open Page</span> • 
            <span>${new Date(bm.timestamp).toLocaleDateString()}</span>
          </div>
        `;
  

        // Action: View Summary
        item.onclick = async () => {
          await chrome.storage.local.set({ "lastResult": bm });
          updateUI(bm);
          document.getElementById("bookmarkBtn").disabled = true;
          document.getElementById("bookmarkBtn").textContent = "Already in Vault";
        };

        // Action: Open Tab
        const openBtn = item.querySelector('.open-link');
        openBtn.onclick = (e) => {
          e.stopPropagation();
          chrome.tabs.create({ url: bm.url, active: true });
        };

        summaryDiv.appendChild(item);
      }
    }
  } catch (error) {
    console.error("Similarity error:", error);
  }
};