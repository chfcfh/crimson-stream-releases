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

  /* ---------- the living eye: a small pet in the rail (the owner, 2026-12-22: «ابيها تكون لطيفه و حلوه ... يحس انه عنده حيوان
     اليف معه»; it replaces the first one, whose whole mark was squashed to blink, with stickers over it and a tantrum) ----------
     It acts with its body, not with signs: two real lids, a pupil that grows when it likes something, and a body that leans,
     hops and lands. Its eyes move first and its body follows, every motion is a spring, and a new one takes over from wherever
     the last has reached, so it never jumps.
     - It greets the viewer when the app opens and after a video, and more warmly after a day away.
     - It watches what is chosen; staying on a title it turns to look, then acts how it feels about it, by the title's kind.
     - Alone it blinks, looks around, looks at the viewer and shuts its eyes slowly (a cat's kiss), stretches, or hunts a firefly.
       After a minute it nods off, and wakes happy. Late at night it is sleepier.
     - Petting: the pointer over it (PC, the Magic Remote), or «up» again at the top of the rail with any remote. It leans in,
       shuts its eyes and purrs. A press tickles it; many make it roll over, then run about the rail.
     Springs are worked out ahead and handed to the browser as keyframes of transform (WAAPI), so they stay smooth while the page
     is busy. It rests while a video plays, in the background, and with reduced motion. */
  var life = (function () {
    var eyes = [], still = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    var HEART = 'M0 4 C-7 -2 -7 -9 -2.5 -9 C-0.6 -9 0 -7.6 0 -6.6 C0 -7.6 0.6 -9 2.5 -9 C7 -9 7 -2 0 4 Z';
    var DROP = 'M0 -6 C2 -2 4 0.5 4 2.6 C4 4.8 2.2 6.4 0 6.4 C-2.2 6.4 -4 4.8 -4 2.6 C-4 0.5 -2 -2 0 -6 Z';
    var DOT = 'M-5 0 A5 5 0 1 0 5 0 A5 5 0 1 0 -5 0 Z';

    /* ---- its body ----
       In the mark's own units (212 x 100, the middle at 0,0), so it is the same at every size:
       x, y where it looks; d the pupil; u, l the lids (1 open, SHUT past the middle: the upper one down is a sleeping eye, the
       lower one up a smiling one); bx, by where it stands; r its tilt; s squashed (+) or stretched (-) on its feet */
    var REST = { x: 0, y: 0, d: 1, u: 1, l: 1, bx: 0, by: 0, r: 0, s: 0 }, KEYS = Object.keys(REST), SHUT = -.92;
    var SPRING = { snap: [620, 40], quick: [380, 30], soft: [130, 19], bouncy: [330, 15], lazy: [34, 11] };
    var OWN = { x: 'quick', y: 'quick', d: 'soft', u: 'quick', l: 'quick', bx: 'soft', by: 'quick', r: 'soft', s: 'bouncy' };
    var STEP = 25; /* ms between two keyframes */

    var made = 0;
    function make() {
      /* its own window id: a copy on a hidden screen must not take this one's window with it */
      var el = document.createElement('span'), id = 'le-w' + (++made);
      el.className = 'brand-eye live';
      /* the lids keep their thickness however far they close (non-scaling-stroke: its width, in px, is app.css's --lid) */
      var lid = function (cls, d) { return '<path class="' + cls + '" d="' + d + '" fill="none" stroke="' + BONE + '" stroke-linecap="round" vector-effect="non-scaling-stroke"/>'; };
      el.innerHTML =
        '<span class="le-body">' +
          '<svg class="le-cheek" viewBox="-106 -50 212 100"><g fill="#ff5f74"><ellipse cx="-58" cy="18" rx="17" ry="8.5"/><ellipse cx="58" cy="18" rx="17" ry="8.5"/></g></svg>' +
          '<svg viewBox="-106 -50 212 100">' +
            '<clipPath id="' + id + '"><path d="' + LID + '"/></clipPath><g class="le-clip" clip-path="url(#' + id + ')"><g class="le-in"><g class="le-ball">' +
              '<circle r="31" fill="none" stroke="' + RED + '" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + DASH + '" transform="rotate(-62)"/>' +
              '<path d="' + PLAY + '" fill="' + RED + '"/><circle cx="-13" cy="-14" r="5.4" fill="' + BONE + '"/>' +
            '</g></g></g>' +
            lid('le-low', 'M-100 0 Q0 86 100 0') + lid('le-up', 'M-100 0 Q0 -86 100 0') + '</svg>' +
          '<svg class="le-lash" viewBox="-106 -50 212 100"><path d="M-52 34 L-62 50 M0 45 L0 63 M52 34 L62 50" fill="none" stroke="' + BONE + '" stroke-width="7" stroke-linecap="round"/></svg>' +
        '</span><span class="le-fx"></span>';
      el._now = { to: copy(REST), at: 0, path: null };
      if (!still) {
        el.addEventListener('click', function () { boop(el); });
        el.addEventListener('mouseenter', function () { el._hover = true; petting(el, true); });
        el.addEventListener('mouseleave', function () { el._hover = false; petting(el, false); });
      }
      eyes.push(el);
      return el;
    }
    function copy(o) { var n = {}; for (var k in o) n[k] = o[k]; return n; }
    function part(e, cls) { return e._p && e._p[cls] || ((e._p = e._p || {})[cls] = e.querySelector('.le-' + cls)); }
    function n2(v) { return Math.round(v * 100) / 100; }
    /* a pose as the transform of each layer. The iris is cut by the lids: a window that narrows with them, its inside kept whole */
    var CSS = {
      body: function (p) { return 'translate(' + n2(p.bx / 2.12) + '%,' + n2(p.by) + '%) rotate(' + n2(p.r) + 'deg) scale(' + n2(1 + p.s * .75) + ',' + n2(1 - p.s) + ')'; },
      up: function (p) { return 'scaleY(' + n2(p.u) + ')'; },
      low: function (p) { return 'scaleY(' + n2(p.l) + ')'; },
      clip: function (p) { return 'translateY(' + n2(43 * (p.l - p.u) / 2) + 'px) scaleY(' + (p.u + p.l < .12 ? .001 : Math.round(gap(p) * 1000) / 1000) + ')'; },
      'in': function (p) { return 'scaleY(' + n2(1 / gap(p)) + ') translateY(' + n2(-43 * (p.l - p.u) / 2) + 'px)'; },
      ball: function (p) { return 'translate(' + n2(p.x) + 'px,' + n2(p.y) + 'px) scale(' + n2(p.d) + ')'; },
      cheek: function (p) { return String(n2(Math.max(0, Math.min(.85, -p.l * 1.1)))); } /* its cheeks warm as it smiles: an opacity */
    };
    function gap(p) { return Math.max(.03, (p.u + p.l) / 2); }
    /* which layers each part of the pose moves: the rest are left alone */
    var MOVES = { x: ['ball'], y: ['ball'], d: ['ball'], u: ['up', 'clip', 'in'], l: ['low', 'clip', 'in', 'cheek'], bx: ['body'], by: ['body'], r: ['body'], s: ['body'] };
    /* the lids and the iris must never part: a property the browser can't hand to its compositor keeps them all on one clock */
    var INNER = { up: 1, low: 1, clip: 1, 'in': 1, ball: 1 };
    /* where it is at this moment, and how fast it is going */
    function current(e) {
      var w = e._now, out = { p: {}, v: {} };
      var i = w.path ? (Date.now() - w.at) / STEP : 1e9, last = w.path ? w.path.length - 1 : 0;
      KEYS.forEach(function (k) {
        if (!w.path || i >= last) { out.p[k] = w.to[k]; out.v[k] = 0; return; }
        var a = Math.floor(i), f = i - a, A = w.path[a][k], B = w.path[a + 1][k];
        out.p[k] = A + (B - A) * f; out.v[k] = (B - A) / STEP * 1000;
      });
      return out;
    }
    /* go to a pose (only what it names changes), on a spring; each part has its own unless one is given */
    function go(e, pose, spring) {
      if (!e || !e._now) return;
      var c = current(e), w = e._now, p = c.p, v = c.v, path = [copy(p)], dt = STEP / 5 / 1000;
      if (!w.on) w.on = {};
      for (var k in pose) { w.to[k] = pose[k]; w.on[k] = SPRING[spring || OWN[k]]; }
      /* only the parts that move are worked out */
      var live = KEYS.filter(function (k) { return Math.abs(p[k] - w.to[k]) > .001 || Math.abs(v[k]) > .001; });
      for (var i = 0; i < 60 && live.length; i++) {
        var calm = true;
        for (var j = 0; j < live.length; j++) {
          var key = live[j], sp = w.on[key] || SPRING[OWN[key]], t = w.to[key];
          for (var q = 0; q < 5; q++) { v[key] += ((t - p[key]) * sp[0] - v[key] * sp[1]) * dt; p[key] += v[key] * dt; }
          var fine = key === 'd' || key === 'u' || key === 'l' || key === 's' ? .006 : .15;
          if (Math.abs(t - p[key]) > fine || Math.abs(v[key]) > fine * 12) calm = false;
        }
        path.push(copy(p));
        if (calm) break;
      }
      path[path.length - 1] = copy(w.to);
      w.path = path; w.at = Date.now();
      var layers = [];
      live.forEach(function (k) { MOVES[k].forEach(function (n) { if (layers.indexOf(n) < 0) layers.push(n); }); });
      layers.forEach(function (n) {
        var node = part(e, n), prop = n === 'cheek' ? 'opacity' : 'transform', old = node._a, end = CSS[n](w.to);
        node.style[prop] = end;
        if (!node.animate) return;
        node._a = node.animate(path.map(function (p) { var o = {}; o[prop] = CSS[n](p); if (INNER[n]) o.strokeOpacity = '1'; return o; }), { duration: (path.length - 1) * STEP, easing: 'linear' });
        if (old) old.cancel();
      });
    }
    /* a little scene: [ms, pose or function, spring]..., cut short by the next one. It ends back at rest unless told not to */
    var scene = null, busyUntil = 0;
    function act(e, steps, len, stay) {
      cut();
      /* whatever the last act left half done lets go, except what this one begins with */
      if (!stay) {
        var first = typeof steps[0][1] === 'function' ? {} : steps[0][1], rest = {};
        ['d', 'u', 'l', 'bx', 'by', 'r', 's'].forEach(function (k) { if (first[k] === undefined && e._now.to[k] !== REST[k]) rest[k] = REST[k]; });
        go(e, rest);
      }
      scene = { e: e, timers: steps.map(function (s) {
        return setTimeout(function () { if (e.isConnected) { if (typeof s[1] === 'function') s[1](); else go(e, s[1], s[2]); } }, s[0]);
      }) };
      if (!stay) scene.timers.push(setTimeout(function () { settle(e); }, len));
      busyUntil = Date.now() + len;
    }
    function cut() { if (scene) { scene.timers.forEach(clearTimeout); scene = null; } }
    function settle(e, spring) { go(e, { d: 1, u: 1, l: 1, bx: 0, by: 0, r: 0, s: 0 }, spring); if (chosen) look(e, chosen); else go(e, { x: 0, y: 0 }); }
    function free() { return Date.now() >= busyUntil && !asleep && !petted; }

    /* the eye on the screen shown now (each screen has its own) */
    function eye() {
      var top = CS.nav && CS.nav.top && CS.nav.top(), root = top && (top.el || top.root);
      eyes = eyes.filter(function (e) { return e.isConnected; });
      for (var i = eyes.length - 1; i >= 0; i--) {
        var e = eyes[i];
        if (e.offsetWidth && (!root || !root.contains || root.contains(e))) return e;
      }
      return null;
    }
    function playing() { return !!(document.body && document.body.classList.contains('playing')); }
    function awake() { return !still && !document.hidden && !playing(); }
    function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
    function late() { var h = new Date().getHours(); return h >= 1 && h < 5; }

    /* ---- things around it: a heart, a tear, a firefly ---- */
    function bit(e, path, color, x, y, size, cls) {
      var s = document.createElement('span');
      s.className = 'le-bit' + (cls ? ' ' + cls : '');
      s.style.left = x + 'px'; s.style.top = y + 'px'; s.style.width = s.style.height = size + 'px';
      s.style.margin = (-size / 2) + 'px 0 0 ' + (-size / 2) + 'px';
      s.innerHTML = '<svg viewBox="-10 -10 20 20"><path d="' + path + '" fill="' + color + '"/></svg>';
      part(e, 'fx').appendChild(s);
      return s;
    }
    function fly(node, frames, ms, easing, delay) {
      var bye = function () { if (node.parentNode) node.parentNode.removeChild(node); };
      if (!node.animate) { bye(); return; }
      node.animate(frames, { duration: ms, easing: easing || 'linear', delay: delay || 0, fill: 'both' }).onfinish = bye;
    }
    function heart(e, x, delay, size) {
      var lean = x < 0 ? -1 : 1;
      fly(bit(e, HEART, RED, x, -18, size || 15), [{ transform: 'translate(0,8px) scale(.5)', opacity: 0 }, { transform: 'translate(' + lean * 3 + 'px,-4px) scale(1.08)', opacity: 1, offset: .25 },
        { transform: 'translate(' + -lean * 2 + 'px,-16px) scale(1) rotate(' + lean * 9 + 'deg)', opacity: 1, offset: .62 }, { transform: 'translate(' + lean * 4 + 'px,-30px) scale(.9)', opacity: 0 }], 1500, 'cubic-bezier(.3,.6,.4,1)', delay);
    }

    /* ---- looking ---- */
    var chosen = null, seenAt = {}, dwell = 0, follow = 0, bigAt = 0, moves = [];
    function look(e, target, spring) {
      if (!target || !target.getBoundingClientRect) return;
      var a = e.getBoundingClientRect(), b = target.getBoundingClientRect();
      if (!a.width || !b.width) return;
      lookTo(e, b.left + b.width / 2 - a.left - a.width / 2, b.top + b.height / 2 - a.top - a.height / 2, spring);
    }
    /* the eye goes there at once, the body leans after it */
    function lookTo(e, dx, dy, spring) {
      var far = Math.sqrt(dx * dx + dy * dy) || 1, reach = Math.min(1, far / (innerWidth * .28));
      var x = dx / far * reach, y = dy / far * reach;
      go(e, { x: x * 19, y: y * 8, bx: x * 5, r: x * (y > .3 ? -4 : 3) }, spring);
    }

    /* ---- what it does ---- */
    function blink(e, twice) {
      var c = e._now.to.u, f = [[0, { u: SHUT }, 'snap'], [120, { u: c }, 'quick']];
      if (twice) f = f.concat([[300, { u: SHUT }, 'snap'], [420, { u: c }, 'quick']]);
      f.forEach(function (s) { setTimeout(function () { if (e.isConnected && !asleep && (free() || s[1].u !== SHUT)) go(e, s[1], s[2]); }, s[0]); });
    }
    var HAPPY = { l: SHUT, u: 1.04 }, OPEN = { u: 1, l: 1 };
    function join(a, b) { var n = copy(a); for (var k in b) n[k] = b[k]; return n; }
    function hop(at, high, face) {
      return [[at, join({ s: .2, by: 5 }, face || {}), 'quick'], [at + 110, { s: -.16, by: -high }, 'quick'], [at + 270, { s: .2, by: 3 }, 'quick'], [at + 370, { s: 0, by: 0 }, 'bouncy']];
    }
    /* a cat before its jump: down low, the back wiggling */
    function pounce(at, side) {
      var f = [[at, { s: .24, by: 9, d: 1.16, u: .92 }, 'quick']];
      for (var i = 0; i < 6; i++) f.push([at + 260 + i * 85, { r: i % 2 ? 5 : -5, bx: i % 2 ? 4 : -4 }, 'snap']);
      return f.concat([[at + 800, { r: side * 7, bx: side * 16, by: -30, s: -.2, u: 1.08 }, 'quick'], [at + 990, { by: 4, s: .24, r: 0 }, 'quick'], [at + 1100, { by: 0, s: 0, bx: 0 }, 'bouncy']]);
    }
    var ACTS = {
      /* pleased to see the viewer */
      greet: function (e) {
        var warm = away > 20 * 36e5;
        act(e, [[0, { x: 0, y: 0, d: 1.1 }]].concat(hop(60, 24, HAPPY), hop(520, 17), warm ? hop(960, 24) : [], [[warm ? 1500 : 1080, join(OPEN, { d: 1.12, r: 5 }), 'soft'], [warm ? 2150 : 1700, { r: 0 }, 'soft']]), warm ? 2700 : 2200);
        if (warm) { heart(e, -34, 500); heart(e, 30, 800, 13); heart(e, -6, 1150, 16); }
        away = 0;
      },
      /* it adores this one: the pupil grows, the eyes shut slowly, and it leans toward it */
      love: function (e) {
        act(e, [[0, { d: 1.16, u: 1.05 }, 'soft'], [520, join(HAPPY, { r: 6, by: -4 }), 'soft'], [1500, { r: -4 }, 'soft'], [2100, join(OPEN, { r: 0, by: 0 }), 'soft']], 2700);
        heart(e, 32, 700);
        if (Math.random() < .5) heart(e, -30, 1150, 12);
      },
      /* it sinks out of sight, looks over the edge, and comes back up when nothing happens */
      scared: function (e) {
        act(e, [[0, { u: 1.12, l: 1.08, d: .8, s: -.1 }, 'snap'], [300, { by: 22, s: .14, u: .12, l: .8, d: .85 }, 'quick'], [1050, { u: .45, x: -14 }, 'quick'], [1500, { x: 14 }, 'quick'], [1950, { x: 0, u: SHUT }, 'snap'], [2100, join(OPEN, { by: 0, s: 0, d: 1 }), 'soft']], 2700);
      },
      /* a cartoon, a comedy: it bounces with its eyes shut from laughing */
      glad: function (e) {
        act(e, hop(0, 18, HAPPY).concat(hop(430, 14), [[860, { r: 6 }, 'quick'], [1040, { r: -6 }, 'quick'], [1220, { r: 0 }, 'soft'], [1450, OPEN, 'quick']]), 1800);
      },
      /* action and sport: ready to jump on it */
      hunt: function (e) { act(e, pounce(0, chosen && e.getBoundingClientRect().left < chosen.getBoundingClientRect().left ? 1 : -1).concat([[1500, { d: 1, u: 1 }, 'soft']]), 2000); },
      /* a sad one: it looks up at the viewer with big wet eyes */
      sad: function (e) {
        act(e, [[0, { x: 0, y: 6, u: .62, by: 6, r: -4 }, 'soft'], [900, { y: -7, d: 1.2, u: .84 }, 'soft'], [2300, { u: SHUT }, 'quick'], [2480, join(OPEN, { by: 0, r: 0, d: 1 }), 'soft']], 3000);
        fly(bit(e, DROP, '#a8d8ff', 11, 9, 11), [{ transform: 'translateY(-3px) scale(.5)', opacity: 0 }, { transform: 'translateY(0) scale(1)', opacity: .95, offset: .35 }, { transform: 'translateY(3px) scale(1)', opacity: .95, offset: .55 }, { transform: 'translateY(19px) scale(.9)', opacity: 0 }], 1400, 'ease-in', 1300);
      },
      /* what is this? its head to one side, then to the other */
      curious: function (e) { act(e, [[0, { r: -13, u: 1.05, d: 1.08, by: -4 }, 'soft'], [850, { r: 13 }, 'soft'], [1650, { r: 0, by: 0, d: 1 }, 'soft']], 2100); },
      /* something great: it stands tall, eyes wide and shining */
      wow: function (e) { act(e, [[0, { s: .14, by: 4 }, 'quick'], [130, { s: -.16, by: -9, u: 1.14, l: 1.1, d: 1.2 }, 'bouncy'], [1150, { u: SHUT }, 'snap'], [1270, { u: 1.1 }, 'quick'], [1650, join(OPEN, { s: 0, by: 0, d: 1 }), 'soft']], 2100); },
      yawn: function (e) { act(e, [[0, { u: .5, l: .8, y: -4 }, 'soft'], [420, { s: -.2, u: SHUT, by: -6, r: -5 }, 'soft'], [1500, { s: .1, by: 2, r: 0 }, 'soft'], [1800, { u: .55, s: 0, by: 0 }, 'soft'], [2150, { u: SHUT }, 'quick'], [2290, OPEN, 'quick']], 2700); },
      /* one it knows: the viewer is halfway through it */
      again: function (e) { act(e, [[0, { u: 1.08, d: 1.12 }, 'quick'], [260, { by: 8, s: .08 }, 'quick'], [420, { by: -3, s: 0 }, 'quick'], [600, { by: 8, s: .08 }, 'quick'], [760, join(HAPPY, { by: 0, s: 0 }), 'soft'], [1400, OPEN, 'quick']], 1800); },
      /* the small ones, between the big: a look at the viewer and back, a tilt, a slow blink, a lift of the lids */
      share: function (e) { act(e, [[0, { x: 0, y: 0, r: 0, bx: 0, d: 1.06 }, 'quick'], [620, { u: SHUT }, 'quick'], [780, { u: 1 }, 'quick'], [1000, function () { if (chosen) look(e, chosen); }]], 1300); },
      tilt: function (e) { act(e, [[0, { r: pick([-10, 10]), d: 1.05 }, 'soft'], [900, { r: 0 }, 'soft']], 1200); },
      slow: function (e) { act(e, [[0, { x: 0, y: 0, u: .5 }, 'soft'], [380, { u: SHUT }, 'soft'], [1150, { u: 1 }, 'soft']], 1700); },
      perk: function (e) { act(e, [[0, { u: 1.1, by: -6, s: -.06, d: 1.08 }, 'bouncy'], [650, { u: 1, by: 0, s: 0 }, 'soft']], 1000); },
      /* alone */
      around: function (e) { var a = pick([-1, 1]); act(e, [[0, { x: 16 * a, r: 2 * a }, 'quick'], [750, { x: 12 * a, y: 5 }, 'quick'], [1350, { x: -15 * a, y: -2, r: -2 * a }, 'quick'], [2100, { x: 0, y: 0, r: 0 }, 'quick']], 2500); },
      stretch: function (e) { act(e, [[0, { s: .26, by: 8, bx: -10, u: .6 }, 'soft'], [650, { bx: 12, s: .2 }, 'soft'], [1250, { s: -.16, bx: 0, by: -6, u: SHUT }, 'soft'], [1900, { s: 0, by: 0, u: 1 }, 'bouncy'], [2100, { r: 5 }, 'snap'], [2180, { r: -5 }, 'snap'], [2260, { r: 4 }, 'snap'], [2340, { r: 0 }, 'quick']], 2700); },
      /* a firefly comes by: it follows it, jumps for it, misses, and looks at the viewer as if nothing happened */
      firefly: function (e) {
        var side = -1, at = [[-74, -16], [-40, -30], [-62, 12], [-30, 26], [-46, -2]], f = at.map(function (p, i) {
          return { transform: 'translate(' + p[0] + 'px,' + p[1] + 'px) scale(' + (i ? 1 : .3) + ')', opacity: i ? 1 : 0, offset: i * .17, easing: 'ease-in-out' };
        });
        f.push({ transform: 'translate(-48px,-4px) scale(1)', opacity: 1, offset: .84, easing: 'cubic-bezier(.3,0,.5,1)' }, { transform: 'translate(-84px,-58px) scale(.4)', opacity: 0 });
        fly(bit(e, DOT, '#ffd98a', 0, 0, 9, 'le-spark'), f, 4300);
        act(e, at.map(function (p, i) { return [i * 731, { x: p[0] / 4, y: p[1] / 3.4, r: p[0] / 26, d: 1.1 }, 'quick']; }).concat(pounce(2750, side), [[3950, { x: -15, y: -9 }, 'quick'], [4700, { x: 0, y: 0, d: 1 }, 'soft'], [5150, { u: SHUT }, 'snap'], [5270, { u: 1 }, 'quick']]), 5700);
      },
      /* moved about too fast to follow: it shakes its head and starts again */
      lost: function (e) { act(e, [[0, { x: 0, y: 0, u: SHUT, s: .1 }, 'quick'], [170, { r: 9 }, 'snap'], [260, { r: -9 }, 'snap'], [350, { r: 8 }, 'snap'], [440, { r: -6 }, 'snap'], [530, { r: 0, s: 0 }, 'quick'], [680, { u: 1.08 }, 'quick']], 1000); }
    };
    /* the first word an act gets: its old names still reach it (views.js, and the tests on a TV) */
    function feel(e, mood) { if (e && ACTS[mood]) ACTS[mood](e); }

    /* ---- what is chosen ---- */
    function focus(el) {
      poke();
      chosen = el;
      if (still) return;
      clearTimeout(dwell); clearTimeout(follow);
      var now = Date.now();
      moves.push(now);
      while (now - moves[0] > 1300) moves.shift();
      var fast = moves.length;
      /* it looks there once the remote rests a moment: measuring the page and working its springs out for every card passed over
         would cost the TV */
      follow = setTimeout(function () {
        var e = eye(), t = Date.now();
        if (chosen !== el || !e || !awake() || running) return;
        if (petted) { if (petted._hover) return; clearTimeout(petted._pet); petting(petted, false); return; } /* the remote went on */
        if (fast >= 8 && t - bigAt > 15000) { bigAt = t; feel(e, 'lost'); return; }
        if (scene && scene.e === e && t < busyUntil && fast > 1) { cut(); busyUntil = 0; settle(e); } /* the viewer moved on: so does it */
        else if (t >= busyUntil) look(e, el);
      }, 110);
      var m = el && el._meta;
      if (!m || !m.id) return;
      dwell = setTimeout(function () {
        var cur = CS.nav && CS.nav.current && CS.nav.current(), e2 = eye();
        if (cur !== el || !e2 || !free() || !awake()) return;
        var t = Date.now(), mood = t - bigAt > 9000 && !(seenAt[m.id] && t - seenAt[m.id] < 180000) ? moodOf(m, el) : null;
        if (mood) { bigAt = t; seenAt[m.id] = t; } else mood = pick(['share', 'tilt', 'slow', 'perk']);
        feel(e2, mood);
      }, 650);
    }
    /* how it feels about a title: by its kinds, its rating, and whether the viewer is halfway through it */
    function moodOf(m, el) {
      var g = (m.genres || []).map(function (x) { return String(x).toLowerCase(); }).join('|'), rate = +m.imdbRating || 0, list = [];
      var add = function (words, moods) { if (words.some(function (w) { return g.indexOf(w) >= 0; })) list = list.concat(moods); };
      if (el && el.querySelector && el.querySelector('.progress')) return 'again';
      add(['horror', 'رعب', 'zombie', 'زومبي', 'vampire', 'demons', 'شياطين'], ['scared', 'scared']);
      add(['romance', 'رومان'], ['love', 'love']);
      add(['comedy', 'كوميد', 'parody', 'ساخر', 'animation', 'رسوم', 'family', 'عائلي', 'kids', 'أطفال', 'music', 'موسيق'], ['glad']);
      add(['war', 'حرب', 'tragedy', 'مأساة', 'drama', 'دراما'], ['sad']);
      add(['action', 'أكشن', 'adventure', 'مغامرة', 'sport', 'رياضة', 'racing', 'سباق', 'martial', 'قتالية'], ['hunt']);
      add(['crime', 'جريمة', 'thriller', 'إثارة', 'mystery', 'غموض', 'documentary', 'وثائقي', 'history', 'تاريخ', 'sci-fi', 'science fiction', 'خيال علمي', 'psychological', 'نفسي'], ['curious']);
      add(['anime', 'أنمي', 'fantasy', 'خيال', 'magic', 'سحر'], ['wow']);
      if (/^kitsu:/.test(m.id)) list.push('wow', 'glad');
      if (rate >= 8.5) list.push('wow', 'love');
      if (rate > 0 && rate < 5.5) list = ['yawn'];
      return pick(list.length ? list : ['curious', 'glad']);
    }

    /* ---- petting and playing ---- */
    var petted = null, petTimer = 0, pokes = 0, pokeTimer = 0, running = false;
    function petting(e, on) {
      clearTimeout(petTimer);
      if (running) return;
      if (!on) {
        if (petted !== e) return;
        petted = null;
        e.classList.remove('purr');
        act(e, [[0, join(OPEN, { r: 0, d: 1.1, by: 0, s: 0 }), 'quick'], [500, { d: 1 }, 'soft']], 900);
        return;
      }
      wake(true);
      cut();
      petted = e;
      nuzzle(e);
      var love = function () { if (petted !== e || !e.isConnected) return; heart(e, pick([-30, 30, -8]), 0, 12 + Math.random() * 5); go(e, { r: -e._now.to.r }, 'soft'); petTimer = setTimeout(love, 1900); };
      petTimer = setTimeout(love, 1100);
    }
    function nuzzle(e) { go(e, join(HAPPY, { x: 0, y: 0, r: 6, s: .08, by: 2, bx: 0, d: 1.1 }), 'soft'); e.classList.add('purr'); }
    /* any remote: «up» once more at the top of the rail */
    function petByKey(e) {
      if (petted !== e) petting(e, true); else clearTimeout(e._pet);
      clearTimeout(e._pet);
      e._pet = setTimeout(function () { if (!e._hover) petting(e, false); }, 1500);
    }
    function boop(e) {
      wake(true);
      if (running) return;
      pokes++;
      clearTimeout(pokeTimer);
      pokeTimer = setTimeout(function () { pokes = 0; }, 2600);
      e.classList.remove('purr');
      var back = [[pokes === 4 ? 1250 : 620, function () { if (petted === e) nuzzle(e); else settle(e); }]];
      if (pokes >= 7) { pokes = 0; run(e); return; }
      if (pokes === 4) {
        /* it rolls right over */
        act(e, [[0, join(HAPPY, { s: .22, by: 6 }), 'quick'], [130, { by: -20, s: 0, r: 360 }, 'soft'], [620, { by: 0, s: .14 }, 'quick'], [730, { s: 0 }, 'bouncy'], [1240, function () { turnBack(e); }]].concat(back), 1300, true);
        heart(e, -32, 300); heart(e, 30, 520, 13);
        return;
      }
      /* pressed down, it springs back, tickled */
      act(e, [[0, join(HAPPY, { s: .34, by: 9, r: 0 }), 'snap'], [90, { s: -.12, by: -10 }, 'bouncy'], [200, { r: pick([-9, 9]) }, 'quick'], [330, { r: 0, by: 0, s: 0 }, 'bouncy']].concat(back), 700, true);
      if (pokes === 2) heart(e, pick([-30, 30]), 60);
    }
    /* 360° is 0°: put back without a turn */
    function turnBack(e) { var w = e._now; w.path = null; w.to.r = 0; go(e, { r: 0 }); }
    /* too happy to stay put: down the rail and back, twice (on a title page, along its top) */
    function run(e) {
      running = true;
      cut();
      petted = null;
      clearTimeout(petTimer);
      var rail = e.closest && e.closest('.rail'), far = rail ? Math.max(200, rail.offsetHeight - 330) : 420, ax = rail ? 'Y' : 'X';
      var T = function (v, r) { return 'translate' + ax + '(' + v + 'px) rotate(' + r + 'deg)'; }, E = 'cubic-bezier(.65,0,.35,1)';
      go(e, { u: 1.08, l: 1, d: 1.15, s: 0, by: 0, bx: 0, r: 0, x: rail ? 0 : 14, y: rail ? 8 : 0 }, 'quick');
      e.classList.add('le-run');
      var done = function () { running = false; e.classList.remove('le-run'); if (e.isConnected) act(e, hop(0, 14, HAPPY).concat([[620, { u: 1, l: 1, d: 1.1, x: 0, y: 0, s: .08 }, 'quick'], [860, { s: 0 }, 'quick'], [1060, { s: .08 }, 'quick'], [1260, { s: 0 }, 'quick'], [1460, { s: .06 }, 'quick'], [1660, { s: 0 }, 'soft']]), 2000); };
      if (!e.animate) { done(); return; }
      e.animate([{ transform: T(0, 0), easing: E }, { transform: T(far, 0), offset: .3, easing: E }, { transform: T(far * .15, 0), offset: .55, easing: E }, { transform: T(far * .6, 0), offset: .77, easing: E }, { transform: T(0, 0) }], { duration: 2300 }).onfinish = done;
      [350, 900, 1450, 2000].forEach(function (t, i) { setTimeout(function () { if (running) go(e, rail ? { y: i % 2 ? 8 : -8, s: i % 2 ? -.1 : .14 } : { x: i % 2 ? 14 : -14, s: i % 2 ? -.1 : .14 }, 'quick'); }, t); });
    }
    /* the pointer: it follows it with its eyes */
    var mouseTimer = 0;
    document.addEventListener('mousemove', function (ev) {
      poke();
      if (still || mouseTimer) return;
      mouseTimer = setTimeout(function () { mouseTimer = 0; }, 90);
      var e = eye();
      if (!e || !awake() || !free()) return;
      var a = e.getBoundingClientRect();
      lookTo(e, ev.clientX - a.left - a.width / 2, ev.clientY - a.top - a.height / 2);
    }, { passive: true });

    /* ---- the title page: it came along. It looks over the top edge first, then drops in ---- */
    function peek(screen) {
      if (!screen || window.CS_ANDROID) return null;
      var box = document.createElement('div');
      box.className = 'peek';
      box.setAttribute('aria-hidden', 'true');
      var e = make();
      e.classList.add('peek-eye');
      box.appendChild(e);
      screen.appendChild(box);
      if (still || !e.animate) return box;
      var OUT = 'cubic-bezier(.22,1,.36,1)';
      e.animate([{ transform: 'translateY(-170px)', easing: OUT }, { transform: 'translateY(-84px)', offset: .16 }, { transform: 'translateY(-84px)', offset: .74, easing: 'cubic-bezier(.5,0,.8,.5)' }, { transform: 'translateY(0)' }], { duration: 2100, delay: 700, fill: 'backwards' });
      setTimeout(function () {
        if (!e.isConnected || eye() !== e) return;
        act(e, [[0, { x: 15, y: 9 }, 'quick'], [480, { x: -15, y: 9 }, 'quick'], [960, { x: 0, y: 5, u: 1.08 }, 'quick'], [1130, { s: -.14 }, 'quick'], [1390, { s: .3, by: 6 }, 'snap'], [1500, join(HAPPY, { s: 0, by: 0, y: 0 }), 'bouncy'], [2050, OPEN, 'quick']], 2500);
      }, 710);
      busyUntil = Date.now() + 3200;
      return box;
    }

    /* ---- alone, asleep, awake ---- */
    var asleep = null, sleepTimer = 0, lastPoke = Date.now(), away = 0, wasPlaying = false, greeted = false, soloAt = Date.now() + 9000, winkAt = 0;
    function beat() {
      setTimeout(beat, 700);
      var t = Date.now();
      if (playing()) { wasPlaying = true; return; }
      var e = eye();
      if (!e || !awake() || (CS.intro && CS.intro.playing && CS.intro.playing())) return;
      if (!e.closest('.peek') && (!greeted || wasPlaying) && free()) {
        greeted = true; wasPlaying = false; bigAt = t;
        feel(e, 'greet');
        return;
      }
      if (!free()) return;
      if (t > winkAt) { winkAt = t + 2400 + Math.random() * 4200; blink(e, Math.random() < .2); return; }
      if (t > soloAt && t - lastPoke > 7000) {
        soloAt = t + 9000 + Math.random() * 9000;
        winkAt = t + 5000;
        feel(e, late() ? pick(['yawn', 'slow', 'around', 'stretch']) : pick(['around', 'slow', 'around', 'stretch', 'firefly', 'curious', 'slow']));
      }
    }
    function poke() {
      lastPoke = Date.now();
      if (asleep) wake();
      clearTimeout(sleepTimer);
      sleepTimer = setTimeout(doze, late() ? 40000 : 65000);
    }
    /* its head drops, it catches itself, and then it sleeps */
    function doze() {
      var e = eye();
      if (!e || !awake() || petted || running) { sleepTimer = setTimeout(doze, 15000); return; }
      cut();
      asleep = e;
      var t = [[0, { u: .3, l: 1, s: 0, x: 0, y: 4, by: 5, bx: 0, r: 4, d: 1 }, 'lazy'], [1900, { u: SHUT, by: 12, r: 9 }, 'lazy'], [3300, { u: .75, by: 0, r: 0 }, 'quick'], [4000, { u: .3 }, 'lazy'], [5400, { u: SHUT, by: 9, r: 7, s: .05 }, 'lazy'],
        [7000, function () { e.classList.add('le-sleep'); zz(); }]];
      e._doze = t.map(function (s) { return setTimeout(function () { if (asleep === e) { if (typeof s[1] === 'function') s[1](); else go(e, s[1], s[2]); } }, s[0]); });
      function zz() {
        if (asleep !== e || !e.isConnected) return;
        if (awake()) {
          var n = document.createElement('span');
          n.className = 'le-z';
          n.textContent = 'z';
          part(e, 'fx').appendChild(n);
          fly(n, [{ transform: 'translate(-26px,-10px) scale(.6)', opacity: 0 }, { transform: 'translate(-34px,-20px) scale(1)', opacity: .8, offset: .4 }, { transform: 'translate(-30px,-36px) scale(1.15)', opacity: 0 }], 2600, 'ease-out');
        }
        e._doze.push(setTimeout(zz, 3600));
      }
    }
    function wake(now) {
      var e = asleep;
      if (!e) return;
      asleep = null;
      (e._doze || []).forEach(clearTimeout);
      e.classList.remove('le-sleep');
      soloAt = Date.now() + 9000;
      if (now) { settle(e); return; }
      act(e, [[0, { u: .25, by: 4, r: 3 }, 'quick'], [420, { u: SHUT }, 'quick'], [560, { u: 1.1, s: -.14, by: -7, r: 0 }, 'bouncy'], [1000, { r: 6, u: SHUT }, 'snap'], [1080, { r: -6 }, 'snap'], [1160, { r: 5 }, 'snap'], [1240, { r: 0, s: 0, by: 0 }, 'quick'], [1330, HAPPY, 'quick'], [1900, OPEN, 'quick']], 2200);
    }
    document.addEventListener('keydown', function (ev) {
      poke();
      if (still || ev.keyCode !== 38) return;
      var cur = CS.nav && CS.nav.current && CS.nav.current(), e = eye();
      if (e && cur && cur.matches && cur.matches('.rail .tab') && !cur.previousElementSibling && awake() && !running) petByKey(e);
    }, { passive: true, capture: true });
    ['touchstart', 'click'].forEach(function (t) { document.addEventListener(t, poke, { passive: true, capture: true }); });

    if (!still) {
      try {
        var was = +localStorage.getItem('cs.eyeSeen') || 0;
        away = was ? Date.now() - was : 0;
        localStorage.setItem('cs.eyeSeen', String(Date.now()));
      } catch (x) { /* no storage: an ordinary hello */ }
      setTimeout(beat, 1200);
      poke();
    }
    return { make: make, focus: focus, peek: peek, moods: Object.keys(ACTS), moodOf: moodOf,
      /* for trying it: an act, a press, a pet, sleep */
      feel: function (mood) { var e = eye(); if (e && !still) { petted = null; feel(e, mood); } }, blink: function () { var e = eye(); if (e) blink(e); },
      hit: function () { var e = eye(); if (e && !still) boop(e); }, pet: function () { var e = eye(); if (e && !still) petByKey(e); }, sleep: function () { doze(); } };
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
