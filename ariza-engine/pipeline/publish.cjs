// Generador de títulos, descripciones y hashtags por plataforma.
const fs = require('fs');
const path = require('path');

const SERIES = {
  A: { name: 'El cuñado lo arregla', tags: ['#cuñado', '#bricolaje', '#humor'] },
  B: { name: 'España vs. el mundo', tags: ['#españa', '#curiosidades', '#arquitectura'] },
  C: { name: 'Cosas que solo pasan en España', tags: ['#españa', '#humorespañol', '#vecinos'] },
  D: { name: '¿Cuánto cuesta realmente?', tags: ['#reformas', '#precios', '#hogar'] },
  E: { name: 'El padre vs. el hijo', tags: ['#padreehijo', '#empresafamiliar', '#humor'] },
  F: { name: 'Experimentos absurdos', tags: ['#experimento', '#curiosidades'] },
  G: { name: 'Tú decides qué pasa', tags: ['#tudecides', '#historia'] },
  H: { name: 'Problemas del primer mundo', tags: ['#problemasdelprimermundo', '#humor', '#padres'] },
};
const BRAND_TAGS = ['#ariza', '#tarragona'];

function publishPack(ep, tl, outDir) {
  const p = ep.publish || {};
  const s = SERIES[ep.series] || { name: '', tags: [] };
  const tags = [...new Set([...(p.hashtags || []), ...s.tags, ...BRAND_TAGS])];
  const who = new Set(tl.lines.map((l) => l.who.split('#')[0]));
  const piper = process.env.ARIZA_VOICES === 'piper';
  // v2 (Chatterbox): Ramón y Begoña parten de la voz "sharvard" (CC BY 3.0) → atribución obligatoria
  const usesCCBY = piper ? ['begona', 'asistente'].some((w) => who.has(w)) : ['ramon', 'begona'].some((w) => who.has(w));
  const credits = [
    'Animación, música y efectos: originales de Grupo J. Ariza (generados por el motor propio).',
    piper
      ? 'Voces sintéticas: Piper TTS' + (usesCCBY ? ' · voz "sharvard" CC BY 3.0 (Sharvard Corpus)' : '') + ' · voces "davefx" (CC0) y "carlfm" (dominio público).'
      : 'Voces sintéticas: Chatterbox Multilingual (Resemble AI, MIT) a partir de voces libres Kokoro (Apache 2.0) y Piper' +
        (usesCCBY ? ' · voz "sharvard" CC BY 3.0 (Sharvard Corpus)' : '') + '.',
  ].join('\n');
  const pack = {
    id: ep.id,
    serie: s.name,
    duracion_s: Number(tl.duration.toFixed(2)),
    tiktok: { caption: `${p.hook || p.title} ${tags.slice(0, 5).join(' ')}`.slice(0, 2200) },
    instagram: { caption: `${p.hook || p.title}\n\n${p.description || ''}\n\n${p.cta || ''}\n.\n${tags.join(' ')}`.trim() },
    youtube_shorts: { title: `${p.title} #shorts`.slice(0, 100), description: `${p.description || ''}\n\n${p.cta || ''}\n\n${tags.join(' ')}\n\n${credits}` },
    facebook: { caption: `${p.hook || p.title}\n\n${p.cta || ''}` },
    pregunta_comentarios: p.cta,
    creditos: credits,
    score: ep.score,
  };
  fs.writeFileSync(path.join(outDir, 'publicacion.json'), JSON.stringify(pack, null, 2));
  const md = [
    `# ${p.title}`,
    `Serie: **${s.name}** · Duración: ${pack.duracion_s} s`,
    '',
    '## TikTok', pack.tiktok.caption, '',
    '## Instagram Reels', pack.instagram.caption, '',
    '## YouTube Shorts', `**Título:** ${pack.youtube_shorts.title}`, '', pack.youtube_shorts.description, '',
    '## Facebook', pack.facebook.caption, '',
    '## Créditos y licencias', credits, '',
  ].join('\n');
  fs.writeFileSync(path.join(outDir, 'publicacion.md'), md);
  return pack;
}

module.exports = { publishPack, SERIES };
