/*
 * Crimson Stream — Proprietary & Confidential
 * Copyright (c) 2026 محمد. All rights reserved.
 * Unauthorized copying, sharing or use of this file, by any means, is strictly prohibited.
 */
/* The identity (brand/BRAND.md, 2026-11-29): the crimson eye in place of the old three-tomoe mark, which belonged to someone
   else. A lid of two curves meeting at sharp points, an iris that is a ring with one gap (it turns as the loading ring), and a
   play triangle for the pupil. The name is drawn (the wordmark), never typed in a font. And the opening: each time the app
   starts, the eye opens, blinks, and the screen goes in through its pupil to the first page (CS.intro). */
(function () {
  var RED = '#ED0B18', BONE = '#F5F3F3', NIGHT = '#080205', EMBER = '#21090F';
  var LID = 'M-100 0 Q0 -86 100 0 Q0 86 -100 0 Z';
  var PLAY = 'M-9 -14 Q-9 -17 -6.4 -15.6 L13.2 -2.4 Q15.6 0 13.2 2.4 L-6.4 15.6 Q-9 17 -9 14 Z';
  var GAP = 34, DASH = (2 * Math.PI * 31 - GAP).toFixed(2) + ' ' + GAP;

  /* the eye as an SVG string. opts.lid false: the pupil mark alone (for small places and the spinner); opts.spin: the iris turns
     (.cs-iris). No ids and no gradients, so copies never lose their colours when one screen is hidden */
  CS.eyeSvg = function (opts) {
    opts = opts || {};
    var lid = opts.lid !== false, spin = !!opts.spin;
    var ring = '<circle r="31" fill="none" stroke="' + RED + '" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + DASH + '"' +
      (spin ? ' class="cs-iris"' : ' transform="rotate(-62)"') + '/>';
    var play = '<path d="' + PLAY + '" fill="' + (lid ? RED : BONE) + '"/>';
    if (!lid) return '<svg viewBox="-40 -40 80 80" aria-hidden="true">' + (spin ? '<circle r="31" fill="none" stroke="' + EMBER + '" stroke-width="10"/>' : '') + ring + play + '</svg>';
    return '<svg viewBox="-106 -50 212 100" aria-hidden="true"><path d="' + LID + '" fill="none" stroke="' + BONE + '" stroke-width="7" stroke-linejoin="miter" stroke-miterlimit="10"/>' + ring + play + '</svg>';
  };

  /* the spinner: the pupil mark, its iris turning */
  CS.spinner = function (text) {
    return CS.h('div.spin-wrap.inline', null, [CS.h('div.eye-spin', { html: CS.eyeSvg({ lid: false, spin: true }) }), text ? CS.h('div.spin-text', { text: text }) : null]);
  };

  /* the drawn name: «CRIMSON · STREAM» on one line for the top bar (brand/logo/crimson-stream-wordmark-oneline.svg), and the main
     one, STREAM between two crimson hairlines, where the name stands large (the sign-in; brand/logo/crimson-stream-wordmark.svg) */
  var WORDMARK = '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 1549 156"><g transform="translate(18 18)"><g transform="translate(0 0) scale(1.5384615384615385) translate(4 -26)"><path d="M71.40 70.80L72.20 70.80L73.10 88Q70.90 91.70 67.20 94.70Q63.50 97.70 58 99.55Q52.50 101.40 45 101.40L45 101.40Q32.80 101.30 23.65 96.95Q14.50 92.60 9.50 84.50Q4.50 76.40 4.50 64.90L4.50 64.90Q4.50 53.70 9.40 45.55Q14.30 37.40 23.45 33Q32.60 28.60 45.30 28.60L45.30 28.60Q53.30 28.60 59.65 30.20Q66 31.80 70.30 34.10L70.30 34.10L70.40 51.20L69.50 51.20Q66.80 41.30 60.70 37.05Q54.60 32.80 46.40 32.80L46.40 32.80Q38.40 32.80 32.70 36.70Q27 40.60 23.90 47.70Q20.80 54.80 20.80 64.70L20.80 64.70Q20.80 74.60 23.75 81.80Q26.70 89 32.15 93Q37.60 97 45 97.20L45 97.20Q52.70 97.20 58 94.70Q63.30 92.20 66.55 86.40Q69.80 80.60 71.40 70.80L71.40 70.80ZM106.20 92.70L106.20 92.70L106.20 37.30Q106.10 34.70 104.25 32.85Q102.40 31 99.80 31L99.80 31L98.50 31L98.50 30L132.80 30Q137.30 30 141.60 31Q145.90 32 149.25 34.20Q152.60 36.40 154.60 40Q156.60 43.60 156.60 48.90L156.60 48.90Q156.60 53.10 154.85 57.25Q153.10 61.40 149.50 64.35Q145.90 67.30 140.20 67.90L140.20 67.90Q143.40 68.90 146.05 71.50Q148.70 74.10 150.40 76.70L150.40 76.70Q150.50 76.90 151.55 78.50Q152.60 80.10 154.15 82.45Q155.70 84.80 157.40 87.20Q159.10 89.60 160.50 91.40L160.50 91.40Q162.70 94.10 164.50 95.75Q166.30 97.40 168.30 98.15Q170.30 98.90 172.90 99L172.90 99L172.90 100L163.10 100Q157.70 100 153.30 99.05Q148.90 98.10 145.50 95.80Q142.10 93.50 139.60 89.60L139.60 89.60Q138.80 88.40 137.85 86.55Q136.90 84.70 135.90 82.60Q134.90 80.50 133.95 78.55Q133 76.60 132.30 75Q131.60 73.40 131.30 72.50L131.30 72.50Q130 69.30 128.25 67.70Q126.50 66.10 124.50 65.80L124.50 65.80L124.50 64.80L127.60 64.80Q130.30 64.80 132.85 63.70Q135.40 62.60 137.40 60.10Q139.40 57.60 140.20 53.20L140.20 53.20Q140.40 52.30 140.55 51.10Q140.70 49.90 140.60 48.40L140.60 48.40Q140.30 41.20 137 37.85Q133.70 34.50 128.80 34.40L128.80 34.40Q127.40 34.30 125.75 34.35Q124.10 34.40 122.80 34.40L122.80 34.40L121.20 34.40L121.20 92.70Q121.20 95.30 123.10 97.15Q125 99 127.60 99L127.60 99L128.80 99L128.80 100L98.50 100L98.50 99L99.80 99Q102.40 99 104.25 97.15Q106.10 95.30 106.20 92.70ZM196.60 92.70L196.60 92.70L196.60 37.30Q196.50 34.70 194.65 32.85Q192.80 31 190.20 31L190.20 31L188.90 31L188.90 30L219.30 30L219.30 31L218 31Q215.40 31 213.55 32.85Q211.70 34.70 211.60 37.30L211.60 37.30L211.60 92.70Q211.70 95.30 213.55 97.15Q215.40 99 218 99L218 99L219.30 99L219.30 100L188.90 100L188.90 99L190.20 99Q192.80 99 194.65 97.15Q196.50 95.30 196.60 92.70ZM287.70 79.60L317.40 28.60L318.30 28.60L326.90 93.20Q327.50 95.80 329.40 97.30L329.40 97.30Q331.50 99 334.10 99L334.10 99L335.70 99L335.70 100L305.70 100L305.70 99.10L307.20 99.10Q308.90 99.10 310 97.75Q311.10 96.40 311.10 94.80L311.10 94.80L311.10 94.50L307.20 58.60L288.50 91L287.50 92.70Q286.50 94.50 285.55 97Q284.60 99.50 284.60 102L284.60 102L283.60 102L257.90 58.80L254.00 94.50L254.00 94.80Q254.00 96.40 255.15 97.75Q256.30 99.10 257.90 99.10L257.90 99.10L259.40 99.10L259.40 100L238.50 100L238.50 99L240.10 99Q242.80 99 244.90 97.30L244.90 97.30Q246.70 96 247.20 93.60L247.20 93.60L255.70 28.60L256.60 28.60L287.70 79.60ZM378.40 28.60L378.40 28.60Q380.40 28.60 383.35 28.80Q386.30 29 389.50 29.30L389.50 29.30Q390.60 29.50 391.60 29.60L391.60 29.60L398.30 29.60L398.20 30.80Q398.20 30.80 398.20 30.80L398.20 30.80L397 44.30L396 44.30Q396 39.10 392.15 35.95Q388.30 32.80 381.90 32.80L381.90 32.80Q376.10 32.80 372.55 35.60Q369 38.40 368.80 42.40L368.80 42.40Q368.70 45.40 370.70 47.60Q372.70 49.80 375.80 51.70L375.80 51.70L394.90 64.10Q399.50 66.70 401.85 70.90Q404.20 75.10 403.90 80.70L403.90 80.70Q403.40 90.50 396.40 95.95Q389.40 101.40 377.40 101.40L377.40 101.40Q373 101.40 368.85 100.65Q364.70 99.90 361.50 98.55Q358.30 97.20 356.40 95.30L356.40 95.30Q355.60 93.10 355.70 90Q355.80 86.90 356.65 83.70Q357.50 80.50 358.80 78.40L358.80 78.40L359.70 78.40Q359.30 83.50 361.55 87.85Q363.80 92.20 368.15 94.75Q372.50 97.30 378.50 97.20L378.50 97.20Q385.10 97.10 388.70 93.85Q392.30 90.60 392.30 86L392.30 86Q392.30 82.90 390.45 80.40Q388.60 77.90 384.40 75.60L384.40 75.60L366.90 64Q361.60 61 359.20 56.30Q356.80 51.60 357.30 46.10L357.30 46.10Q357.80 40.90 360.40 36.95Q363 33 367.55 30.80Q372.10 28.60 378.40 28.60ZM468.70 28.60L468.70 28.60Q480.70 28.60 489.55 33.05Q498.40 37.50 503.25 45.60Q508.10 53.70 508.10 65L508.10 65Q508.10 76.20 503.25 84.35Q498.40 92.50 489.55 96.95Q480.70 101.40 468.70 101.40L468.70 101.40Q456.70 101.40 447.85 96.95Q439 92.50 434.20 84.40Q429.40 76.30 429.40 65L429.40 65Q429.40 53.80 434.20 45.65Q439 37.50 447.85 33.05Q456.70 28.60 468.70 28.60ZM468.70 97.20L468.70 97.20Q475.80 97.20 480.90 93.25Q486 89.30 488.80 82.10Q491.60 74.90 491.60 65L491.60 65Q491.60 55.10 488.80 47.90Q486 40.70 480.90 36.75Q475.80 32.80 468.70 32.80L468.70 32.80Q461.70 32.80 456.55 36.75Q451.40 40.70 448.60 47.90Q445.80 55.10 445.80 65L445.80 65Q445.80 74.90 448.60 82.10Q451.40 89.30 456.55 93.25Q461.70 97.20 468.70 97.20ZM538.20 28.50L539.20 28.50L589.70 76.60L589.70 37.10Q589.60 34.50 587.85 32.75Q586.10 31 583.50 31L583.50 31L581.60 31L581.60 30L611.90 30L611.90 31L610.10 31Q607.60 31 605.80 32.75Q604 34.50 603.90 37.10L603.90 37.10L603.90 88.60Q603.90 92.30 604.20 95.25Q604.50 98.20 604.80 99.80L604.80 99.80L605.10 101.40L604.20 101.40L553.60 53.30L553.70 92.90L553.70 92.90Q553.70 95.40 555.50 97.20Q557.30 99 559.80 99L559.80 99L561.70 99L561.70 100L531.40 100L531.40 99L533.30 99Q535.80 99 537.60 97.20Q539.40 95.40 539.40 92.90L539.40 92.90L539.40 41Q539.40 35.40 538.80 31.90L538.80 31.90L538.20 28.50Z" fill="#F5F3F3"/><g transform="translate(644.9 50) scale(0.5)"><path d="M21.51 28.60L21.51 28.60Q23.41 28.60 26.01 28.80Q28.61 29 31.31 29.30L31.31 29.30Q32.21 29.50 33.11 29.60L33.11 29.60L39.01 29.60L38.91 31.70L38.81 31.70L38.11 43.50L37.11 43.50Q37.11 38.40 33.46 35.40Q29.81 32.40 24.01 32.40Q18.21 32.40 14.76 35.40Q11.31 38.40 11.21 42.70L11.21 42.70Q11.01 45.20 12.66 47.55Q14.31 49.90 17.11 51.90L17.11 51.90L36.41 66.20Q40.51 68.90 42.41 72.75Q44.31 76.60 44.11 81.40L44.11 81.40Q43.81 90.60 37.46 96Q31.11 101.40 20.21 101.40L20.21 101.40Q16.51 101.40 12.66 100.75Q8.81 100.10 5.61 98.75Q2.41 97.40 0.51 95.50L0.51 95.50Q-0.09 93.50 0.01 90.65Q0.11 87.80 0.81 84.75Q1.51 81.70 2.51 79.60L2.51 79.60L3.41 79.60Q3.01 84.70 5.11 88.85Q7.21 93 11.26 95.35Q15.31 97.70 20.81 97.60L20.81 97.60Q27.01 97.40 30.76 94.10Q34.51 90.80 34.51 85.60L34.51 85.60Q34.51 82.60 32.91 80.15Q31.31 77.70 27.91 75.70L27.91 75.70L9.81 62Q5.21 59 3.26 54.75Q1.31 50.50 1.61 45.90L1.61 45.90Q1.91 41.10 4.31 37.15Q6.71 33.20 11.06 30.90Q15.41 28.60 21.51 28.60Z" fill="#ED0B18"/></g><g transform="translate(692.9666643415178 50) scale(0.5)"><path d="M61.90 28.10L61.90 28.10L61.90 43.90L60.90 43.80L60.90 42.50Q60.90 38.60 58.50 36.20Q56.10 33.80 52.20 33.70L52.20 33.70L37.10 33.70L37.10 92.70Q37.20 95.30 39.05 97.15Q40.90 99 43.50 99L43.50 99L44.80 99L44.80 100L17.20 100L17.20 99L18.50 99Q21.10 99 22.95 97.15Q24.80 95.30 24.90 92.70L24.90 92.70L24.90 33.70L9.70 33.70Q5.80 33.80 3.40 36.20Q1 38.60 1 42.50L1 42.50L1 43.80L0 43.90L0 28.10Q1 28.50 3.05 28.90Q5.10 29.30 7.60 29.60Q10.10 29.90 12.20 29.90L12.20 29.90L49.70 29.90Q51.90 29.90 54.35 29.60Q56.80 29.30 58.90 28.90Q61 28.50 61.90 28.10Z" fill="#ED0B18"/></g><g transform="translate(749.9166643415178 50) scale(0.5)"><path d="M7.70 92.70L7.70 92.70L7.70 37.30Q7.60 34.70 5.75 32.85Q3.90 31 1.30 31L1.30 31L0 31L0 30L31.90 30Q36.40 30 40.45 31.10Q44.50 32.20 47.60 34.50Q50.70 36.80 52.45 40.35Q54.20 43.90 54.20 48.80L54.20 48.80Q54.20 53.20 52.30 57.50Q50.40 61.80 46.70 64.65Q43 67.50 37.60 67.90L37.60 67.90Q40.30 68.80 42.75 71.25Q45.20 73.70 46.80 76.10L46.80 76.10Q46.90 76.20 48.05 77.95Q49.20 79.70 50.90 82.20Q52.60 84.70 54.45 87.20Q56.30 89.70 57.70 91.40L57.70 91.40Q59.90 94 61.75 95.65Q63.60 97.30 65.70 98.15Q67.80 99 70.50 99L70.50 99L70.50 100L62.20 100Q57 100 52.95 98.90Q48.90 97.80 45.90 95.60Q42.90 93.40 40.70 90.10L40.70 90.10Q40.10 89.20 39 87.35Q37.90 85.50 36.60 83.20Q35.30 80.90 34.05 78.75Q32.80 76.60 31.95 74.90Q31.10 73.20 30.80 72.50L30.80 72.50Q29.20 69.60 27.30 67.80Q25.40 66 23.20 65.80L23.20 65.80L23.20 64.80Q23.40 64.80 24.50 64.85Q25.60 64.90 27 64.80L27 64.80Q29.70 64.70 32.45 63.80Q35.20 62.90 37.40 60.45Q39.60 58 40.60 53.60L40.60 53.60Q40.80 52.70 41 51.30Q41.20 49.90 41.10 48.40L41.10 48.40Q40.80 41.40 37.50 37.80Q34.20 34.20 29.10 34L29.10 34Q27.20 33.90 25.10 33.95Q23 34 21.50 34L21.50 34L19.90 34L19.90 92.70Q19.90 95.30 21.80 97.15Q23.70 99 26.30 99L26.30 99L27.50 99L27.50 100L0 100L0 99L1.30 99Q3.90 99 5.75 97.15Q7.60 95.30 7.70 92.70Z" fill="#ED0B18"/></g><g transform="translate(811.1666643415178 50) scale(0.5)"><path d="M52.40 81L53.40 81L48.40 100L0 100L0 99L1.30 99Q3.90 99 5.75 97.15Q7.60 95.30 7.70 92.70L7.70 92.70L7.70 37.30Q7.60 34.70 5.75 32.85Q3.90 31 1.30 31L1.30 31L0 31L0 30L35.10 30Q37.30 30 39.75 29.70Q42.20 29.40 44.30 29Q46.40 28.60 47.30 28.20L47.30 28.20L47.30 44L46.30 44L46.30 42.60Q46.30 38.80 43.90 36.30L43.90 36.30Q41.90 34.30 38.80 33.90L38.80 33.90L19.90 33.90L19.90 63.60L34.30 63.60Q37.40 63.50 39.50 61.40Q41.60 59.30 41.60 56.20L41.60 56.20L41.60 55.20L42.60 55.20L42.60 75.80L41.60 75.80L41.60 74.70Q41.60 71.60 39.50 69.50Q37.40 67.40 34.30 67.40L34.30 67.40L19.90 67.40L19.90 96.10L33.30 96.10Q38.40 96.10 42.10 94.25Q45.80 92.40 48.30 88.95Q50.80 85.50 52.40 81L52.40 81Z" fill="#ED0B18"/></g><g transform="translate(863.8666643415179 50) scale(0.5)"><path d="M36.90 28.20L37.80 28.20L66.70 93.20Q68.20 96.20 70.50 97.50L70.50 97.50Q72.90 99 75.20 99L75.20 99L76 99L76 100L47.30 100L47.30 99L48.20 99Q50.10 99 51.60 97.30L51.60 97.30Q53.00 95.80 52.10 93L52.10 93L46.60 78.80L21.90 78.80L16.30 92.70L16.30 92.70Q15.50 94.70 16 96.10Q16.50 97.50 17.70 98.25Q18.90 99 20.10 99L20.10 99L21 99L21 100L0 100L0 99L0.90 99Q3.20 99 5.70 97.50L5.70 97.50Q7.80 96.30 9.30 93.50L9.30 93.50L32.40 40.40Q32.60 40 33.25 38.45Q33.90 36.90 34.75 34.90Q35.60 32.90 36.20 31.05Q36.80 29.20 36.90 28.20L36.90 28.20ZM45.10 75L34.50 47.90L23.50 75L45.10 75Z" fill="#ED0B18"/></g><g transform="translate(927.8666643415179 50) scale(0.5)"><path d="M47.80 82.40L76.80 28.60L77.70 28.60L86 92.70L86 92.70Q86.50 95.70 88.55 97.35Q90.60 99 93.30 99L93.30 99L94.90 99L94.90 100L67.60 100L67.60 99.10L69.10 99.10Q70.80 99.10 71.90 97.75Q73 96.40 73 94.80L73 94.80L73 94.30L73 94.30L68.90 54.40L49.40 91L48.50 92.70Q47.60 94.50 46.70 97Q45.80 99.50 45.70 101.80L45.70 101.80L44.70 101.80L19.10 54.70L15 94.30L15 94.30L15 94.80Q15 96.40 16.15 97.75Q17.30 99.10 18.90 99.10L18.90 99.10L20.40 99.10L20.40 100L0 100L0 99L1.60 99Q4.30 99 6.40 97.35Q8.50 95.70 8.90 92.70L8.90 92.70L8.90 92.70L16.90 28.60L17.90 28.60L47.80 82.40Z" fill="#ED0B18"/></g></g></g></svg>';
  var WORDMARK_STACK = '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 1274 288"><g transform="translate(24 24)"><g transform="translate(0 0) scale(1.9672131147540983) translate(4 -26)"><path d="M71.40 70.80L72.20 70.80L73.10 88Q70.90 91.70 67.20 94.70Q63.50 97.70 58 99.55Q52.50 101.40 45 101.40L45 101.40Q32.80 101.30 23.65 96.95Q14.50 92.60 9.50 84.50Q4.50 76.40 4.50 64.90L4.50 64.90Q4.50 53.70 9.40 45.55Q14.30 37.40 23.45 33Q32.60 28.60 45.30 28.60L45.30 28.60Q53.30 28.60 59.65 30.20Q66 31.80 70.30 34.10L70.30 34.10L70.40 51.20L69.50 51.20Q66.80 41.30 60.70 37.05Q54.60 32.80 46.40 32.80L46.40 32.80Q38.40 32.80 32.70 36.70Q27 40.60 23.90 47.70Q20.80 54.80 20.80 64.70L20.80 64.70Q20.80 74.60 23.75 81.80Q26.70 89 32.15 93Q37.60 97 45 97.20L45 97.20Q52.70 97.20 58 94.70Q63.30 92.20 66.55 86.40Q69.80 80.60 71.40 70.80L71.40 70.80ZM106.20 92.70L106.20 92.70L106.20 37.30Q106.10 34.70 104.25 32.85Q102.40 31 99.80 31L99.80 31L98.50 31L98.50 30L132.80 30Q137.30 30 141.60 31Q145.90 32 149.25 34.20Q152.60 36.40 154.60 40Q156.60 43.60 156.60 48.90L156.60 48.90Q156.60 53.10 154.85 57.25Q153.10 61.40 149.50 64.35Q145.90 67.30 140.20 67.90L140.20 67.90Q143.40 68.90 146.05 71.50Q148.70 74.10 150.40 76.70L150.40 76.70Q150.50 76.90 151.55 78.50Q152.60 80.10 154.15 82.45Q155.70 84.80 157.40 87.20Q159.10 89.60 160.50 91.40L160.50 91.40Q162.70 94.10 164.50 95.75Q166.30 97.40 168.30 98.15Q170.30 98.90 172.90 99L172.90 99L172.90 100L163.10 100Q157.70 100 153.30 99.05Q148.90 98.10 145.50 95.80Q142.10 93.50 139.60 89.60L139.60 89.60Q138.80 88.40 137.85 86.55Q136.90 84.70 135.90 82.60Q134.90 80.50 133.95 78.55Q133 76.60 132.30 75Q131.60 73.40 131.30 72.50L131.30 72.50Q130 69.30 128.25 67.70Q126.50 66.10 124.50 65.80L124.50 65.80L124.50 64.80L127.60 64.80Q130.30 64.80 132.85 63.70Q135.40 62.60 137.40 60.10Q139.40 57.60 140.20 53.20L140.20 53.20Q140.40 52.30 140.55 51.10Q140.70 49.90 140.60 48.40L140.60 48.40Q140.30 41.20 137 37.85Q133.70 34.50 128.80 34.40L128.80 34.40Q127.40 34.30 125.75 34.35Q124.10 34.40 122.80 34.40L122.80 34.40L121.20 34.40L121.20 92.70Q121.20 95.30 123.10 97.15Q125 99 127.60 99L127.60 99L128.80 99L128.80 100L98.50 100L98.50 99L99.80 99Q102.40 99 104.25 97.15Q106.10 95.30 106.20 92.70ZM196.60 92.70L196.60 92.70L196.60 37.30Q196.50 34.70 194.65 32.85Q192.80 31 190.20 31L190.20 31L188.90 31L188.90 30L219.30 30L219.30 31L218 31Q215.40 31 213.55 32.85Q211.70 34.70 211.60 37.30L211.60 37.30L211.60 92.70Q211.70 95.30 213.55 97.15Q215.40 99 218 99L218 99L219.30 99L219.30 100L188.90 100L188.90 99L190.20 99Q192.80 99 194.65 97.15Q196.50 95.30 196.60 92.70ZM287.70 79.60L317.40 28.60L318.30 28.60L326.90 93.20Q327.50 95.80 329.40 97.30L329.40 97.30Q331.50 99 334.10 99L334.10 99L335.70 99L335.70 100L305.70 100L305.70 99.10L307.20 99.10Q308.90 99.10 310 97.75Q311.10 96.40 311.10 94.80L311.10 94.80L311.10 94.50L307.20 58.60L288.50 91L287.50 92.70Q286.50 94.50 285.55 97Q284.60 99.50 284.60 102L284.60 102L283.60 102L257.90 58.80L254.00 94.50L254.00 94.80Q254.00 96.40 255.15 97.75Q256.30 99.10 257.90 99.10L257.90 99.10L259.40 99.10L259.40 100L238.50 100L238.50 99L240.10 99Q242.80 99 244.90 97.30L244.90 97.30Q246.70 96 247.20 93.60L247.20 93.60L255.70 28.60L256.60 28.60L287.70 79.60ZM378.40 28.60L378.40 28.60Q380.40 28.60 383.35 28.80Q386.30 29 389.50 29.30L389.50 29.30Q390.60 29.50 391.60 29.60L391.60 29.60L398.30 29.60L398.20 30.80Q398.20 30.80 398.20 30.80L398.20 30.80L397 44.30L396 44.30Q396 39.10 392.15 35.95Q388.30 32.80 381.90 32.80L381.90 32.80Q376.10 32.80 372.55 35.60Q369 38.40 368.80 42.40L368.80 42.40Q368.70 45.40 370.70 47.60Q372.70 49.80 375.80 51.70L375.80 51.70L394.90 64.10Q399.50 66.70 401.85 70.90Q404.20 75.10 403.90 80.70L403.90 80.70Q403.40 90.50 396.40 95.95Q389.40 101.40 377.40 101.40L377.40 101.40Q373 101.40 368.85 100.65Q364.70 99.90 361.50 98.55Q358.30 97.20 356.40 95.30L356.40 95.30Q355.60 93.10 355.70 90Q355.80 86.90 356.65 83.70Q357.50 80.50 358.80 78.40L358.80 78.40L359.70 78.40Q359.30 83.50 361.55 87.85Q363.80 92.20 368.15 94.75Q372.50 97.30 378.50 97.20L378.50 97.20Q385.10 97.10 388.70 93.85Q392.30 90.60 392.30 86L392.30 86Q392.30 82.90 390.45 80.40Q388.60 77.90 384.40 75.60L384.40 75.60L366.90 64Q361.60 61 359.20 56.30Q356.80 51.60 357.30 46.10L357.30 46.10Q357.80 40.90 360.40 36.95Q363 33 367.55 30.80Q372.10 28.60 378.40 28.60ZM468.70 28.60L468.70 28.60Q480.70 28.60 489.55 33.05Q498.40 37.50 503.25 45.60Q508.10 53.70 508.10 65L508.10 65Q508.10 76.20 503.25 84.35Q498.40 92.50 489.55 96.95Q480.70 101.40 468.70 101.40L468.70 101.40Q456.70 101.40 447.85 96.95Q439 92.50 434.20 84.40Q429.40 76.30 429.40 65L429.40 65Q429.40 53.80 434.20 45.65Q439 37.50 447.85 33.05Q456.70 28.60 468.70 28.60ZM468.70 97.20L468.70 97.20Q475.80 97.20 480.90 93.25Q486 89.30 488.80 82.10Q491.60 74.90 491.60 65L491.60 65Q491.60 55.10 488.80 47.90Q486 40.70 480.90 36.75Q475.80 32.80 468.70 32.80L468.70 32.80Q461.70 32.80 456.55 36.75Q451.40 40.70 448.60 47.90Q445.80 55.10 445.80 65L445.80 65Q445.80 74.90 448.60 82.10Q451.40 89.30 456.55 93.25Q461.70 97.20 468.70 97.20ZM538.20 28.50L539.20 28.50L589.70 76.60L589.70 37.10Q589.60 34.50 587.85 32.75Q586.10 31 583.50 31L583.50 31L581.60 31L581.60 30L611.90 30L611.90 31L610.10 31Q607.60 31 605.80 32.75Q604 34.50 603.90 37.10L603.90 37.10L603.90 88.60Q603.90 92.30 604.20 95.25Q604.50 98.20 604.80 99.80L604.80 99.80L605.10 101.40L604.20 101.40L553.60 53.30L553.70 92.90L553.70 92.90Q553.70 95.40 555.50 97.20Q557.30 99 559.80 99L559.80 99L561.70 99L561.70 100L531.40 100L531.40 99L533.30 99Q535.80 99 537.60 97.20Q539.40 95.40 539.40 92.90L539.40 92.90L539.40 41Q539.40 35.40 538.80 31.90L538.80 31.90L538.20 28.50Z" fill="#F5F3F3"/><g transform="translate(195.30000083705357 106) scale(0.36)"><path d="M21.51 28.60L21.51 28.60Q23.41 28.60 26.01 28.80Q28.61 29 31.31 29.30L31.31 29.30Q32.21 29.50 33.11 29.60L33.11 29.60L39.01 29.60L38.91 31.70L38.81 31.70L38.11 43.50L37.11 43.50Q37.11 38.40 33.46 35.40Q29.81 32.40 24.01 32.40Q18.21 32.40 14.76 35.40Q11.31 38.40 11.21 42.70L11.21 42.70Q11.01 45.20 12.66 47.55Q14.31 49.90 17.11 51.90L17.11 51.90L36.41 66.20Q40.51 68.90 42.41 72.75Q44.31 76.60 44.11 81.40L44.11 81.40Q43.81 90.60 37.46 96Q31.11 101.40 20.21 101.40L20.21 101.40Q16.51 101.40 12.66 100.75Q8.81 100.10 5.61 98.75Q2.41 97.40 0.51 95.50L0.51 95.50Q-0.09 93.50 0.01 90.65Q0.11 87.80 0.81 84.75Q1.51 81.70 2.51 79.60L2.51 79.60L3.41 79.60Q3.01 84.70 5.11 88.85Q7.21 93 11.26 95.35Q15.31 97.70 20.81 97.60L20.81 97.60Q27.01 97.40 30.76 94.10Q34.51 90.80 34.51 85.60L34.51 85.60Q34.51 82.60 32.91 80.15Q31.31 77.70 27.91 75.70L27.91 75.70L9.81 62Q5.21 59 3.26 54.75Q1.31 50.50 1.61 45.90L1.61 45.90Q1.91 41.10 4.31 37.15Q6.71 33.20 11.06 30.90Q15.41 28.60 21.51 28.60Z" fill="#F5F3F3"/></g><g transform="translate(227.18799916294643 106) scale(0.36)"><path d="M61.90 28.10L61.90 28.10L61.90 43.90L60.90 43.80L60.90 42.50Q60.90 38.60 58.50 36.20Q56.10 33.80 52.20 33.70L52.20 33.70L37.10 33.70L37.10 92.70Q37.20 95.30 39.05 97.15Q40.90 99 43.50 99L43.50 99L44.80 99L44.80 100L17.20 100L17.20 99L18.50 99Q21.10 99 22.95 97.15Q24.80 95.30 24.90 92.70L24.90 92.70L24.90 33.70L9.70 33.70Q5.80 33.80 3.40 36.20Q1 38.60 1 42.50L1 42.50L1 43.80L0 43.90L0 28.10Q1 28.50 3.05 28.90Q5.10 29.30 7.60 29.60Q10.10 29.90 12.20 29.90L12.20 29.90L49.70 29.90Q51.90 29.90 54.35 29.60Q56.80 29.30 58.90 28.90Q61 28.50 61.90 28.10Z" fill="#F5F3F3"/></g><g transform="translate(265.4719991629464 106) scale(0.36)"><path d="M7.70 92.70L7.70 92.70L7.70 37.30Q7.60 34.70 5.75 32.85Q3.90 31 1.30 31L1.30 31L0 31L0 30L31.90 30Q36.40 30 40.45 31.10Q44.50 32.20 47.60 34.50Q50.70 36.80 52.45 40.35Q54.20 43.90 54.20 48.80L54.20 48.80Q54.20 53.20 52.30 57.50Q50.40 61.80 46.70 64.65Q43 67.50 37.60 67.90L37.60 67.90Q40.30 68.80 42.75 71.25Q45.20 73.70 46.80 76.10L46.80 76.10Q46.90 76.20 48.05 77.95Q49.20 79.70 50.90 82.20Q52.60 84.70 54.45 87.20Q56.30 89.70 57.70 91.40L57.70 91.40Q59.90 94 61.75 95.65Q63.60 97.30 65.70 98.15Q67.80 99 70.50 99L70.50 99L70.50 100L62.20 100Q57 100 52.95 98.90Q48.90 97.80 45.90 95.60Q42.90 93.40 40.70 90.10L40.70 90.10Q40.10 89.20 39 87.35Q37.90 85.50 36.60 83.20Q35.30 80.90 34.05 78.75Q32.80 76.60 31.95 74.90Q31.10 73.20 30.80 72.50L30.80 72.50Q29.20 69.60 27.30 67.80Q25.40 66 23.20 65.80L23.20 65.80L23.20 64.80Q23.40 64.80 24.50 64.85Q25.60 64.90 27 64.80L27 64.80Q29.70 64.70 32.45 63.80Q35.20 62.90 37.40 60.45Q39.60 58 40.60 53.60L40.60 53.60Q40.80 52.70 41 51.30Q41.20 49.90 41.10 48.40L41.10 48.40Q40.80 41.40 37.50 37.80Q34.20 34.20 29.10 34L29.10 34Q27.20 33.90 25.10 33.95Q23 34 21.50 34L21.50 34L19.90 34L19.90 92.70Q19.90 95.30 21.80 97.15Q23.70 99 26.30 99L26.30 99L27.50 99L27.50 100L0 100L0 99L1.30 99Q3.90 99 5.75 97.15Q7.60 95.30 7.70 92.70Z" fill="#F5F3F3"/></g><g transform="translate(306.8519991629464 106) scale(0.36)"><path d="M52.40 81L53.40 81L48.40 100L0 100L0 99L1.30 99Q3.90 99 5.75 97.15Q7.60 95.30 7.70 92.70L7.70 92.70L7.70 37.30Q7.60 34.70 5.75 32.85Q3.90 31 1.30 31L1.30 31L0 31L0 30L35.10 30Q37.30 30 39.75 29.70Q42.20 29.40 44.30 29Q46.40 28.60 47.30 28.20L47.30 28.20L47.30 44L46.30 44L46.30 42.60Q46.30 38.80 43.90 36.30L43.90 36.30Q41.90 34.30 38.80 33.90L38.80 33.90L19.90 33.90L19.90 63.60L34.30 63.60Q37.40 63.50 39.50 61.40Q41.60 59.30 41.60 56.20L41.60 56.20L41.60 55.20L42.60 55.20L42.60 75.80L41.60 75.80L41.60 74.70Q41.60 71.60 39.50 69.50Q37.40 67.40 34.30 67.40L34.30 67.40L19.90 67.40L19.90 96.10L33.30 96.10Q38.40 96.10 42.10 94.25Q45.80 92.40 48.30 88.95Q50.80 85.50 52.40 81L52.40 81Z" fill="#F5F3F3"/></g><g transform="translate(342.0759991629464 106) scale(0.36)"><path d="M36.90 28.20L37.80 28.20L66.70 93.20Q68.20 96.20 70.50 97.50L70.50 97.50Q72.90 99 75.20 99L75.20 99L76 99L76 100L47.30 100L47.30 99L48.20 99Q50.10 99 51.60 97.30L51.60 97.30Q53.00 95.80 52.10 93L52.10 93L46.60 78.80L21.90 78.80L16.30 92.70L16.30 92.70Q15.50 94.70 16 96.10Q16.50 97.50 17.70 98.25Q18.90 99 20.10 99L20.10 99L21 99L21 100L0 100L0 99L0.90 99Q3.20 99 5.70 97.50L5.70 97.50Q7.80 96.30 9.30 93.50L9.30 93.50L32.40 40.40Q32.60 40 33.25 38.45Q33.90 36.90 34.75 34.90Q35.60 32.90 36.20 31.05Q36.80 29.20 36.90 28.20L36.90 28.20ZM45.10 75L34.50 47.90L23.50 75L45.10 75Z" fill="#F5F3F3"/></g><g transform="translate(385.4359991629464 106) scale(0.36)"><path d="M47.80 82.40L76.80 28.60L77.70 28.60L86 92.70L86 92.70Q86.50 95.70 88.55 97.35Q90.60 99 93.30 99L93.30 99L94.90 99L94.90 100L67.60 100L67.60 99.10L69.10 99.10Q70.80 99.10 71.90 97.75Q73 96.40 73 94.80L73 94.80L73 94.30L73 94.30L68.90 54.40L49.40 91L48.50 92.70Q47.60 94.50 46.70 97Q45.80 99.50 45.70 101.80L45.70 101.80L44.70 101.80L19.10 54.70L15 94.30L15 94.30L15 94.80Q15 96.40 16.15 97.75Q17.30 99.10 18.90 99.10L18.90 99.10L20.40 99.10L20.40 100L0 100L0 99L1.60 99Q4.30 99 6.40 97.35Q8.50 95.70 8.90 92.70L8.90 92.70L8.90 92.70L16.90 28.60L17.90 28.60L47.80 82.40Z" fill="#F5F3F3"/></g><rect x="2" y="127.9" width="171.30000083705357" height="3" fill="#ED0B18"/><rect x="441.5999991629464" y="127.9" width="171.30000083705357" height="3" fill="#ED0B18"/></g></g></svg>';
  CS.wordmarkSvg = function (kind) { return kind === 'stack' ? WORDMARK_STACK : WORDMARK; };

  /* the player's own loading eye (index.html) */
  function fillPlayerSpin() {
    Array.prototype.forEach.call(document.querySelectorAll('#player-spin .eye-spin'), function (e) { if (!e.firstChild) e.innerHTML = CS.eyeSvg({ lid: false, spin: true }); });
  }

  /* ---------- the opening ----------
     Over the app as it starts: the eye draws itself (the lids from their points, the iris turning into place, the pupil),
     its iris turns while the first page is not ready yet, it blinks once, the pupil fades as if pressed, and the screen goes in
     through the iris: the night around it grows past the edges while the first page settles from a little closer. About two
     seconds, every start. A key or a touch hurries it to its end (and goes no further). With reduced motion it only fades.
     Every moving part is its own HTML layer moved by transform and opacity only, so the graphics chip draws each frame by itself
     while the app is still busy starting (the owner, 2026-11-29: «موب سموذ ... صاير مقطعه» with SVG parts drawn by the page) */
  var EASE_OUT = 'cubic-bezier(.22,1,.36,1)';
  var intro = null;

  function readyNow() { return !!(CS.nav && CS.nav.top && CS.nav.top()); }

  function build() {
    var box = document.createElement('div');
    box.id = 'intro';
    box.setAttribute('aria-hidden', 'true');
    var w = box.style;
    w.position = 'fixed'; w.left = w.top = '0'; w.width = w.height = '100%'; w.zIndex = '9000'; w.overflow = 'hidden'; w.pointerEvents = 'auto';
    (document.body || document.documentElement).appendChild(box);
    var W = box.clientWidth || 1920, H = box.clientHeight || 1080;
    /* a third of a TV or PC screen; most of a phone held upright */
    var eyeW = Math.round(W < 900 ? W * 0.62 : Math.min(760, W * 0.36)), k = eyeW / 200, R = Math.round(26 * k);
    var lidW = Math.round(212 * k), lidH = Math.round(100 * k), half = Math.round(36 * k);
    var centred = 'width:' + 2 * half + 'px;height:' + 2 * half + 'px;margin:' + -half + 'px 0 0 ' + -half + 'px';
    box.innerHTML =
      '<div class="intro-zoom">' +
        '<div class="intro-night" style="background:radial-gradient(circle at 50% 50%, transparent ' + (R - 1) + 'px, ' + NIGHT + ' ' + R + 'px)"></div>' +
        '<div class="intro-disc" style="width:' + 2 * R + 'px;height:' + 2 * R + 'px;margin:' + -R + 'px 0 0 ' + -R + 'px"></div>' +
        '<div class="intro-eye" style="width:' + lidW + 'px;height:' + lidH + 'px;margin:' + -Math.round(lidH / 2) + 'px 0 0 ' + -Math.round(lidW / 2) + 'px">' +
          '<div class="intro-blink">' +
            '<svg class="ie-lid" viewBox="-106 -50 212 100"><path d="' + LID + '" fill="none" stroke="' + BONE + '" stroke-width="7" stroke-linejoin="miter" stroke-miterlimit="10"/></svg>' +
            /* night over the lid, drawn back to its middle: the lids grow from their two points and meet there */
            '<div class="ie-cover"></div>' +
            '<div class="ie-iris" style="' + centred + '"><svg viewBox="-36 -36 72 72"><circle r="31" fill="none" stroke="' + RED + '" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + DASH + '" transform="rotate(-62)"/></svg></div>' +
            '<div class="ie-pupil" style="' + centred + '"><svg viewBox="-36 -36 72 72"><path d="' + PLAY + '" fill="' + RED + '"/></svg></div>' +
          '</div>' +
        '</div>' +
      '</div>';
    return { box: box, W: W, H: H, R: R };
  }

  var held = []; /* every animation of the opening, cancelled at its end so none keeps a transform on the page */
  function anim(el, frames, ms, easing, delay, times) {
    if (!el || !el.animate) return null;
    var a = el.animate(frames, { duration: ms, easing: easing || 'linear', delay: delay || 0, fill: 'both', iterations: times || 1 });
    held.push(a);
    return a;
  }
  function after(a, ms, f) {
    var done = false, go = function () { if (!done) { done = true; f(); } };
    if (a) a.onfinish = go;
    setTimeout(go, ms + 120); /* in case an animation never says it ended */
  }
  /* the share of its time at which a motion on the curve cubic-bezier(c) has gone share p of its way */
  function timeFor(c, p) {
    var at = function (a, b, t) { return 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t; };
    var lo = 0, hi = 1;
    for (var i = 0; i < 32; i++) { var m = (lo + hi) / 2; if (at(c[1], c[3], m) < p) lo = m; else hi = m; }
    return at(c[0], c[2], (lo + hi) / 2);
  }
  /* once its layers are drawn: the next frame but one (or a moment, where frames are held back) */
  function onLayers(f) {
    var done = false, go = function () { if (!done) { done = true; f(); } };
    if (window.requestAnimationFrame) requestAnimationFrame(function () { requestAnimationFrame(go); });
    setTimeout(go, 120);
  }

  CS.intro = {
    /* starts the opening (once a page load; checks call it again with play) */
    play: function () {
      if (intro) return;
      var b = build(), box = b.box, q = function (s) { return box.querySelector(s); };
      var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      var stage = 'open', hurry = false, waited = 0, spinA = null, settle = [];
      intro = { box: box };

      function end() {
        held.splice(0).forEach(function (a) { try { a.cancel(); } catch (e) { /* gone with its element */ } });
        settle.forEach(function (e) { e.style.willChange = ''; });
        window.removeEventListener('keydown', key, true);
        box.removeEventListener('click', tap, true);
        if (box.parentNode) box.parentNode.removeChild(box);
        intro = null;
      }
      /* a key or a touch during the opening hurries it on, and is not passed to the page underneath */
      function key(e) { e.stopPropagation(); e.preventDefault(); hurry = true; if (stage === 'wait' && readyNow()) blink(); }
      function tap(e) { e.stopPropagation(); e.preventDefault(); hurry = true; }
      window.addEventListener('keydown', key, true);
      box.addEventListener('click', tap, true);

      if (reduce || !box.animate) {
        /* only a fade, once the first page is there */
        q('.ie-cover').style.display = 'none';
        var fade = function () {
          if (!readyNow() && waited < 8000) { waited += 100; return setTimeout(fade, 100); }
          var a = anim(box, [{ opacity: 1 }, { opacity: 0 }], 300, 'ease-out');
          after(a, 300, end);
        };
        return setTimeout(fade, 300);
      }

      /* 1. the eye draws itself: the night over the lid draws back to its middle, the iris turns into place, the pupil comes */
      q('.ie-iris').style.opacity = '0';
      q('.ie-pupil').style.opacity = '0';
      onLayers(function () {
        anim(q('.ie-cover'), [{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], 560, 'cubic-bezier(.33,0,.15,1)');
        anim(q('.ie-iris'), [{ transform: 'rotate(-138deg) scale(.6)', opacity: 0 }, { transform: 'rotate(0deg) scale(1)', opacity: 1 }], 620, EASE_OUT, 140);
        var shown = anim(q('.ie-pupil'), [{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], 380, EASE_OUT, 380);
        after(shown, 760, waitPage);
      });

      /* 2. the first page not there yet: the iris turns as the loading ring until it is (at most eight seconds) */
      function waitPage() {
        stage = 'wait';
        if (readyNow()) return blink();
        spinA = anim(q('.ie-iris'), [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], 1100, 'cubic-bezier(.45,.05,.55,.95)', 0, Infinity);
        var look = function () {
          if (stage !== 'wait') return;
          if (readyNow() || waited >= 8000) return blink();
          waited += 100;
          setTimeout(look, 100);
        };
        look();
      }

      /* 3. one blink: the lids meet in a line and open again. Meanwhile the page under it is given its own layer, so the way in
         does not wait for it to be drawn */
      function blink() {
        if (stage !== 'wait') return;
        stage = 'blink';
        if (spinA) spinA.cancel(); /* back where the opening put it */
        /* the background and the screens shown now, each full-screen on its own (#screens itself has no height: moved, it would
           become the box its fixed screens are laid out in) */
        settle = [document.getElementById('bg')].concat(Array.prototype.slice.call(document.querySelectorAll('#screens > .screen'))).filter(function (e) {
          return e && e.offsetWidth && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden';
        });
        settle.forEach(function (e) { e.style.willChange = 'transform'; });
        var close = hurry ? 70 : 120, hold = hurry ? 20 : 70, open = hurry ? 110 : 190, all = close + hold + open;
        var a = anim(q('.intro-blink'), [
          { transform: 'scaleY(1)', easing: 'cubic-bezier(.55,0,1,.45)' },
          { transform: 'scaleY(.05)', offset: close / all },
          { transform: 'scaleY(.05)', offset: (close + hold) / all, easing: EASE_OUT },
          { transform: 'scaleY(1)' }
        ], all);
        after(a, all, enter);
      }

      /* 4. in through the pupil: it fades as if pressed, and the eye grows past the edges with night inside it; only once the
         iris has passed the screen's corners does the first page come out of that night, settling from a little closer (the
         identity's review, 2026-11-29: the page seen through the small iris while the eye was still in the middle read as a fault) */
      function enter() {
        stage = 'enter';
        /* the page may have changed size since (the PC fits it to the window) */
        var w = box.clientWidth || b.W, hh = box.clientHeight || b.H;
        var far = Math.sqrt(w * w + hh * hh) / 2, f = far / b.R, S = f * 1.25;
        var ms = hurry ? 520 : 900, ZOOM = [.7, 0, .25, 1];
        /* when the iris's inner edge reaches the corners: scale f of the way from 1 to S, on the zoom's own curve */
        var reveal = 80 + Math.round(ms * timeFor(ZOOM, (f - 1) / (S - 1)));
        var fade = hurry ? 180 : 280, settleMs = hurry ? 420 : 620;
        anim(q('.ie-pupil'), [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.7)' }], 140, 'ease-out');
        anim(q('.intro-zoom'), [{ transform: 'scale(1)' }, { transform: 'scale(' + S.toFixed(2) + ')' }], ms, 'cubic-bezier(' + ZOOM.join(',') + ')', 80);
        anim(box, [{ opacity: 1 }, { opacity: 0 }], fade, 'ease-out', reveal);
        var last = null;
        settle.forEach(function (e) { last = anim(e, [{ transform: 'scale(1.08)' }, { transform: 'scale(1)' }], settleMs, EASE_OUT, reveal) || last; });
        after(last, Math.max(reveal + settleMs, ms + 80), end);
      }
    },
    playing: function () { return !!intro; }
  };

  /* ---------- the living eye (the owner, 2026-11-29: «ابي العين ... حيه كل فترة تسوي حركات حلوه ... احس معي احد») ----------
     The eye in the top bar (TV and PC) keeps company. Now and then it blinks, glances aside, looks down at the rows or turns its
     iris. It watches the poster the remote or the mouse is on, and after a moment on one it feels something about it, by the
     title's kind: hearts for a romance or a title many love, fear for horror, a tear for war or tragedy, a happy squint for a
     comedy or a cartoon, sparkles for anime and fantasy, wide eyes for action, a thoughtful look up for a mystery or a
     documentary. On the PC it follows the mouse, and the pointer resting on it makes it smile. Left alone a minute it gets
     sleepy, and wakes with a start. A click on it makes it laugh. Every motion is transform and opacity on its own small layer;
     it rests while a video plays, while the app is in the background, and with reduced motion. */
  var life = (function () {
    var eyes = [], busyUntil = 0, idleTimer = 0, dwellTimer = 0, sleepTimer = 0, asleep = null, lastPoke = Date.now();
    var felt = {}, lastMood = 0, mouseAt = 0;
    var still = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    var HEART = 'M0 4 C-7 -2 -7 -9 -2.5 -9 C-0.6 -9 0 -7.6 0 -6.6 C0 -7.6 0.6 -9 2.5 -9 C7 -9 7 -2 0 4 Z';
    var STAR = 'M0 -8 L1.6 -1.6 L8 0 L1.6 1.6 L0 8 L-1.6 1.6 L-8 0 L-1.6 -1.6 Z';
    var DROP = 'M0 -6 C2 -2 4 0.5 4 2.6 C4 4.8 2.2 6.4 0 6.4 C-2.2 6.4 -4 4.8 -4 2.6 C-4 0.5 -2 -2 0 -6 Z';

    function make() {
      var el = document.createElement('span');
      el.className = 'brand-eye live';
      var brow = '<svg viewBox="0 0 40 12"><path d="M4 6 L36 6" stroke="' + BONE + '" stroke-width="7.5" stroke-linecap="round"/></svg>';
      el.innerHTML =
        '<span class="le-glow"></span>' +
        '<span class="le-body">' +
          '<svg class="le-lid" viewBox="-106 -50 212 100"><path d="' + LID + '" fill="none" stroke="' + BONE + '" stroke-width="7" stroke-linejoin="miter" stroke-miterlimit="10"/></svg>' +
          '<span class="le-ball">' +
            '<span class="le-iris"><svg viewBox="-36 -36 72 72"><circle r="31" fill="none" stroke="' + RED + '" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + DASH + '" transform="rotate(-62)"/></svg></span>' +
            '<span class="le-pupil"><svg viewBox="-36 -36 72 72"><path d="' + PLAY + '" fill="' + RED + '"/></svg></span>' +
          '</span>' +
        '</span>' +
        '<span class="le-brow l">' + brow + '</span><span class="le-brow r">' + brow + '</span>' +
        '<span class="le-fx"></span>';
      el.addEventListener('click', function () { if (!still) hit(el); });
      el.addEventListener('mouseenter', function () { if (!still) smileAt(el); });
      eyes.push(el);
      return el;
    }

    /* the eye on the screen shown now (each screen has its own top bar) */
    function eye() {
      var top = CS.nav && CS.nav.top && CS.nav.top(), root = top && (top.el || top.root);
      eyes = eyes.filter(function (e) { return e.isConnected; });
      for (var i = eyes.length - 1; i >= 0; i--) {
        var e = eyes[i];
        if (e.offsetWidth && (!root || !root.contains || root.contains(e))) return e;
      }
      return null;
    }
    function awake() { return !still && !document.hidden && !(document.body && document.body.classList.contains('playing')); }
    function part(e, cls) { return e.querySelector('.le-' + cls); }
    /* an animation from where the part is now, so a new look never jumps */
    function move(node, to, ms, easing, keep) {
      if (!node || !node.animate) return null;
      var from = getComputedStyle(node).transform;
      if (node._a) { try { node._a.cancel(); } catch (x) { /* done */ } }
      var a = node.animate([{ transform: from === 'none' ? 'none' : from }, { transform: to }], { duration: ms, easing: easing || EASE_OUT, fill: keep ? 'forwards' : 'none' });
      node._a = keep ? a : null;
      return a;
    }
    function play(node, frames, ms, easing, delay) {
      return node && node.animate ? node.animate(frames, { duration: ms, easing: easing || 'linear', delay: delay || 0, fill: 'none' }) : null;
    }
    function busy(ms) { busyUntil = Date.now() + ms; }

    /* ---- what it does by itself ---- */
    function blink(e, twice) {
      var b = part(e, 'body');
      var frames = [{ transform: 'scaleY(1)', easing: 'cubic-bezier(.55,0,1,.45)' }, { transform: 'scaleY(.06)', offset: .3, easing: EASE_OUT }, { transform: 'scaleY(1)' }];
      play(b, frames, 260);
      if (twice) play(b, frames, 260, null, 330);
      busy(twice ? 620 : 300);
    }
    function gaze(e, dx, dy, ms) { move(part(e, 'ball'), 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)', ms || 260, EASE_OUT, true); }
    function glance(e) {
      var side = Math.random() < .5 ? -1 : 1;
      gaze(e, 7 * side, 0, 240);
      setTimeout(function () { gaze(e, -6 * side, 0, 300); }, 700);
      setTimeout(function () { gaze(e, 0, 0, 260); }, 1500);
      busy(1800);
    }
    function lookDown(e) {
      gaze(e, (Math.random() - .5) * 8, 4, 320);
      setTimeout(function () { gaze(e, 0, 0, 300); }, 1600);
      busy(1900);
    }
    function roll(e) {
      play(part(e, 'iris'), [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], 900, 'cubic-bezier(.45,.05,.55,.95)');
      busy(950);
    }
    function idle() {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(idle, 3500 + Math.random() * 5500);
      var e = eye();
      if (!e || !awake() || asleep || Date.now() < busyUntil) return;
      var r = Math.random();
      if (r < .42) blink(e, Math.random() < .25);
      else if (r < .64) glance(e);
      else if (r < .82) lookDown(e);
      else roll(e);
    }

    /* ---- watching what is chosen ---- */
    function towards(e, target) {
      var a = e.getBoundingClientRect(), b = target.getBoundingClientRect();
      if (!a.width || !b.width) return;
      var dx = (b.left + b.width / 2) - (a.left + a.width / 2), dy = (b.top + b.height / 2) - (a.top + a.height / 2);
      var span = Math.max(1, innerWidth / 2);
      gaze(e, Math.max(-1, Math.min(1, dx / span)) * 7, Math.max(-1, Math.min(1, dy / (innerHeight / 2))) * 4, 220);
    }
    var hops = []; /* when the focus last moved: many quick moves make it dizzy */
    var quickAt = 0;
    /* every poster gets a small sign that it saw it; a moment on one (0.65 s) always brings a feeling about it, picked among
       several the title fits, and not the same one twice in a row for a title (the owner, 2026-11-29: «تفاعلاته مع البطاقات قليله
       ... يمكن يطلع شيء ويمكن لا و اشكال تفاعله ... قليله») */
    function focus(el) {
      poke();
      var e = eye();
      if (!e || !awake() || asleep) return;
      clearTimeout(dwellTimer);
      if (Date.now() - mouseAt > 400) towards(e, el);
      var now = Date.now();
      hops.push(now);
      hops = hops.filter(function (t) { return now - t < 1300; });
      if (hops.length >= 7 && now > busyUntil && now - lastMood > 12000) { hops = []; lastMood = now; feel(e, 'dizzy'); return; }
      var m = el && el._meta;
      if (!m || !m.id) return;
      if (now - quickAt > 420 && now > busyUntil && Math.random() < .6) { quickAt = now; quick(e); }
      dwellTimer = setTimeout(function () {
        var t = Date.now(), cur = CS.nav && CS.nav.current && CS.nav.current();
        if (cur !== el || t - lastMood < 2000 || t < busyUntil) return;
        var list = moodsFor(m, el), was = felt[m.id];
        if (was && t - was.at < 60000 && list.length > 1) list = list.filter(function (x) { return x !== was.mood; });
        var mood = pick(list);
        felt[m.id] = { at: t, mood: mood };
        lastMood = t;
        var e2 = eye();
        if (e2) feel(e2, mood, el);
      }, 650);
    }
    /* the small sign: a quick blink, a twitch of the iris, a bob, a pulse of the pupil or a squint */
    function quick(e) {
      var b = part(e, 'body'), iris = part(e, 'iris'), pupil = part(e, 'pupil');
      var k = Math.floor(Math.random() * 5);
      if (k === 0) play(b, [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.1)', offset: .4 }, { transform: 'scaleY(1)' }], 170, 'ease-in-out');
      else if (k === 1) play(iris, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(45deg)', offset: .45 }, { transform: 'rotate(0deg)' }], 340, EASE_OUT);
      else if (k === 2) play(b, [{ transform: 'translateY(0)' }, { transform: 'translateY(-3px)', offset: .4 }, { transform: 'translateY(0)' }], 260, EASE_OUT);
      else if (k === 3) play(pupil, [{ transform: 'scale(1)' }, { transform: 'scale(1.3)', offset: .4 }, { transform: 'scale(1)' }], 280, EASE_OUT);
      else play(b, [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.68)', offset: .4 }, { transform: 'scaleY(1)' }], 300, EASE_OUT);
    }
    function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
    /* the feelings a title fits: by its kinds, its rating, and whether it is being watched already */
    function moodsFor(m, el) {
      var g = (m.genres || []).map(function (x) { return String(x).toLowerCase(); }).join('|');
      var has = function (words) { return words.some(function (w) { return g.indexOf(w) >= 0; }); };
      var rate = +m.imdbRating || 0, list = [];
      var add = function (cond, moods) { if (cond) list = list.concat(moods); };
      add(has(['romance', 'رومان']), ['love', 'love', 'blush', 'heart']);
      add(has(['horror', 'رعب', 'zombie', 'زومبي', 'vampire', 'demons', 'شياطين']), ['fear', 'fear', 'hide', 'shiver']);
      add(has(['comedy', 'كوميد', 'parody', 'ساخر']), ['laugh', 'happy', 'wink', 'hop']);
      add(has(['animation', 'رسوم', 'family', 'عائلي', 'kids', 'أطفال']), ['happy', 'hop', 'sparkle', 'wink']);
      add(/^kitsu:/.test(m.id) || has(['anime', 'أنمي', 'fantasy', 'خيال', 'magic', 'سحر', 'super power', 'isekai']), ['sparkle', 'star', 'wow']);
      add(has(['war', 'حرب', 'tragedy', 'مأساة']), ['sad', 'tears']);
      add(has(['sport', 'رياضة', 'racing', 'سباق', 'martial', 'قتالية']), ['sport', 'wow', 'cool']);
      add(has(['action', 'أكشن', 'adventure', 'مغامرة']), ['wow', 'cool', 'star']);
      add(has(['psychological', 'نفسي', 'sci-fi', 'science fiction', 'خيال علمي', 'space', 'فضاء']), ['dizzy', 'curious', 'wow']);
      add(has(['crime', 'جريمة', 'thriller', 'إثارة', 'mystery', 'غموض', 'police', 'شرطة']), ['suspicious', 'cool', 'curious']);
      add(has(['documentary', 'وثائقي', 'history', 'تاريخ', 'biography', 'سيرة', 'news']), ['curious', 'nod']);
      add(has(['music', 'موسيق']), ['music', 'music', 'happy']);
      add(has(['drama', 'دراما']), ['sad', 'curious', 'blush']);
      add(rate >= 8.5, ['love', 'star', 'nod']);
      add(rate > 0 && rate < 5.5, ['meh', 'no', 'yawn']);
      /* one already being watched: a welcome back */
      add(!!(el && el.querySelector && el.querySelector('.progress')), ['wink', 'nod', 'happy']);
      return list.length ? list : ['happy', 'curious', 'wink', 'nod', 'sparkle', 'blush'];
    }
    function fx(e, path, color, x, y, size, rim) {
      var layer = part(e, 'fx');
      var s = document.createElement('span');
      s.className = 'le-bit';
      s.style.left = x + 'px'; s.style.top = y + 'px'; s.style.width = s.style.height = size + 'px';
      s.style.margin = (-size / 2) + 'px 0 0 ' + (-size / 2) + 'px';
      s.innerHTML = '<svg viewBox="-10 -10 20 20"><path d="' + path + '" fill="' + color + '"' + (rim ? ' stroke="' + rim + '" stroke-width=".55" stroke-linejoin="round"' : '') + '/></svg>';
      layer.appendChild(s);
      return s;
    }
    /* a sign above it («!», «?», «…») that pops and fades */
    function sign(e, text, x, y, color) {
      var s = document.createElement('span');
      s.className = 'le-sign';
      s.textContent = text;
      s.style.left = x + 'px'; s.style.top = y + 'px'; s.style.color = color || BONE;
      part(e, 'fx').appendChild(s);
      gone(play(s, [{ transform: 'translate(-50%,-50%) translateY(6px) scale(.3)', opacity: 0 }, { transform: 'translate(-50%,-50%) translateY(-4px) scale(1.15)', opacity: 1, offset: .2, easing: 'cubic-bezier(.34,1.56,.64,1)' },
        { transform: 'translate(-50%,-50%) translateY(-6px) scale(1)', opacity: 1, offset: .75 }, { transform: 'translate(-50%,-50%) translateY(-14px) scale(.9)', opacity: 0 }], 1500, 'ease-out'), s);
    }
    function gone(a, node) { if (a) a.onfinish = function () { if (node.parentNode) node.parentNode.removeChild(node); }; else if (node.parentNode) node.parentNode.removeChild(node); }
    function twinkle(e, spots) {
      spots.forEach(function (s) {
        var n = fx(e, STAR, s[4] || BONE, s[0], s[1], s[2]);
        gone(play(n, [{ transform: 'scale(0) rotate(0deg)', opacity: 0 }, { transform: 'scale(1) rotate(45deg)', opacity: 1, offset: .4 }, { transform: 'scale(.2) rotate(90deg)', opacity: 0 }], 900, EASE_OUT, s[3]), n);
      });
    }
    function feel(e, mood, el) {
      var b = part(e, 'body'), iris = part(e, 'iris'), pupil = part(e, 'pupil');
      if (el) towards(e, el);
      if (mood === 'love') {
        if (Math.random() < .5) {
          /* hearts rise around it, one after another, while it gazes softly */
          [[-36, -4, 16, 0], [32, -9, 14, 180], [-8, -20, 18, 360], [42, 6, 12, 520]].forEach(function (h) {
            var n = fx(e, HEART, RED, h[0], h[1], h[2]);
            gone(play(n, [{ transform: 'translateY(6px) scale(.4)', opacity: 0 }, { transform: 'translateY(-6px) scale(1.1)', opacity: 1, offset: .35 }, { transform: 'translateY(-26px) scale(.9)', opacity: 0 }], 1500, 'cubic-bezier(.22,1,.36,1)', h[3]), n);
          });
          play(iris, [{ transform: 'scale(1)' }, { transform: 'scale(1.18)', offset: .3 }, { transform: 'scale(1.1)', offset: .7 }, { transform: 'scale(1)' }], 1800, EASE_OUT);
        } else {
          /* heart eyes: its pupil turns into a beating heart */
          play(pupil, [{ opacity: 1 }, { opacity: 0, offset: .1 }, { opacity: 0, offset: .9 }, { opacity: 1 }], 1800);
          var heart = fx(e, HEART, RED, 0, 1, 20);
          gone(play(heart, [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.15)', opacity: 1, offset: .15 }, { transform: 'scale(.9)', offset: .3 }, { transform: 'scale(1.2)', offset: .45 },
            { transform: 'scale(.9)', offset: .6 }, { transform: 'scale(1.15)', offset: .75 }, { transform: 'scale(.2)', opacity: 0 }], 1800, 'ease-in-out'), heart);
        }
        busy(2100);
      } else if (mood === 'fear') {
        if (Math.random() < .5) {
          /* the pupil shrinks, the eye opens wide and trembles */
          play(iris, [{ transform: 'scale(1)' }, { transform: 'scale(.72)', offset: .15 }, { transform: 'scale(.72)', offset: .8 }, { transform: 'scale(1)' }], 1600);
          play(b, [{ transform: 'scale(1,1)' }, { transform: 'scale(1.06,1.22)', offset: .12 }, { transform: 'translateX(-1.5px) scale(1.06,1.22)', offset: .2 }, { transform: 'translateX(1.5px) scale(1.06,1.22)', offset: .28 },
            { transform: 'translateX(-1.5px) scale(1.06,1.22)', offset: .36 }, { transform: 'translateX(1.5px) scale(1.06,1.22)', offset: .44 }, { transform: 'translateX(0) scale(1.06,1.22)', offset: .8 }, { transform: 'scale(1,1)' }], 1600);
        } else {
          /* it shuts tight, then peeks open a crack, and opens slowly */
          play(b, [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.05)', offset: .08 }, { transform: 'scaleY(.05)', offset: .45 }, { transform: 'scaleY(.3)', offset: .6 }, { transform: 'scaleY(.25)', offset: .75 }, { transform: 'scaleY(1)' }], 1900, 'ease-in-out');
          play(iris, [{ transform: 'scale(.7)' }, { transform: 'scale(.7)', offset: .85 }, { transform: 'scale(1)' }], 1900);
          sign(e, '!', 46, -14, RED);
        }
        busy(2000);
      } else if (mood === 'sad') {
        /* it looks down, the lid droops, and a tear runs */
        gaze(e, 0, 3, 400);
        play(b, [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.62)', offset: .2 }, { transform: 'scaleY(.62)', offset: .85 }, { transform: 'scaleY(1)' }], 2200, EASE_OUT);
        [[12, 10, 0], [-10, 11, 700]].slice(0, Math.random() < .5 ? 1 : 2).forEach(function (d) {
          var t = fx(e, DROP, '#a8d8ff', d[0], d[1], 13);
          gone(play(t, [{ transform: 'translateY(-2px) scale(.5)', opacity: 0 }, { transform: 'translateY(0) scale(1)', opacity: .95, offset: .25 }, { transform: 'translateY(22px) scale(.9)', opacity: 0 }], 1500, 'cubic-bezier(.55,0,1,.45)', 400 + d[2]), t);
        });
        setTimeout(function () { gaze(e, 0, 0, 400); }, 2000);
        busy(2500);
      } else if (mood === 'happy') {
        if (Math.random() < .5) {
          /* a smiling squint, twice, with a sparkle */
          play(b, [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.42)', offset: .2 }, { transform: 'scaleY(.5)', offset: .4 }, { transform: 'scaleY(.42)', offset: .6 }, { transform: 'scaleY(1)' }], 1200, EASE_OUT);
          twinkle(e, [[42, -12, 14, 150]]);
        } else {
          /* a happy little hop, twice */
          play(b, [{ transform: 'translateY(0) scale(1,1)' }, { transform: 'translateY(-7px) scale(.96,1.06)', offset: .18, easing: 'cubic-bezier(.33,0,.67,1)' }, { transform: 'translateY(0) scale(1.06,.9)', offset: .36 },
            { transform: 'translateY(-5px) scale(.97,1.04)', offset: .54 }, { transform: 'translateY(0) scale(1.04,.94)', offset: .72 }, { transform: 'translateY(0) scale(1,1)' }], 1100);
          twinkle(e, [[-40, -10, 12, 120], [40, -12, 12, 380]]);
        }
        busy(1300);
      } else if (mood === 'sparkle') {
        /* stars twinkle around it and its iris turns */
        twinkle(e, [[-42, -10, 13, 0], [40, -14, 15, 160, RED], [-22, 17, 11, 320], [28, 15, 12, 460]]);
        play(iris, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], 1100, 'cubic-bezier(.45,.05,.55,.95)');
        busy(1500);
      } else if (mood === 'wow') {
        /* wide eyes with a little bounce, and an exclamation */
        play(b, [{ transform: 'scale(1)' }, { transform: 'scale(1.22)', offset: .25, easing: 'cubic-bezier(.34,1.56,.64,1)' }, { transform: 'scale(1.12)', offset: .7 }, { transform: 'scale(1)' }], 1100);
        play(iris, [{ transform: 'scale(1)' }, { transform: 'scale(1.15)', offset: .3 }, { transform: 'scale(1)' }], 1100);
        sign(e, '!', 46, -14, RED);
        busy(1500);
      } else if (mood === 'curious') {
        /* it tilts and looks up, thinking, its iris turning slowly */
        gaze(e, -5, -3, 420);
        play(iris, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(120deg)' }], 1600, 'cubic-bezier(.45,.05,.55,.95)');
        play(b, [{ transform: 'rotate(0deg) scaleY(1)' }, { transform: 'rotate(-8deg) scaleY(.8)', offset: .3 }, { transform: 'rotate(-8deg) scaleY(.8)', offset: .8 }, { transform: 'rotate(0deg) scaleY(1)' }], 1700, EASE_OUT);
        sign(e, '?', -44, -14);
        setTimeout(function () { gaze(e, 0, 0, 380); }, 1700);
        busy(2100);
      } else if (mood === 'suspicious') {
        /* narrowed, it eyes one way and then the other */
        play(b, [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.5)', offset: .15 }, { transform: 'scaleY(.5)', offset: .85 }, { transform: 'scaleY(1)' }], 2200, EASE_OUT);
        gaze(e, -7, 0, 500);
        setTimeout(function () { gaze(e, 7, 0, 700); }, 800);
        setTimeout(function () { gaze(e, 0, 0, 400); }, 1800);
        busy(2300);
      } else if (mood === 'music') {
        /* notes float up while it sways to them */
        var NOTE = 'M1.5 -8 L1.5 3.6 C0.9 3.2 0 3 -1 3 C-3.2 3 -5 4.4 -5 6 C-5 7.6 -3.2 8.6 -1 8.6 C1.2 8.6 3 7.4 3 5.6 L3 -3.4 L7 -2.2 L7 -5.6 Z';
        [[-38, -6, 15, 0, BONE], [36, -10, 13, 300, RED], [-14, -18, 12, 600, BONE]].forEach(function (n) {
          var s = fx(e, NOTE, n[4], n[0], n[1], n[2]);
          gone(play(s, [{ transform: 'translate(0,6px) rotate(-10deg)', opacity: 0 }, { transform: 'translate(-3px,-6px) rotate(8deg)', opacity: 1, offset: .35 }, { transform: 'translate(4px,-24px) rotate(-6deg)', opacity: 0 }], 1500, 'ease-out', n[3]), s);
        });
        play(b, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-7deg)', offset: .25 }, { transform: 'rotate(7deg)', offset: .5 }, { transform: 'rotate(-7deg)', offset: .75 }, { transform: 'rotate(0deg)' }], 1800, 'ease-in-out');
        busy(2100);
      } else if (mood === 'sport') {
        /* keyed up: quick looks both ways, a drop of sweat */
        gaze(e, -7, 0, 140);
        setTimeout(function () { gaze(e, 7, 0, 140); }, 260);
        setTimeout(function () { gaze(e, -7, 0, 140); }, 520);
        setTimeout(function () { gaze(e, 0, 0, 200); }, 800);
        var sw = fx(e, DROP, '#a8d8ff', 44, -12, 11);
        gone(play(sw, [{ transform: 'translateY(0) scale(.4)', opacity: 0 }, { transform: 'translateY(2px) scale(1)', opacity: .95, offset: .3 }, { transform: 'translateY(16px) scale(.9)', opacity: 0 }], 1300, 'cubic-bezier(.55,0,1,.45)', 200), sw);
        busy(1500);
      } else if (mood === 'dizzy') {
        /* its iris spins and spins, and the eye wobbles */
        play(iris, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(1080deg)' }], 1500, 'cubic-bezier(.3,0,.3,1)');
        play(b, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-9deg)', offset: .2 }, { transform: 'rotate(9deg)', offset: .4 }, { transform: 'rotate(-7deg)', offset: .6 }, { transform: 'rotate(5deg)', offset: .8 }, { transform: 'rotate(0deg)' }], 1600, 'ease-in-out');
        twinkle(e, [[-40, -12, 11, 200], [40, -12, 11, 500], [0, -22, 10, 800]]);
        busy(1800);
      } else if (mood === 'meh') {
        /* not impressed: half-shut, it looks away */
        play(b, [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.48)', offset: .2 }, { transform: 'scaleY(.48)', offset: .85 }, { transform: 'scaleY(1)' }], 1900, EASE_OUT);
        gaze(e, 6, -1, 600);
        sign(e, '…', 44, -12);
        setTimeout(function () { gaze(e, 0, 0, 400); }, 1600);
        busy(2000);
      } else if (mood === 'blush') {
        /* shy: pink cheeks under it, a soft squint, a glance away */
        [[-30, 13], [30, 13]].forEach(function (c, i) {
          var n = fx(e, 'M-8 0 C-8 -3.5 8 -3.5 8 0 C8 3.5 -8 3.5 -8 0 Z', '#ff7a95', c[0], c[1], 18);
          gone(play(n, [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1)', opacity: .75, offset: .25 }, { transform: 'scale(1)', opacity: .75, offset: .75 }, { transform: 'scale(.6)', opacity: 0 }], 1700, 'ease-out', i * 60), n);
        });
        play(b, [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.62)', offset: .25 }, { transform: 'scaleY(.62)', offset: .8 }, { transform: 'scaleY(1)' }], 1700, EASE_OUT);
        gaze(e, -5, 2, 400);
        setTimeout(function () { gaze(e, 0, 0, 400); }, 1400);
        busy(1800);
      } else if (mood === 'heart') {
        /* heart eyes */
        play(pupil, [{ opacity: 1 }, { opacity: 0, offset: .1 }, { opacity: 0, offset: .9 }, { opacity: 1 }], 1700);
        var hh = fx(e, HEART, RED, 0, 1, 21);
        gone(play(hh, [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.2)', opacity: 1, offset: .15 }, { transform: 'scale(.9)', offset: .3 }, { transform: 'scale(1.2)', offset: .45 },
          { transform: 'scale(.9)', offset: .6 }, { transform: 'scale(1.15)', offset: .75 }, { transform: 'scale(.2)', opacity: 0 }], 1700, 'ease-in-out'), hh);
        busy(1800);
      } else if (mood === 'hide') {
        /* it ducks down out of sight, then peeks back up */
        play(b, [{ transform: 'translateY(0) scale(1)', opacity: 1 }, { transform: 'translateY(14px) scale(.6)', opacity: .15, offset: .2 }, { transform: 'translateY(14px) scale(.6)', opacity: .15, offset: .55 },
          { transform: 'translateY(5px) scale(.85,.4)', opacity: 1, offset: .72 }, { transform: 'translateY(0) scale(1)', opacity: 1 }], 1700, 'ease-in-out');
        busy(1800);
      } else if (mood === 'shiver') {
        /* a cold shiver, small and fast, with a bead of sweat */
        var frames = [{ transform: 'translateX(0)' }];
        for (var i = 1; i < 12; i++) frames.push({ transform: 'translateX(' + (i % 2 ? -1.6 : 1.6) + 'px)', offset: i / 12 });
        frames.push({ transform: 'translateX(0)' });
        play(b, frames, 900, 'linear');
        play(iris, [{ transform: 'scale(1)' }, { transform: 'scale(.75)', offset: .2 }, { transform: 'scale(.75)', offset: .8 }, { transform: 'scale(1)' }], 1000);
        var sw2 = fx(e, DROP, '#a8d8ff', 44, -12, 11);
        gone(play(sw2, [{ transform: 'translateY(0) scale(.4)', opacity: 0 }, { transform: 'translateY(2px) scale(1)', opacity: .95, offset: .3 }, { transform: 'translateY(16px) scale(.9)', opacity: 0 }], 1200, 'cubic-bezier(.55,0,1,.45)', 150), sw2);
        busy(1300);
      } else if (mood === 'laugh') {
        laugh(e);
        busy(1400);
      } else if (mood === 'wink') {
        /* a wink: a tilted blink, and a sparkle */
        play(b, [{ transform: 'rotate(0deg) scaleY(1)' }, { transform: 'rotate(-10deg) scaleY(.08)', offset: .35 }, { transform: 'rotate(-10deg) scaleY(.08)', offset: .55 }, { transform: 'rotate(0deg) scaleY(1)' }], 520, EASE_OUT);
        twinkle(e, [[42, -10, 13, 260]]);
        busy(800);
      } else if (mood === 'hop') {
        play(b, [{ transform: 'translateY(0) scale(1,1)' }, { transform: 'translateY(-7px) scale(.96,1.06)', offset: .18, easing: 'cubic-bezier(.33,0,.67,1)' }, { transform: 'translateY(0) scale(1.06,.9)', offset: .36 },
          { transform: 'translateY(-5px) scale(.97,1.04)', offset: .54 }, { transform: 'translateY(0) scale(1.04,.94)', offset: .72 }, { transform: 'translateY(0) scale(1,1)' }], 1100);
        twinkle(e, [[-40, -10, 12, 120], [40, -12, 12, 380]]);
        busy(1200);
      } else if (mood === 'star') {
        /* starstruck: its pupil turns into a star that shines */
        play(pupil, [{ opacity: 1 }, { opacity: 0, offset: .1 }, { opacity: 0, offset: .88 }, { opacity: 1 }], 1600);
        var st = fx(e, STAR, '#ffd23f', 0, 0, 24);
        gone(play(st, [{ transform: 'scale(.2) rotate(0deg)', opacity: 0 }, { transform: 'scale(1.2) rotate(45deg)', opacity: 1, offset: .2 }, { transform: 'scale(.95) rotate(90deg)', offset: .5 },
          { transform: 'scale(1.15) rotate(135deg)', offset: .75 }, { transform: 'scale(.2) rotate(180deg)', opacity: 0 }], 1600, 'ease-in-out'), st);
        twinkle(e, [[-40, -12, 11, 200, '#ffd23f'], [40, -10, 11, 500, '#ffd23f']]);
        busy(1700);
      } else if (mood === 'cool') {
        /* sunglasses slide down over it, stay a moment, and lift */
        var shades = fx(e, 'M-10 -2.2 L10 -2.2 L9 1.6 C8.4 3.4 5.4 3.6 3.6 2.2 L1.2 0.2 L-1.2 0.2 L-3.6 2.2 C-5.4 3.6 -8.4 3.4 -9 1.6 Z', '#0b0709', 0, 0, 86, '#f5f3f3');
        gone(play(shades, [{ transform: 'translateY(-34px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1, offset: .2, easing: 'cubic-bezier(.34,1.56,.64,1)' }, { transform: 'translateY(0)', opacity: 1, offset: .8 },
          { transform: 'translateY(-30px)', opacity: 0 }], 1800, 'ease-out'), shades);
        twinkle(e, [[30, -6, 10, 450]]);
        busy(1900);
      } else if (mood === 'nod') {
        /* it nods: yes, this one */
        play(b, [{ transform: 'translateY(0)' }, { transform: 'translateY(4px)', offset: .2 }, { transform: 'translateY(-1px)', offset: .4 }, { transform: 'translateY(4px)', offset: .6 }, { transform: 'translateY(0)' }], 900, 'ease-in-out');
        busy(1000);
      } else if (mood === 'no') {
        /* it shakes no */
        play(b, [{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)', offset: .15 }, { transform: 'translateX(5px)', offset: .35 }, { transform: 'translateX(-5px)', offset: .55 }, { transform: 'translateX(4px)', offset: .75 }, { transform: 'translateX(0)' }], 900, 'ease-in-out');
        busy(1000);
      } else if (mood === 'yawn') {
        /* a long yawn: it closes slowly, a small z, and opens again */
        play(b, [{ transform: 'scaleY(1)' }, { transform: 'scale(1.06,.22)', offset: .45, easing: 'ease-in-out' }, { transform: 'scale(1.06,.22)', offset: .7 }, { transform: 'scaleY(1)' }], 1900);
        var zz = document.createElement('span');
        zz.className = 'le-z';
        zz.textContent = 'z';
        part(e, 'fx').appendChild(zz);
        gone(play(zz, [{ transform: 'translate(10px,-4px) scale(.6)', opacity: 0 }, { transform: 'translate(22px,-14px) scale(1)', opacity: .9, offset: .4 }, { transform: 'translate(32px,-28px) scale(1.2)', opacity: 0 }], 1600, 'ease-out', 500), zz);
        busy(2000);
      } else if (mood === 'tears') {
        gaze(e, 0, 3, 400);
        play(b, [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.58)', offset: .2 }, { transform: 'scaleY(.58)', offset: .88 }, { transform: 'scaleY(1)' }], 2400, EASE_OUT);
        [[12, 10, 0], [-10, 11, 380], [14, 10, 900]].forEach(function (d) {
          var t2 = fx(e, DROP, '#a8d8ff', d[0], d[1], 13);
          gone(play(t2, [{ transform: 'translateY(-2px) scale(.5)', opacity: 0 }, { transform: 'translateY(0) scale(1)', opacity: .95, offset: .25 }, { transform: 'translateY(22px) scale(.9)', opacity: 0 }], 1300, 'cubic-bezier(.55,0,1,.45)', 300 + d[2]), t2);
        });
        setTimeout(function () { gaze(e, 0, 0, 400); }, 2200);
        busy(2500);
      }
    }

    /* ---- the title page: there is no top bar there, so the eye breaks its way through the page to see what is chosen (the
       owner, 2026-11-29: «يشق شق صغير كأنه ورقة كانت قدامها ودخلت نفسها غصب»; then «موب طالع كأنه يحاول يخترقها ... ولا في قطع
       تطيح على انها كسور»). Three knocks from behind, each shaking the page and spreading the cracks; then the cracked piece
       shatters, its shards burst out and fall, and the eye forces itself through the hole they leave ---- */
    var TEAR_PTS = [[6, 50], [22, 36], [30, 43], [44, 24], [56, 34], [70, 18], [84, 30], [98, 13], [112, 28], [126, 16], [138, 32], [152, 21], [162, 38], [178, 30],
      [194, 50], [178, 64], [168, 81], [152, 70], [138, 88], [124, 74], [108, 91], [94, 76], [78, 88], [64, 72], [48, 83], [36, 66], [20, 71]];
    var CX = 100, CY = 52;
    var TEAR = 'M' + TEAR_PTS.map(function (p) { return p.join(' '); }).join(' L') + ' Z';
    var FLAPS = '<path d="M44 24 L50 10 L56 34 Z"/><path d="M98 13 L104 2 L112 28 Z"/><path d="M152 21 L160 8 L162 38 Z"/><path d="M48 83 L54 97 L64 72 Z"/><path d="M108 91 L102 100 L94 76 Z"/><path d="M168 81 L176 94 L178 64 Z"/>';
    /* the cracks: from the knock outward to the tear's points, with a few branches; they are the shards' own edges */
    function cracks() {
      var out = '';
      for (var i = 0; i < TEAR_PTS.length; i += 3) {
        var p = TEAR_PTS[i], mx = (CX + p[0]) / 2 + (i % 2 ? 4 : -4), my = (CY + p[1]) / 2 + (i % 2 ? -3 : 3);
        out += '<path d="M' + CX + ' ' + CY + ' L' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' L' + p[0] + ' ' + p[1] + '"/>';
        var q = TEAR_PTS[(i + 2) % TEAR_PTS.length];
        out += '<path d="M' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' L' + ((mx + q[0]) / 2).toFixed(1) + ' ' + ((my + q[1]) / 2).toFixed(1) + '"/>';
      }
      return '<g class="pc-shade">' + out + '</g><g class="pc-line">' + out + '</g>';
    }
    /* the shards: the hole cut into wedges along the cracks */
    function shards() {
      var list = [];
      for (var i = 0; i < TEAR_PTS.length; i += 3) {
        var pts = [[CX, CY]];
        for (var j = 0; j <= 3; j++) pts.push(TEAR_PTS[(i + j) % TEAR_PTS.length]);
        var cx = 0, cy = 0;
        pts.forEach(function (p) { cx += p[0]; cy += p[1]; });
        list.push({ d: 'M' + pts.map(function (p) { return p.join(' '); }).join(' L') + ' Z', cx: cx / pts.length, cy: cy / pts.length });
      }
      return list;
    }
    function bits(box, n, spread, fall) {
      for (var i = 0; i < n; i++) {
        var d = document.createElement('span');
        d.className = 'peek-dust';
        var x = CX + (Math.random() - .5) * spread, y = CY + (Math.random() - .5) * spread * .4;
        d.style.left = (x / 2) + '%'; d.style.top = (y / 1.04) + '%';
        box.appendChild(d);
        var dx = (Math.random() - .5) * 40, dy = fall * (.6 + Math.random() * .6);
        gone(play(d, [{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: 'translate(' + (dx * .5).toFixed(1) + 'px,-6px) scale(1)', opacity: 1, offset: .15 },
          { transform: 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) scale(.6)', opacity: 0 }], 700 + Math.random() * 500, 'cubic-bezier(.4,0,.9,.7)', Math.random() * 120), d);
      }
    }
    function peek(screen) {
      if (!screen || window.CS_ANDROID) return null;
      var box = document.createElement('div');
      box.className = 'peek';
      box.setAttribute('aria-hidden', 'true');
      box.innerHTML = '<div class="peek-tear"><svg viewBox="0 0 200 104"><g class="peek-flaps">' + FLAPS + '</g><path class="peek-hole" d="' + TEAR + '"/><path class="peek-edge" d="' + TEAR + '"/></svg></div>' +
        '<div class="peek-cracks"><svg viewBox="0 0 200 104">' + cracks() + '</svg></div>';
      var e = make();
      e.classList.add('peek-eye');
      box.appendChild(e);
      screen.appendChild(box);
      if (still) { box.querySelector('.peek-cracks').style.display = 'none'; return box; }
      var tear = box.querySelector('.peek-tear'), crack = box.querySelector('.peek-cracks');
      tear.style.opacity = '0'; crack.style.opacity = '0'; e.style.opacity = '0';
      var at = function (ms, f) { setTimeout(function () { if (box.isConnected) f(); }, ms); };
      /* a knock from behind: the page jolts, the cracks spread to their next reach, a little dust falls */
      var knock = function (reach, jolt, dust) {
        crack.style.opacity = '1';
        crack.style.clipPath = crack.style.webkitClipPath = 'circle(' + Math.round(reach * 62) + '% at 50% 50%)';
        play(box, [{ transform: 'translate(0,0)' }, { transform: 'translate(' + (-jolt) + 'px,' + (jolt * .5) + 'px)', offset: .2 }, { transform: 'translate(' + jolt * .8 + 'px,' + (-jolt * .4) + 'px)', offset: .45 },
          { transform: 'translate(' + (-jolt * .4) + 'px,0)', offset: .7 }, { transform: 'translate(0,0)' }], 200, 'ease-out');
        play(crack, [{ transform: 'scale(1.05)' }, { transform: 'scale(1)' }], 160, 'ease-out');
        bits(box, dust, 60 * reach, 70);
      };
      at(650, function () { knock(.32, 4, 3); });
      at(1050, function () { knock(.64, 6, 5); });
      at(1450, function () { knock(1, 8, 7); });
      /* it breaks: the cracked piece bursts into shards that fly out and fall; the hole is left */
      at(1800, function () {
        crack.style.opacity = '0';
        tear.style.opacity = '';
        play(tear, [{ transform: 'scale(.9)' }, { transform: 'scale(1.05)', offset: .5 }, { transform: 'scale(1)' }], 260, 'ease-out');
        shards().forEach(function (s, i) {
          var n = document.createElement('div');
          n.className = 'peek-shard';
          n.style.transformOrigin = (s.cx / 2).toFixed(1) + '% ' + (s.cy / 1.04).toFixed(1) + '%';
          n.innerHTML = '<svg viewBox="0 0 200 104"><path d="' + s.d + '"/></svg>';
          box.appendChild(n);
          var dx = (s.cx - CX) * (1.1 + Math.random() * .8), up = (s.cy - CY) * .9 - 10;
          var fall = 170 + Math.random() * 90, spin = (Math.random() < .5 ? -1 : 1) * (120 + Math.random() * 260);
          gone(play(n, [
            { transform: 'translate(0,0) rotate(0deg) scale(1)', opacity: 1, easing: 'cubic-bezier(.15,.7,.35,1)' },
            { transform: 'translate(' + (dx * .55).toFixed(1) + 'px,' + up.toFixed(1) + 'px) rotate(' + (spin * .25).toFixed(0) + 'deg) scale(.96)', opacity: 1, offset: .22, easing: 'cubic-bezier(.45,0,.9,.55)' },
            { transform: 'translate(' + dx.toFixed(1) + 'px,' + fall.toFixed(1) + 'px) rotate(' + spin.toFixed(0) + 'deg) scale(.8)', opacity: 1, offset: .78 },
            { transform: 'translate(' + (dx * 1.1).toFixed(1) + 'px,' + (fall + 40).toFixed(1) + 'px) rotate(' + (spin * 1.1).toFixed(0) + 'deg) scale(.75)', opacity: 0 }
          ], 1050 + Math.random() * 350, 'linear', i * 12), n);
        });
        bits(box, 12, 150, 150);
        play(box, [{ transform: 'translate(0,0)' }, { transform: 'translate(-5px,3px)', offset: .25 }, { transform: 'translate(4px,-2px)', offset: .55 }, { transform: 'translate(0,0)' }], 220, 'ease-out');
      });
      /* and the eye forces itself through, blinks, and looks around for what is chosen */
      at(1880, function () {
        play(e, [{ transform: 'translateY(12px) scale(.4)', opacity: 0 }, { transform: 'translateY(-4px) scale(1.18)', opacity: 1, offset: .55 }, { transform: 'translateY(1px) scale(.96)', opacity: 1, offset: .8 }, { transform: 'translateY(0) scale(1)', opacity: 1 }], 620, 'cubic-bezier(.34,1.56,.64,1)');
        e.style.opacity = '';
      });
      busy(4200);
      at(2650, function () { blink(e); });
      at(3050, function () { gaze(e, -7, 1, 260); at(420, function () { gaze(e, 7, 1, 320); }); });
      at(3900, function () { var cur = CS.nav && CS.nav.current && CS.nav.current(); if (cur) towards(e, cur); });
      return box;
    }
    function laugh(e) {
      wake();
      play(part(e, 'body'), [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.45)', offset: .18 }, { transform: 'scaleY(.7)', offset: .34 }, { transform: 'scaleY(.45)', offset: .5 }, { transform: 'scaleY(.7)', offset: .66 }, { transform: 'scaleY(.45)', offset: .82 }, { transform: 'scaleY(1)' }], 1000, EASE_OUT);
      feel(e, 'sparkle');
    }
    function smileAt(e) {
      wake();
      if (Date.now() < busyUntil) return;
      gaze(e, 0, 1, 200);
      play(part(e, 'body'), [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.5)', offset: .3 }, { transform: 'scaleY(.5)', offset: .7 }, { transform: 'scaleY(1)' }], 900, EASE_OUT);
      busy(950);
    }

    /* ---- anger (the owner, 2026-12-02: «اذا كثر ضغط عليها تعصب ... ثم تجلس تحوس في البرنامج تغير اقسام تحوس وتخرب وتشغل حلقة
       غريبه ... مثل هندي او صيني»). Each click on it adds one; left alone it cools by one every 2.2 s. One or two make it laugh as
       before. From three its brows come down, it narrows and glows red, and every click jolts it harder, with steam and an anger
       mark; the seventh sets off a tantrum (rage). Afterwards it only laughs for 45 s ---- */
    var anger = 0, coolTimer = 0, calmUntil = 0, raging = false;
    var LOOKS = [null, null, null,
      { brow: 10, drop: 1, squint: .8, glow: .3 },
      { brow: 17, drop: 3, squint: .68, glow: .55 },
      { brow: 23, drop: 4, squint: .58, glow: .8 },
      { brow: 28, drop: 5, squint: .5, glow: 1 }];
    var PUFF = 'M-6 0 C-6 -3.4 -3.4 -6 0 -6 C3.4 -6 6 -3.4 6 0 C6 3.4 3.4 6 0 6 C-3.4 6 -6 3.4 -6 0 Z';
    function hit(e) {
      wake();
      if (raging) return;
      if (Date.now() < calmUntil) { laugh(e); return; }
      anger = Math.min(7, anger + 1);
      clearTimeout(coolTimer);
      coolTimer = setTimeout(coolTick, 2200);
      if (anger <= 2) laugh(e);
      else if (anger >= 7) rage(e);
      else fume(e, anger);
    }
    function coolTick() {
      if (raging) return;
      anger = Math.max(0, anger - 1);
      var e = eye();
      if (e) look(e, anger, 700);
      if (anger > 0) coolTimer = setTimeout(coolTick, 2200);
      else if (e) setTimeout(function () { blink(e); }, 750); /* a breath out */
    }
    /* from where it is now to `to` (transform and opacity), and kept there */
    function hold(node, to, ms) {
      if (!node || !node.animate) return;
      var cs = getComputedStyle(node), from = { transform: cs.transform === 'none' ? 'none' : cs.transform, opacity: cs.opacity };
      if (node._h) { try { node._h.cancel(); } catch (x) { /* done */ } }
      node._h = node.animate([from, to], { duration: Math.max(1, ms), easing: EASE_OUT, fill: 'forwards' });
    }
    /* the face for an anger: brows down at the middle, narrowed, a red glow behind; none back to its own face */
    function look(e, level, ms) {
      var L = LOOKS[Math.min(level, 6)] || null, l = e.querySelector('.le-brow.l'), r = e.querySelector('.le-brow.r');
      if (!L) {
        hold(l, { transform: 'translateY(-3px) rotate(0deg)', opacity: 0 }, ms);
        hold(r, { transform: 'translateY(-3px) rotate(0deg)', opacity: 0 }, ms);
        hold(part(e, 'glow'), { transform: 'scale(.8)', opacity: 0 }, ms);
        hold(part(e, 'body'), { transform: 'scale(1,1)', opacity: 1 }, ms);
        return;
      }
      hold(l, { transform: 'translateY(' + L.drop + 'px) rotate(' + L.brow + 'deg)', opacity: 1 }, ms);
      hold(r, { transform: 'translateY(' + L.drop + 'px) rotate(' + (-L.brow) + 'deg)', opacity: 1 }, ms);
      hold(part(e, 'glow'), { transform: 'scale(1)', opacity: L.glow }, ms);
      hold(part(e, 'body'), { transform: 'scale(1,' + L.squint + ')', opacity: 1 }, ms);
    }
    function steam(e, n, big) {
      for (var i = 0; i < n; i++) {
        var side = i % 2 ? 1 : -1, size = (big ? 14 : 10) + Math.random() * 5;
        var p = fx(e, PUFF, '#d9d3d4', side * (28 + Math.random() * 16), -14 - Math.random() * 6, size);
        gone(play(p, [{ transform: 'translate(0,0) scale(.4)', opacity: 0 }, { transform: 'translate(' + side * 4 + 'px,-10px) scale(1)', opacity: .85, offset: .3 },
          { transform: 'translate(' + side * 11 + 'px,-32px) scale(1.6)', opacity: 0 }], 800 + Math.random() * 300, 'cubic-bezier(.22,1,.36,1)', i * 80), p);
      }
    }
    /* the anger mark of comics: four red hooks around a centre, beating */
    function vein(e, x, y, size) {
      var s = document.createElement('span');
      s.className = 'le-bit';
      s.style.left = x + 'px'; s.style.top = y + 'px'; s.style.width = s.style.height = size + 'px';
      s.style.margin = (-size / 2) + 'px 0 0 ' + (-size / 2) + 'px';
      s.innerHTML = '<svg viewBox="-10 -10 20 20"><g fill="none" stroke="' + RED + '" stroke-width="2.6" stroke-linecap="round">' +
        '<path d="M-8 -2.5 Q-3 -3 -2.5 -8"/><path d="M2.5 -8 Q3 -3 8 -2.5"/><path d="M8 2.5 Q3 3 2.5 8"/><path d="M-2.5 8 Q-3 3 -8 2.5"/></g></svg>';
      part(e, 'fx').appendChild(s);
      gone(play(s, [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.25)', opacity: 1, offset: .18, easing: 'cubic-bezier(.34,1.56,.64,1)' }, { transform: 'scale(.95)', offset: .34 },
        { transform: 'scale(1.18)', offset: .5 }, { transform: 'scale(.95)', offset: .66 }, { transform: 'scale(1.1)', opacity: 1, offset: .82 }, { transform: 'scale(.8)', opacity: 0 }], 1400, 'ease-out'), s);
    }
    /* each click past two: it answers at once, angrier each time */
    function fume(e, level) {
      look(e, level, 140);
      var j = level - 1, f = [];
      for (var i = 0; i <= 8; i++) f.push({ transform: i === 8 ? 'translate(0,0)' : 'translate(' + ((i % 2 ? -1 : 1) * j * (1 - i / 9)).toFixed(1) + 'px,' + (i % 3 === 1 ? -1 : 0) + 'px)' });
      play(e, f, 240 + level * 30, 'linear');
      if (level === 3) sign(e, '!', 46, -14);
      if (level >= 4) steam(e, level === 4 ? 2 : level === 5 ? 3 : 5, level >= 6);
      if (level >= 5) vein(e, 40, -16, level >= 6 ? 20 : 16);
      if (level >= 6) sign(e, '!!', -44, -14, RED);
      busy(1400);
    }

    /* ---- the tantrum: it bursts out of the bar as a big angry eye, storms through three sections (each jolted, its cards thrown
       about for a moment), then puts on something very odd, Indian or Chinese, and goes back laughing. Nothing is changed
       anywhere: the sections are only opened, the cards move back, no setting or list is touched. Back stops it at any point.
       In a room with a friend it only rants: the room is not taken from the others ---- */
    var WEIRD = [['tt1305797', 'Enthiran'], ['tt5080556', '2.0'], ['tt4217392', 'Kung Fu Yoga'], ['tt0286112', 'Shaolin Soccer'],
      ['tt0373074', 'Kung Fu Hustle'], ['tt2017561', 'Journey to the West: Conquering the Demons'], ['tt8178634', 'RRR']];
    var SAY = {
      start: ['خلاص! زهقتني', 'كفاية ضغط!', 'طيب… شوف وش بسوي'],
      hop: ['وش ذا؟!', 'ولا هذا عاجبني!', 'كله خربان!', 'لا لا لا!', 'ما يصلح!', 'ودّه ودّه!'],
      end: ['خذ هذا بدالك!', 'تستاهل هذا', 'استمتع يا حلو'],
      room: 'لولا إنك مع صديق كان خربتها كلها'
    };
    /* the sections it storms through: those that open at once (what is on now asks the hub first, and settings are left alone) */
    var HOP_TO = /^(أفلام|مسلسلات|أنمي|رياضة|مكتبتي)$/;
    function rage(small) {
      raging = true;
      anger = 0;
      clearTimeout(coolTimer);
      busy(30000);
      var timers = [], live = true, trem = null;
      var at = function (ms, f) { timers.push(setTimeout(function () { if (live) f(); }, ms)); };
      var screens = function () {
        return [document.getElementById('bg')].concat(Array.prototype.slice.call(document.querySelectorAll('#screens > .screen'))).filter(function (x) { return x && x.offsetWidth; });
      };
      /* the whole screen jolts, harder first and dying away (#screens itself has no height: its screens move) */
      var shake = function (px, ms) {
        screens().forEach(function (s) {
          var f = [];
          for (var i = 0; i <= 10; i++) {
            var k = 1 - i / 10;
            f.push({ transform: i === 10 ? 'translate(0,0)' : 'translate(' + ((i % 2 ? -1 : 1) * px * k).toFixed(1) + 'px,' + ((i % 3 - 1) * px * .5 * k).toFixed(1) + 'px)' });
          }
          play(s, f, ms, 'linear');
        });
      };
      var topEl = function () { var t = CS.nav && CS.nav.top && CS.nav.top(); return t && (t.el || t.root) || null; };
      /* the overlay: a red flash, the big eye, and what it says */
      var box = document.createElement('div');
      box.className = 'rage';
      box.setAttribute('aria-hidden', 'true');
      box.innerHTML = '<div class="rage-flash"></div><div class="rage-eye"></div><div class="rage-say"></div>';
      var flash = box.querySelector('.rage-flash'), wrap = box.querySelector('.rage-eye'), say = box.querySelector('.rage-say');
      var big = make();
      wrap.appendChild(big);
      var swallow = function (ev) { ev.stopPropagation(); ev.preventDefault(); };
      box.addEventListener('click', swallow, true);
      box.addEventListener('mousedown', swallow, true);
      var keys = function (ev) { swallow(ev); if (CS.isBack && CS.isBack(ev)) stop(); };
      window.addEventListener('keydown', keys, true);
      /* the bar's own eyes stay out of sight meanwhile: it is out here */
      document.documentElement.classList.add('eye-rage');
      var talk = function (text) {
        say.textContent = text;
        play(say, [{ transform: 'translate(-50%,10px) scale(.85)', opacity: 0 }, { transform: 'translate(-50%,-4px) scale(1.06)', opacity: 1, offset: .5, easing: 'cubic-bezier(.34,1.56,.64,1)' },
          { transform: 'translate(-50%,0) scale(1)', opacity: 1 }], 260, 'ease-out');
        say.style.opacity = '1';
      };
      /* where an element is, seen from the big eye's middle */
      var from = function (node) {
        var a = node.getBoundingClientRect(), b = wrap.getBoundingClientRect();
        return { x: a.left + a.width / 2 - (b.left + b.width / 2), y: a.top + a.height / 2 - (b.top + b.height / 2), s: a.width / Math.max(1, b.width) };
      };
      function stop() {
        if (!live) return;
        live = false;
        timers.forEach(clearTimeout);
        window.removeEventListener('keydown', keys, true);
        document.documentElement.classList.remove('eye-rage');
        if (trem) { try { trem.cancel(); } catch (x) { /* done */ } }
        raging = false;
        calmUntil = Date.now() + 45000;
        busy(1500);
        gone(play(box, [{ opacity: 1 }, { opacity: 0 }], 220, 'ease-out'), box);
        if (small) { small.style.opacity = ''; look(small, 0, 300); }
        var e2 = eye();
        if (e2 && e2 !== small) look(e2, 0, 300);
      }

      /* 1. it blows up in its place: steam, the mark, a red flash, the screen jolts */
      look(small, 6, 90);
      steam(small, 6, true);
      vein(small, 40, -16, 22);
      play(small, [{ transform: 'scale(1)' }, { transform: 'scale(1.35)', offset: .3, easing: 'cubic-bezier(.34,1.56,.64,1)' }, { transform: 'translate(-3px,0) scale(1.3)', offset: .45 },
        { transform: 'translate(3px,0) scale(1.3)', offset: .6 }, { transform: 'translate(-2px,0) scale(1.28)', offset: .75 }, { transform: 'scale(1.28)' }], 420, 'linear');
      shake(7, 420);
      /* 2. and jumps out at the viewer, big */
      at(380, function () {
        document.body.appendChild(box);
        look(big, 6, 1);
        var p = from(small);
        small.style.opacity = '0';
        play(flash, [{ opacity: 0 }, { opacity: .3, offset: .15 }, { opacity: 0 }], 480, 'ease-out');
        play(wrap, [{ transform: 'translate(' + p.x.toFixed(0) + 'px,' + p.y.toFixed(0) + 'px) scale(' + p.s.toFixed(3) + ')', opacity: .7 },
          { transform: 'translate(0,0) scale(1.08)', opacity: 1, offset: .7 }, { transform: 'translate(0,0) scale(1)', opacity: 1 }], 520, 'cubic-bezier(.23,1,.32,1)');
        steam(big, 4, true);
        var f = [];
        for (var i = 0; i <= 12; i++) f.push({ transform: i === 12 ? 'translate(0,0)' : 'translate(' + (i % 2 ? -2 : 2) + 'px,' + (i % 3 - 1) + 'px)' });
        trem = big.animate ? big.animate(f, { duration: 420, iterations: Infinity }) : null;
        talk(pick(SAY.start));
      });
      /* in a room: only a rant, the room stays as it is */
      if (CS.together && CS.together.status && CS.together.status()) {
        at(1700, function () { talk(SAY.room); vein(big, -40, -16, 20); });
        at(4200, function () { leave(); });
        return;
      }
      /* 3. it storms through three sections of the bar on screen */
      var bar = topEl(), labels = [];
      if (bar) Array.prototype.forEach.call(bar.querySelectorAll('.topbar .tab'), function (t) {
        var name = (t.textContent || '').trim();
        if (!t.classList.contains('on') && !/tab-(dice|room|pf)/.test(t.className) && HOP_TO.test(name)) labels.push(name);
      });
      var mix = function (list) {
        for (var k = list.length - 1; k > 0; k--) { var x = Math.floor(Math.random() * (k + 1)), y = list[k]; list[k] = list[x]; list[x] = y; }
        return list;
      };
      labels = mix(labels).slice(0, 3);
      var lines = mix(SAY.hop.slice());
      var t0 = 1500, STEP = 1650;
      labels.forEach(function (name, n) {
        var t = t0 + n * STEP, tab = null;
        at(t, function () {
          var root = topEl();
          tab = root && Array.prototype.filter.call(root.querySelectorAll('.topbar .tab'), function (b) { return (b.textContent || '').trim() === name; })[0];
          if (!tab) return;
          talk(lines[n % lines.length]);
          var p = from(tab);
          play(wrap, [{ transform: 'translate(0,0) scale(1)' }, { transform: 'translate(' + p.x.toFixed(0) + 'px,' + (p.y + 40).toFixed(0) + 'px) scale(.42)' }], 320, 'cubic-bezier(.77,0,.175,1)');
          wrap.style.transform = 'translate(' + p.x.toFixed(0) + 'px,' + (p.y + 40).toFixed(0) + 'px) scale(.42)';
        });
        /* it kicks the tab: the section opens, the screen jolts */
        at(t + 330, function () {
          if (tab && tab.isConnected) tab.click();
          shake(10, 460);
          play(flash, [{ opacity: 0 }, { opacity: .16, offset: .2 }, { opacity: 0 }], 360, 'ease-out');
        });
        /* and throws its cards about for a moment; they fall back in place */
        at(t + 700, function () {
          var root = topEl();
          if (!root) return;
          var cards = Array.prototype.filter.call(root.querySelectorAll('.card'), function (c) {
            var r = c.getBoundingClientRect();
            return r.width && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
          }).slice(0, 12);
          cards.forEach(function (c, i) {
            var dx = (Math.random() - .5) * 120, dy = (Math.random() - .3) * 90, rot = (Math.random() - .5) * 46;
            play(c, [{ transform: 'none' }, { transform: 'translate(' + dx.toFixed(0) + 'px,' + dy.toFixed(0) + 'px) rotate(' + rot.toFixed(0) + 'deg)', offset: .25, easing: 'cubic-bezier(.34,1.56,.64,1)' },
              { transform: 'translate(' + dx.toFixed(0) + 'px,' + dy.toFixed(0) + 'px) rotate(' + rot.toFixed(0) + 'deg)', offset: .7, easing: 'cubic-bezier(.77,0,.175,1)' }, { transform: 'none' }], 1050, 'linear', i * 25);
          });
          screens().slice(-1).forEach(function (s) {
            play(s, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-2.2deg)', offset: .3 }, { transform: 'rotate(1.6deg)', offset: .65 }, { transform: 'rotate(0deg)' }], 800, 'ease-in-out');
          });
        });
        at(t + 820, function () {
          var now = getComputedStyle(wrap).transform;
          wrap.style.transform = '';
          play(wrap, [{ transform: now === 'none' ? 'none' : now }, { transform: 'translate(0,0) scale(1)' }], 380, 'cubic-bezier(.77,0,.175,1)');
        });
      });
      /* 4. it picks something very odd and puts it on */
      var tEnd = t0 + labels.length * STEP + 200;
      at(tEnd, function () {
        talk(pick(SAY.end));
        laugh(big);
      });
      at(tEnd + 900, function () {
        var w = pick(WEIRD), seed = { id: w[0], type: 'movie', name: w[1] };
        if (CS.nav && CS.nav.popToRoot) CS.nav.popToRoot();
        var ask = CS.addons && CS.addons.meta ? Promise.race([CS.addons.meta('movie', w[0]), new Promise(function (ok, no) { setTimeout(function () { no(new Error('slow')); }, 4000); })]) : Promise.reject(new Error('none'));
        ask.then(null, function () { return seed; }).then(function (m) {
          m = m && m.id ? m : seed;
          if (CS.log) CS.log('eye: a tantrum, it put on', m.name || w[1]);
          if (CS.views && CS.views.streams) CS.views.streams(m, { id: m.id, title: m.name }, { auto: true });
        });
      });
      at(tEnd + 1150, function () { leave(); });
      /* 5. back into the bar, shrinking toward where it came from */
      function leave() {
        var home = eye(), p = home ? from(home) : { x: innerWidth / 2, y: -innerHeight / 2, s: .2 };
        wrap.style.transform = '';
        play(wrap, [{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: 'translate(' + p.x.toFixed(0) + 'px,' + p.y.toFixed(0) + 'px) scale(' + Math.max(.15, p.s).toFixed(3) + ')', opacity: 0 }],
          340, 'cubic-bezier(.23,1,.32,1)');
        play(say, [{ opacity: 1 }, { opacity: 0 }], 200, 'ease-out');
        timers.push(setTimeout(stop, 330));
      }
    }

    /* ---- the mouse on the PC ---- */
    var mouseTimer = 0;
    document.addEventListener('mousemove', function (ev) {
      poke();
      if (still || mouseTimer) return;
      mouseTimer = setTimeout(function () { mouseTimer = 0; }, 120);
      var e = eye();
      if (!e || !awake() || asleep || Date.now() < busyUntil) return;
      mouseAt = Date.now();
      var a = e.getBoundingClientRect();
      var dx = ev.clientX - (a.left + a.width / 2), dy = ev.clientY - (a.top + a.height / 2);
      gaze(e, Math.max(-1, Math.min(1, dx / (innerWidth / 2))) * 7, Math.max(-1, Math.min(1, dy / (innerHeight / 2))) * 4, 180);
    }, { passive: true });

    /* ---- sleepy after a minute alone ---- */
    function poke() {
      lastPoke = Date.now();
      if (asleep) wake();
      clearTimeout(sleepTimer);
      sleepTimer = setTimeout(nod, 60000);
    }
    function nod() {
      var e = eye();
      if (!e || !awake() || Date.now() - lastPoke < 59000) { sleepTimer = setTimeout(nod, 15000); return; }
      asleep = e;
      move(part(e, 'body'), 'scaleY(.32)', 1400, 'cubic-bezier(.45,0,.55,1)', true);
      gaze(e, 0, 2, 1200);
      var z = function () {
        if (asleep !== e) return;
        var n = document.createElement('span');
        n.className = 'le-z';
        n.textContent = 'z';
        part(e, 'fx').appendChild(n);
        gone(play(n, [{ transform: 'translate(10px,-4px) scale(.6)', opacity: 0 }, { transform: 'translate(22px,-14px) scale(1)', opacity: .9, offset: .4 }, { transform: 'translate(34px,-30px) scale(1.2)', opacity: 0 }], 2200, 'ease-out'), n);
        asleep._z = setTimeout(z, 2400);
      };
      z();
    }
    function wake() {
      var e = asleep;
      if (!e) return;
      asleep = null;
      clearTimeout(e._z);
      var b = part(e, 'body');
      if (b._a) { try { b._a.cancel(); } catch (x) { /* done */ } b._a = null; }
      play(b, [{ transform: 'scaleY(.32)' }, { transform: 'scale(1.12,1.2)', offset: .35, easing: 'cubic-bezier(.34,1.56,.64,1)' }, { transform: 'scale(1)' }], 520);
      gaze(e, 0, 0, 300);
      setTimeout(function () { blink(e); }, 600);
      busy(1000);
    }
    ['keydown', 'touchstart', 'click'].forEach(function (t) { document.addEventListener(t, poke, { passive: true, capture: true }); });

    if (!still) { idleTimer = setTimeout(idle, 4000); poke(); }
    return { make: make, focus: focus, peek: peek, feel: function (mood) { var e = eye(); if (e) feel(e, mood); }, blink: function () { var e = eye(); if (e) blink(e); },
      /* a click on the eye on screen, as the viewer's would be (for trying it) */
      hit: function () { var e = eye(); if (e && !still) hit(e); }, anger: function () { return raging ? 'raging' : anger; } };
  })();
  CS.eyeLife = life;

  function start() {
    fillPlayerSpin();
    try { CS.intro.play(); } catch (e) { if (intro && intro.box && intro.box.parentNode) intro.box.parentNode.removeChild(intro.box); intro = null; }
    /* the opening has its own night now (or failed): the cover that hid the page until it began goes */
    var cover = document.getElementById('intro-cover');
    if (cover) cover.parentNode.removeChild(cover);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
