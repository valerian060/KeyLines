import Dexie from '../utils/dexie.mjs';

export const db = new Dexie('NLPDatabase');

db.version(1).stores({
  bookmarks: '++id, url, title, timestamp', 
  chunks: '++id, bookmarkId, text' 
});

export async function saveBookmark(nlpData, pageMetadata) {
  return await db.transaction('rw', db.bookmarks, db.chunks, async () => {
    // Add the main bookmark
    const bookmarkId = await db.bookmarks.add({
      url: pageMetadata.url,
      title: pageMetadata.title,
      summary: nlpData.summary,
      keywords: nlpData.keywords,
      doc_embedding: nlpData.doc_embedding,
      timestamp: Date.now()
    });

    // Add each 50-word chunk with its specific vector
    const chunkEntries = nlpData.chunks.map((text, index) => ({
      bookmarkId: bookmarkId,
      text: text,
      embedding: nlpData.chunk_embeddings[index]
    }));

    await db.chunks.bulkAdd(chunkEntries);
    
    return bookmarkId;
  });
}