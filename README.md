# KeyLines 📍

**Smart Bookmarking with NLP-Powered Text Summaries**

KeyLines is a Chrome extension that intelligently extracts and summarizes selected text using TextRank algorithms and semantic analysis. Save your favorite content with AI-generated key points and keywords, then organize and discover related bookmarks effortlessly.

## ✨ Features

- **One-Click Summarization**: Right-click any text on any website to get instant AI-powered summaries
- **Smart Text Parsing**: Context-aware text processing for Reddit posts, emails, and general web content
- **Key Points Extraction**: Automatically extracts the most important sentences using TextRank algorithm
- **Keyword Tagging**: AI-generated keywords for easy categorization and search
- **Personal Vault**: Store all your bookmarked content locally with full control
- **Similarity Search**: Find related bookmarks based on semantic similarity using cosine distance
- **One-Click Jump**: Navigate directly to the context of any summary point within the original page
- **Local Storage**: All data stored locally using IndexedDB (Dexie.js) — no cloud dependency

## 🚀 How It Works

1. **Select Text**: Highlight any text on a webpage
2. **Right-Click Menu**: Click "Log selected text" from the context menu
3. **AI Processing**: Text is sent to our self-hosted NLP API for:
   - TextRank-based sentence extraction
   - Keyword identification
   - Semantic chunking
4. **View Results**: Summary points and keywords appear in the side panel
5. **Save to Vault**: Bookmark with one click for future reference
6. **Discover**: Browse your vault, find similar bookmarks, and jump to original context

## 🏗️ Architecture

```
KeyLines (Chrome Extension)
│
├── manifest.json          # Extension configuration
├── background.js          # Service worker - orchestrates NLP pipeline
├── content.js             # Injects into web pages - captures selection
│
├── sidepanel/
│   ├── sidepanel.html     # UI layout
│   ├── sidepanel.js       # Handles display, bookmarking, similarity search
│   └── sidepanel.css      # Styling
│
└── utils/
    ├── parser.js          # Chunking & context-aware text parsing
    ├── db.js              # IndexedDB wrapper for bookmark storage
    ├── cosine.js          # Cosine similarity for finding related bookmarks
    ├── jumpurl.js         # URL generation for jumping to context
    └── dexie.mjs          # IndexedDB ORM library
```

### Data Flow

```
User Selection
     ↓
context.js (GET_SELECTED_TEXT)
     ↓
background.js (NLP Pipeline)
     ├→ parser.js (Split into chunks)
     ├→ callNLPApi() → Self-hosted NLP API (HuggingFace)
     └→ Process response
     ↓
chrome.storage.local (Save for UI persistence)
     ↓
sidepanel.js (Display results)
     ├→ saveBookmark() → IndexedDB
     ├→ computeSimilarity() → Find related
     └→ Jump to context → content.js
```

## 🔧 Installation & Setup

### Prerequisites
- Chrome/Chromium browser
- Self-hosted NLP API running locally (or modify `callNLPApi()` endpoint)

### Install Extension

1. Clone this repository:
   ```bash
   git clone https://github.com/valerian060/KeyLines.git
   cd KeyLines
   ```

2. Open Chrome and go to `chrome://extensions/`

3. Enable **Developer mode** (top right)

4. Click **Load unpacked** and select the KeyLines folder

5. The extension icon will appear in your toolbar

### Setup NLP API

The extension expects an NLP API at `http://127.0.0.1:8000/api/plugin`.

**API Endpoint Specification:**
```
POST http://127.0.0.1:8000/api/plugin
Content-Type: application/json

Request Body:
{
  "chunks": ["chunk1", "chunk2", "chunk3", ...]
}

Expected Response:
{
  "summary": ["key point 1", "key point 2", ...],
  "keywords": ["keyword1", "keyword2", ...]
}
```

For our reference implementation, see: [Threaded - NLP Powered Forum](https://github.com/valerian060/Threaded---NLP-Powered-Forum) which uses the same inference API architecture.

## 📋 Core Components

### `background.js`
- Listens for context menu clicks
- Orchestrates the NLP pipeline
- Handles communication between content script and side panel
- Manages API calls to the inference service
- Stores results for UI persistence

### `content.js`
- Injected into all web pages
- Captures selected text via `window.getSelection()`
- Scrolls and highlights summary points on the original page
- Uses intelligent search fallbacks for text broken by HTML tags

### `sidepanel/sidepanel.js`
- Displays NLP results (summary points + keywords)
- Manages bookmark vault (save, view, delete)
- Implements similarity search using cosine distance
- Provides one-click context jumping

### `utils/parser.js`
- Smart chunking with sentence-boundary awareness
- Context-aware parsing for Reddit and Gmail
- Configurable chunk size (default: 500 characters)

### `utils/db.js`
- IndexedDB schema and operations
- Bookmark CRUD operations
- Stores: `id`, `url`, `title`, `summary`, `keywords`, `timestamp`

### `utils/cosine.js`
- Cosine similarity computation on embeddings
- Finds bookmarks within configurable threshold (default: 0.70)

## 💾 Local Storage Schema

**IndexedDB Table: `bookmarks`**
```javascript
{
  id: string,           // Auto-generated UUID
  url: string,          // Source URL
  title: string,        // Page title
  summary: string[],    // Array of key points
  keywords: string[],   // Array of extracted keywords
  timestamp: number,    // Creation time
  embeddings: number[]  // Vector representation (optional)
}
```

## 🔌 API Integration

KeyLines reuses the inference service from **Threaded - NLP Powered Forum**, demonstrating active service reusability:

- **Service**: TextRank + Semantic analysis
- **Hosting**: HuggingFace Hub (self-hosted)
- **Language**: Python FastAPI backend
- **Input**: Text chunks
- **Output**: Summaries + Keywords

This modular approach allows you to:
- Replace with your own API endpoint
- Use different models (BART, Pegasus, etc.)
- Adjust chunking and preprocessing logic

## 📱 Permissions

The extension requires:
- `contextMenus` — Add right-click menu
- `activeTab` — Access current tab info
- `sidePanel` — Display side panel UI
- `storage` — Store bookmarks locally

## 🛠️ Development

### Modify the API Endpoint

Edit `background.js` line 61:
```javascript
const apiUrl = "http://127.0.0.1:8000/api/plugin"; // Change this
```

### Add Custom Parsers

Extend `utils/parser.js` with site-specific logic:
```javascript
if (url.includes("your-site.com")) {
  return parseYourSite(rawText);
}
```

### Debug

- Open `chrome://extensions/?id=[EXTENSION_ID]` and click "Service Worker" to view console logs
- Inspect the side panel UI via the extension icon's context menu

## 📖 Usage Examples

### Example 1: Summarize a News Article
1. Select a paragraph from a news site
2. Right-click → "Log selected text"
3. View key points in the side panel
4. Click "Bookmark to Vault"

### Example 2: Find Related Bookmarks
1. Open a bookmark in the vault
2. Click "Find Similar"
3. See all related bookmarks ranked by similarity

### Example 3: Jump to Context
1. View a summary point
2. Click "Jump to Context"
3. The extension scrolls and highlights the original text

## 🤝 Reusable Components

This project demonstrates active service reuse:
- **Shared NLP API**: Used in both KeyLines and Threaded forum
- **Text Processing**: Modular parsing utilities
- **Similarity Search**: Generic cosine similarity for embeddings
- **Local Storage**: IndexedDB pattern for offline functionality

## 📝 Future Enhancements

- [ ] Cloud sync option for cross-device access
- [ ] Custom summarization models
- [ ] Full-page summarization mode
- [ ] Export bookmarks (JSON, PDF)
- [ ] Batch processing for multiple selections
- [ ] Tags and collections for better organization
- [ ] Dark mode UI

## 🐛 Known Limitations

- API must be running locally or on a configured remote server
- Similarity search requires embeddings (currently placeholder)
- Context jumping works best with static HTML content

## 📄 License

This project is open source. See LICENSE file for details.

## 🙌 Credits

Built by Valerian060 | Uses [Dexie.js](https://dexie.org/) for IndexedDB | Powered by TextRank algorithms

---

**Questions?** Open an issue or check out the related [Threaded - NLP Powered Forum](https://github.com/valerian060/Threaded---NLP-Powered-Forum) project for API reference implementation.
