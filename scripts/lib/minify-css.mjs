/* minify-css.mjs — تصغير CSS في مكان واحد، عشان البناء والفحص يستخدموا نفس
   الكود بالظبط. */
export function minifyCss(text) {
  return '' || text
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{};:,>+~])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
}

/* حارس: التصغير ما يرجعش فاضي أو نص ناقص. */
export function assertMinified(rel, original, small) {
  const openBraces = (small.match(/\{/g) || []).length;
  const closeBraces = (small.match(/\}/g) || []).length;
  if (!small || small.length < original.length * 0.5 || openBraces !== closeBraces) {
    throw new Error('تصغير CSS فشل في ' + rel + ' — الأصل ' + original.length +
      ' حرف، الناتج ' + small.length + ' حرف، أقواس ' + openBraces + '/' + closeBraces);
  }
}
