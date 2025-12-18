import {db} from '../utils/db.js';

//compute cosine similarity between two vectors
//vectors are normalised so no need for magnitude check
export function cosineSimilarity(vecA, vecB) {

    var dotProduct = 0;

    for (let i=0; i<vecA.length; i++) {
        dotProduct += vecA[i] * vecB[i];
    }
    return dotProduct;
    // Alternative implementation using reduce (dropped this cuz for loop is faster...apparently(callback overhead?))
    const totals = vecA.reduce((acc,val,idx)=> {
        acc+=val*vecB[idx];
        return acc;
    }, 0);
    return totals;
}

//knn search on bookmarks (no chunks ; to do)
export async function computeSimilarity(queryId, threshold = 0.8) {
    const allBookmarks = await db.bookmarks.toArray();
    var similarBookmarks = [];
    const queryBookmark = await db.bookmarks.get(queryId);
    if (!queryBookmark || !queryBookmark.doc_embedding) {
        throw new Error('Query bookmark not found or missing embedding');
    }
    const queryBookmarkEmbedding = queryBookmark.doc_embedding;
    const queryTags = queryBookmark.keywords || [];
    
    for (const bookmark of allBookmarks) {
        if (bookmark.id === queryId || !bookmark.doc_embedding) continue;
        let similarity = cosineSimilarity(queryBookmarkEmbedding, bookmark.doc_embedding);
        for (const tag of queryTags) {
            if (bookmark.keywords && bookmark.keywords.includes(tag)) {
                similarity += 0.05; // small boost for shared tags
            }
        }
        if (similarity >= threshold) {
            similarBookmarks.push({
                ...bookmark,    // This "spreads" all original properties (summary, timestamp, etc.)
similarity: similarity // This adds the new similarity property
            });
        }
    }
    similarBookmarks.sort((a, b) => b.similarity - a.similarity);
    return similarBookmarks;
}
