export function determineContentType(text, category = '') {
  const cat = typeof category === 'string' 
    ? category 
    : (category?.['ar-SA'] || category?.['en-US'] || '');

  const trimmedText = (text || '').trim();
  if (!trimmedText) return 'word';

  const cleanText = trimmedText.replace(/[🔴🟢⚪⚫!¡?¿.,;:"'()[\]{}«»]/g, ' ').trim();
  const words = cleanText.split(/\s+/).filter(Boolean);

  if (words.length > 25 || (trimmedText.match(/[.?!]/g) || []).length >= 3) {
    return 'passage';
  }

  if (trimmedText.includes('?') || trimmedText.includes('¿')) {
    return 'sentence';
  }

  if ((trimmedText.includes('!') || trimmedText.includes('¡')) && words.length >= 2) {
    return 'sentence';
  }

  if (trimmedText.includes('.') && words.length >= 2) {
    return 'sentence';
  }

  if (words.length <= 1) {
    return 'word';
  }

  return 'sentence';
}
