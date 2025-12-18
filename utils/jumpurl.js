export function generateStableJumpUrl(baseUrl, pointText) {
  const words = pointText.split(' ');
  if (words.length < 8) return generateJumpUrl(baseUrl, pointText); // Too short for start/end

  const start = words.slice(0, 3).join(' ');
  const end = words.slice(-3).join(' ');
  
  return `${baseUrl}#:~:text=${encodeURIComponent(start)},${encodeURIComponent(end)}`;
}