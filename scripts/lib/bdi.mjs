/* bdi.mjs — عزل المدى الرقمي (٦–٨، ٠٧:٠٠–١٦:٠٠) في نص عربي.
   السبب: الشرطة بين رقمين عربيين بتتعامل محايدة في RTL، فالرقم التاني بيتحط
   على الشمال والمدى بيتقري من الكبير للصغير. الوسم bdi dir=ltr لوحده مش كفاية
   (اتقاس بالبكسل)، فلازم محرف LRM (U+200E) قبل الشرطة وبعدها كمان. */

const RANGE = /([\u0660-\u0669]+(?::[\u0660-\u0669]+)?)\s*–\s*([\u0660-\u0669]+(?::[\u0660-\u0669]+)?)/g;

export function bdiRanges(text) {
  return String(text).replace(RANGE, '<bdi dir="ltr">$1\u200e–\u200e$2</bdi>');
}

/* نفس الفكرة للكانفس: محارف العزل LRI/PDI بدل وسم HTML. */
export function isolateRanges(text) {
  return String(text).replace(RANGE, '\u2066$1\u200e–\u200e$2\u2069');
}
