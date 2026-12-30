import { COUNCIL } from "./council.ts";

/** The snake on the students’ cap pins, sized to read at the map’s smallest zoom. */
export const ORDER_SIGN=`<svg class="order-sign" aria-hidden="true" viewBox="0 0 64 64">
  <path fill="#774221" stroke="#45252a" stroke-width="2" stroke-linejoin="round" d="M4 12 30 3 60 11 58 37 51 48 32 62 13 49 6 38Z"/>
  <path fill="#f8b549" d="M5 12 32 4 59 12 57 35 50 46 32 59 14 46 7 35Z"/>
  <path fill="#ffe990" d="M6 12 32 4 59 12 52 15 33 11 12 18Z"/>
  <path fill="#1e3552" d="M11 16 32 10 54 16 51 35 46 43 32 53 18 43 13 35Z"/>
  <path fill="#315473" d="M12 16 32 10 32 53 18 43 13 35Z"/>
  <path fill="#ffc751" stroke="#522d27" stroke-width="1.3" stroke-linejoin="round" d="M23 44Q43 45 43 34C43 26 28 30 28 24Q28 21 34 22L38 25 47 22 41 16 34 16C13 16 14 31 30 33Q46 35 23 44Z"/>
  <path fill="#fff3bb" d="M21 25Q19 18 32 17H41L43 19H32Q24 19 21 25Z"/>
  <circle cx="40" cy="20" r="1.6" fill="#422324"/>
  <path stroke="#62351e" stroke-width="1.4" fill="#58dfcd" d="m32 47 5 6-5 7-5-7Z"/>
</svg>`;


// Enamel cap pins. Silhouettes match a detail on each teacher’s hat.
const stamps=[
  `<path fill="#86cc6e" d="M31 47Q15 51 10 36L23 39ZM33 47Q49 51 53 36L41 39Z"/>
    <path fill="#f16878" d="M32 43 19 38 14 24 21 14 27 18 32 10 40 17 46 14 50 25 45 37Z"/>
    <path fill="#ffada1" d="M32 40 20 21 30 24 36 16 42 23Z"/><path fill="#ffe19a" d="M31 39 27 30 34 26 37 31Z"/>`,
  `<path fill="#ff6e27" d="M30 50Q11 45 19 28L23 32 30 11 38 19 40 28 44 22Q54 44 32 50Z"/>
    <path fill="#ffc34e" d="M33 49Q18 41 29 29L30 32 35 24 42 39Z"/><path fill="#fff7bd" d="M33 47 29 41 34 34 38 42Z"/>`,
  `<path fill="#dfefe7" d="M11 51 20 38 17 27 26 16 27 24 31 13 50 10 51 23 42 28 47 28 40 35 31 34 35 40 23 41Z"/>
    <path fill="#68bcc8" d="M15 49 43 17 29 37 36 38 23 42Z"/>`,
  `<path fill="#59e2d7" d="M13 37 16 23 32 10 47 22 51 37 32 51Z"/>
    <path fill="#159cb9" d="M13 37 27 32 32 51 47 22 51 37 32 51Z"/>
    <path fill="#c6fff3" d="M16 23 32 10 29 25 22 31Z"/>
    <path fill="#fff4c2" d="m41 15 3-8 2 8 8 3-8 2-2 9-3-9-8-2Z"/>`,
  `<path fill="#ffd276" d="M44 14A20 20 0 1 0 50 37A16 16 0 0 1 44 14Z"/>
    <path fill="#fff2bf" d="M43 20 46 27 54 29 46 32 43 40 40 32 33 29 40 27Z"/>
    <path fill="#aa85fe" d="M17 32Q21 46 32 48L23 41Z"/>`,
  `<path fill="#b66539" d="M11 17 27 13 32 17 38 13 53 17V47L38 43 32 47 27 43 11 47Z"/>
    <path fill="#ffdd91" d="M14 14 27 11 32 15 38 11 50 14V40L38 37 32 41 27 37 14 40Z"/>
    <path fill="none" d="M32 16V41M18 22 27 20M18 28 27 26M18 34 27 32M37 22 46 23M37 29 46 30"/>`,
  `<path fill="#ffc751" d="M32 5 37 20 49 14 44 27 58 32 44 37 49 50 37 44 32 58 27 44 14 50 20 37 6 32 20 27 14 14 27 20Z"/>
    <circle cx="32" cy="32" r="11" fill="#ff9829"/><path fill="#fff3b5" d="M32 17 37 29 44 32 36 35 32 44 29 35 19 32 29 28Z"/>`,
];
export function pin(i:number,earned=false) {
  const m=COUNCIL[i];
  return `<svg class="order-pin" viewBox="0 0 64 64" aria-hidden="true" stroke="#582c23" stroke-width="1.75" stroke-linejoin="round">
    <path fill="${earned?"#ffca4c":"#c99a64"}" d="M32 1 50 6 62 23 61 43 48 57 32 63 16 57 3 43 2 23 14 6Z"/>
    <path fill="${m.ink}" d="M32 6 49 11 57 23 56 40 45 53 32 57 18 53 7 40 7 24 17 11Z"/>
    <path stroke="#ffe291" fill="none" d="M4 26 16 8 32 4 48 8 57 19"/>
    ${stamps[i]}${earned?'<path fill="#59ece4" d="M32 49 38 56 32 63 26 56Z"/>':""}</svg>`;
}
const elements={
  leaf:`<path fill="#9bd147" d="M9 54 14 45 11 27 22 15 53 8 50 31 37 46 20 49Z"/><path stroke="#498454" fill="#81bd46" d="M15 49 43 18 28 40 39 38Z"/>`,
  fire:stamps[1],rain:stamps[3],nova:stamps[6],veil:stamps[4],
  focus:'<path fill="#37b69d" d="M31 5 54 31 31 60 10 31Z"/><path fill="#ffd87a" d="M31 16 45 31 31 48 18 31Z"/>',
  star:'<path fill="#ffbe39" d="M32 3 41 22 61 25 47 39 51 60 32 50 12 60 16 39 2 25 23 22Z"/><path fill="#fff2a0" stroke="none" d="m31 9 3 18-23 2 14-4Z"/>',
  heart:'<path fill="#e83c4f" d="M32 57 7 34 5 19 14 10 24 10 32 17 40 10 51 10 60 19 58 34Z"/><path stroke="none" fill="#ffad9f" d="M9 24 17 14 23 15 12 30Z"/>',
};
export function emblem(icon:keyof typeof elements){
  return `<svg class="order-symbol" viewBox="0 0 64 64" aria-hidden="true" stroke="#55232a" stroke-width="3" stroke-linejoin="round">${elements[icon]}</svg>`;
}
