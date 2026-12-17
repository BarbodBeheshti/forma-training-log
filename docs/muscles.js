// Anatomical thumbnails. Each group draws the left side once and mirrors it.
(() => {
  const edge = '#24262a';
  const palette = ['#63696d', '#777e82', '#8f9699', '#a9afb1'];
  const lime = ['#9cc640', '#bde74c', '#cdfb5e', '#e0ff90'];
  const cache = new Map();
  globalThis.muscleArt = function muscleArt(group) {
    if (cache.has(group)) return cache.get(group);
    const rear = ['back', 'lats', 'rear delts', 'triceps'].includes(group);
    const thigh = ['quads', 'hamstrings', 'glutes'].includes(group);
    const view = group === 'glutes' ? '10 0 108 108' : '0 0 128 128';
    let paths = '';
    const draw = (d, tone, name, weight = 2) => {
      const fill = (name === group && name ? lime : palette)[tone];
      paths += '<path fill="' + fill + '" stroke-width="' + weight + '" d="' + d + '"/>';
    };
    const sheen = (d, name) => draw(d, 3, name, 0);
    if (group === 'calves') {
      // Posterior leg from the back of the knee to the Achilles tendon.
      draw('M18-3H57L52 18Q62 40 58 56Q55 72 45 92L43 112L47 131H23L24 115Q27 99 21 81Q11 58 13 38L20 20Z', 0);
      draw('M18-3H33L34 20L24 28Z M38-3H58L50 24L43 29Z', 1);
      draw('M20 20Q24 30 21 51L23 75Q11 57 13 39Z', 1);
      draw('M22 49L36 72L32 102L26 85Z M53 55Q51 76 40 99L39 70Z', 1, 'calves');
      draw('M33 19Q34 22 35 30Q37 54 32 71Q21 69 19 54Q15 33 26 24Z', 2, 'calves');
      draw('M48 17Q43 27 39 30Q34 53 36 79Q48 79 55 60Q64 32 48 17Z', 2, 'calves');
      sheen('M48 26Q53 42 44 64Q59 46 48 26Z M28 29Q20 45 28 56Q25 42 31 30Z','calves');
      draw('M36 81L39 99L43 119L32 122L34 103Z', 2);
    } else if (thigh) {
      if (group === 'quads') {
        // Vastus lateralis, rectus femoris and the teardrop of vastus medialis.
        draw('M64-4H28L26 10Q11 36 15 60L21 94L19 104Q12 114 12 132H48L50 107L54 99L57 76Q62 63 64 35Z', 0);
        draw('M28-4Q28 13 39 19L64 36V-4Z', 2);
        draw('M62 3L41-2L62 18Z M31-3Q33 15 58 23L41 9Z', 1);
        draw('M26 10Q30 18 35 21L22 45Q19 32 26 10Z', 1);
        draw('M42 22L64 35Q63 53 55 77Z', 1);
        draw('M39 20Q56 39 57 69Q49 44 35 23Z', 0);
        draw('M31 28Q13 41 15 59Q17 76 24 88L33 94Q26 73 28 59Z', 2, 'quads');
        draw('M34 21Q46 31 46 54Q47 74 36 94Q27 77 28 56Q28 38 34 21Z', 2, 'quads');
        draw('M47 46Q50 56 45 72Q37 83 40 97Q49 98 54 85Q58 66 47 46Z', 2, 'quads');
        sheen('M35 31Q27 55 36 74Q32 50 38 34Z M51 70L44 90Q51 88 51 70Z', 'quads');
        draw('M22 89L30 94L42 99L51 95L47 105L34 114L24 107Z', 1);
        draw('M28 97L39 99L38 108L33 111L28 105Z', 2);
        draw('M22 108L27 117L23 132H12Q13 117 22 108Z M47 110L41 115L38 132H48Z', 2);
      } else {
        draw('M64-4H30L29 8Q14 26 17 47Q14 69 22 95L20 111Q15 121 16 133H49L48 110L53 98Q60 80 64 54Z', 0);
        draw('M30-3L64-4V21Q44 4 29 10Z', 2);
        draw('M29 7Q17 20 17 36L34 15L50 13Q39 8 29 7Z', 1, 'glutes');
        draw('M18 46Q12 76 24 99L26 71L35 55Z', 1);
        draw('M46 53L61 41Q66 71 53 92Z', 1);
        draw('M26 48Q22 66 24 100Q37 87 39 67L45 47Z', 2, 'hamstrings');
        draw('M41 48Q35 68 36 80Q36 94 45 106L45 80L53 52Z', 2, 'hamstrings');
        draw('M52 53Q59 54 57 74L47 103Q41 80 52 53Z', 1, 'hamstrings');
        sheen('M28 57Q25 74 28 84L34 58Z M43 58L41 78L48 57Z', 'hamstrings');
        draw('M17 43Q17 20 37 13Q50 12 62 24Q66 32 62 47Q57 55 41 54Q25 51 17 43Z', 2, 'glutes');
        sheen('M22 37Q27 18 47 17Q34 15 25 26Z','glutes');
        draw('M22 103L35 87L42 106L30 116Z', 1);
        draw('M23 104L31 115L28 131H15Q15 118 23 104Z M47 103L35 117L34 131H52Q50 112 47 103Z', 2);
      }
    } else {
      // Proximal forearm and arm silhouettes shared by both torso views.
      draw('M64-2H53L51 10L39 17Q14 17 13 44Q8 53 8 75Q1 85-2 107V126L9 131L21 107Q28 98 27 85L34 67L35 58L40 76L39 100L35 116L34 132H64Z', 0);
      draw('M9 71Q0 85-2 108L-2 125Q3 111 11 98L18 83Z', 2);
      draw('M20 81L14 98L4 131H9Q16 113 23 103Q28 92 26 80Z', 1);
      if (!rear) {
        draw('M53-4L52 9L62 25L64 25V-4Z M50 11L35 18L59 26Z', 1);
        draw('M13 43Q4 61 10 74L19 57L29 41Z', 0);
        draw('M28 44Q17 49 14 65Q13 73 20 82Q31 78 33 63L33 44Z', 2, 'biceps');
        sheen('M27 48Q13 61 19 73Q19 61 27 48Z','biceps');
        draw('M33 53Q29 70 26 79L31 74L35 61Z', 1, 'biceps');
        draw('M35 46L41 79L52 76L52 53Z', 0);
        draw('M36 54L49 61L42 67Z M39 65L50 71L43 77Z M42 76L52 79L44 84Z', 2, undefined, 1.5);
        draw('M42 81L50 87L54 123L37 111L40 96Z', 1);
        draw('M38 116L56 129H33Z', 1);
        draw('M48 63Q55 59 64 61V74H49Z M49 77L64 76V90L51 89Z M51 92L64 92V106L52 104Z M52 107L64 108V132L58 130Z', 2, 'abs');
        draw('M36 25Q49 24 61 29Q64 34 64 54Q62 59 54 58L41 56Q35 55 28 43Z', 2, 'chest');
        sheen('M34 40Q40 25 58 31Q42 30 34 40Z','chest');
        draw('M11 48Q11 17 40 18Q32 27 31 40L15 49Z', 2, 'side delts');
        draw('M31 41L33 29L41 21L31 22Q30 34 23 44Z', 1, undefined, 1.4);
        sheen('M15 40Q15 25 28 23Q20 28 15 40Z','side delts');
      } else {
        draw('M14 38Q5 61 11 75Q12 60 24 59L29 44Z', 2, 'triceps');
        draw('M29 40Q23 47 21 58L19 70Q19 78 26 80Q37 69 33 46Z', 2, 'triceps');
        sheen('M29 46L24 67Q32 61 29 46Z','triceps');
        draw('M13 65L20 60L16 80L10 76Z', 1);
        draw('M41 80Q41 101 36 118L58 109L56 81Z', 1);
        draw('M38 116L63 103L64 132H34Z', 1);
        draw('M64 51Q55 64 52 88L59 113L64 122Z', 1);
        draw('M32 46Q33 71 41 79L60 101L58 83Q57 68 63 55Z', 2, 'lats');
        sheen('M36 54L46 60L52 82Q40 69 36 54Z','lats');
        draw('M27 34Q42 26 58 48L56 60L34 51Z', 1, 'back');
        draw('M31 42L56 58L53 62Q32 54 31 42Z', 1, 'back');
        draw('M12 46Q12 18 33 18L43 22L40 34L29 42L18 49Z', 2, 'rear delts');
        draw('M12 46Q13 18 34 18Q25 23 22 36L16 48Z', 1, undefined, 1.5);
        draw('M53-3L52 8Q48 14 31 19L51 31Q52 52 64 70V-3Z', 2, 'back');
        draw('M53-3L55 8L62 19L64 18V-3Z', 1);
        sheen('M51 19L60 33L60 53L54 29L43 23Z','back');
      }
    }
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + view + '" aria-hidden="true" fill="none" stroke="' + edge + '" stroke-linejoin="round" stroke-linecap="round" overflow="hidden">' + paths + '<g transform="translate(128 0) scale(-1 1)">' + paths + '</g></svg>';
    cache.set(group, svg);
    return svg;
  };
})();
