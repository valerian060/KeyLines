export function parseText(rawText, url) {

  if (url.includes("reddit.com")) {
    return parseReddit(rawText);
  }

  if (url.includes("mail.google.com")) {
    return parseEmail(rawText);
  }

  return defaultParser(rawText);
}

function defaultParser(text) {
  return splitIntoChunks(text);
}

function parseReddit(text) {
  // remove usernames, karma, etc
  return splitIntoChunks(text);
}

function parseEmail(text) {
  // remove signatures, quoted replies
  return splitIntoChunks(text);
}

function splitIntoChunks(rawText, maxLen = 500) {
    // We increase maxLen to 500. 300 is often too restrictive for modern embeddings.
    const MAX_CHUNK_LENGTH = maxLen;
    
    // 1. Initial cleanup: Replace multiple spaces/newlines with a single space
    let currentText = rawText.replace(/\s+/g, ' ').trim();
    if (!currentText) return [];

    const chunks = [];
    let remainingText = currentText;

    while (remainingText.length > 0) {
        let chunk;

        if (remainingText.length <= MAX_CHUNK_LENGTH) {
            // Case 1: Final chunk, take the rest.
            chunk = remainingText;
            remainingText = "";
        } else {
            // Look for the best boundary BEFORE the maximum length
            let potentialChunk = remainingText.substring(0, MAX_CHUNK_LENGTH);
            
            // Try to find the last sentence-ending punctuation (.!?) followed by a space
            let sentenceBoundaryIndex = -1;
            
            // Search backward to find the last clean sentence end
            for (let i = potentialChunk.length - 1; i >= 0; i--) {
                const char = potentialChunk[i];
                // Regex checks for a boundary character followed by a space or end-of-string
                if (/[.?!]/.test(char) && (potentialChunk[i + 1] === ' ' || i === potentialChunk.length - 1)) {
                    sentenceBoundaryIndex = i;
                    break;
                }
            }

            if (sentenceBoundaryIndex !== -1) {
                // Case 2: Found a clean sentence end, cut right after the punctuation
                chunk = remainingText.substring(0, sentenceBoundaryIndex + 1);
                remainingText = remainingText.substring(sentenceBoundaryIndex + 1).trim();
            } else {
                // Case 3: No full sentence found. Fall back to word-aware split.
                // Find the last space before the max length to avoid cutting a word.
                let lastSpaceIndex = potentialChunk.lastIndexOf(' ');

                if (lastSpaceIndex > 0) {
                    chunk = remainingText.substring(0, lastSpaceIndex);
                    remainingText = remainingText.substring(lastSpaceIndex).trim();
                } else {
                    // Worst-case: The first word is longer than maxLen. Force the split.
                    chunk = potentialChunk;
                    remainingText = remainingText.substring(MAX_CHUNK_LENGTH).trim();
                }
            }
        }
        
        if (chunk.trim().length > 0) {
            chunks.push(chunk.trim());
        }
    }
    return chunks;
}
