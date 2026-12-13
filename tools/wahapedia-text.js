// Shared helper: convert Wahapedia HTML rules text into New Recruit markup (^^**KEYWORD**^^, **bold**, ▪ bullets).
const conv = s => String(s || '')
  .replace(/<span class="kwb">([^<]*)<\/span>(?:\s*<span class="kwb">([^<]*)<\/span>)?(?:\s*<span class="kwb">([^<]*)<\/span>)?(?:\s*<span class="kwb">([^<]*)<\/span>)?/g, (m, ...g) => '^^**' + g.slice(0, 4).filter(Boolean).join(' ') + '**^^')
  .replace(/<\/?b>/g, '**').replace(/<\/?(i|u)>/g, '').replace(/<div[^>]*>|<\/div>/g, '')
  .replace(/<ul>/g, '\n').replace(/<\/ul>/g, '\n').replace(/<li>/g, '\n▪ ').replace(/<\/li>/g, '')
  .replace(/<br\s*\/?>/g, '\n').replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/ +([,.;:])/g, '$1').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').replace(/^\n+|\n+$/g, '').replace(/ {2,}/g, ' ');
module.exports = { conv };
