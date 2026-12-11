export const normalizeArabicText = (text = '') =>
  text
    .toString()
    .trim()
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي');

export const matchesSearch = (value, query) =>
  normalizeArabicText(value).includes(normalizeArabicText(query));

