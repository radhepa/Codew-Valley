/** Small cut-paper illustrations also used on Asha's map marker. */
export const FOX_SIGN=`<svg viewBox="0 0 64 64" aria-hidden="true" class="fox-sign">
  <path fill="#341928" d="M3 3 23 13 32 12 41 13 61 3 57 31 61 39 43 48 32 55 21 48 3 39 7 31Z"/>
  <path fill="#008582" stroke="#341928" stroke-width="2" d="M12 45 31 49 52 44 51 54 31 60 17 54Z"/>
  <path fill="#ffae21" stroke="#642830" stroke-width="2" d="M32 49 38 55 32 63 26 55Z"/>
  <path fill="#ee6627" d="m7 8 5 25-6 5 18 8 8 6 8-6 18-8-6-5 5-25-16 9-9-2-9 2Z"/>
  <path fill="#ffb449" d="M9 11 23 19 32 16 41 19 55 11 40 25 32 42 26 25Z"/>
  <path fill="#723533" d="M11 15 20 21 13 28 M53 15 44 21 51 28"/>
  <path fill="#ffedc4" d="M7 38 14 33 25 35 32 43 39 35 50 33 57 38 39 46 32 51 25 46Z"/>
  <path fill="#281927" d="M17 28 22 26 26 30 26 37 21 37 18 35ZM47 28 42 26 38 30 38 37 43 37 46 35ZM27 41 37 41 38 43 32 48 26 43Z"/>
  <path fill="white" d="M21 29h3v3h-3zM40 29h3v3h-3z"/>
</svg>`;

const shapes=[
  '<path d="M23 36C3 36 3 16 39 7Q43 33 23 36Z M9 43 32 16M24 26 24 17M19 32 30 32"/>',
  '<path d="M24 5C21 14 9 21 9 30A15 15 0 0 0 39 30C39 21 28 14 24 5Z M16 31Q17 37 23 37"/>',
  '<path d="m24 2 5 11 11-5-5 12 11 4-11 5 5 11-11-5-5 11-5-11-11 5 5-11-11-5 11-4L8 8l11 5Z"/><circle cx="24" cy="24" r="7"/>',
  '<path d="M28 4A20 20 0 1 0 44 32 16 16 0 0 1 28 4Z M36 9 38 16 44 18 38 20 36 26 34 20 28 18 34 16Z"/>',
  '<path d="m24 2 6 14 15 2-11 10 3 16-13-8-13 8 3-16L3 18l15-2Z M24 14 24 29"/>',
];
export function crest(region:number) {
  return `<svg class="trail-crest" viewBox="0 0 48 48" aria-hidden="true" fill="#ffce52" stroke="#6b361c" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">${shapes[region]}</svg>`;
}
