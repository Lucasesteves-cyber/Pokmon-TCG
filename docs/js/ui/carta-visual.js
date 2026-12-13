/* Desenho de uma carta (o antigo CartaVisual.java). */
const CORES = { 'Água':'#4d9be0','Fogo':'#f07b3c','Planta':'#5fb655','Elétrico':'#f3cd3a','Psíquico':'#e07aac','Gelo':'#7fd0dd','Dragão':'#7a6ad8',
  'Sombrio':'#6f625a','Fada':'#f0a3cc','Lutador':'#c8653d','Voador':'#9fb5ec','Veneno':'#a56cc0','Terra':'#d6b465','Pedra':'#b9a26f',
  'Inseto':'#a8c03a','Fantasma':'#8574b8','Aço':'#a9b4c0','Normal':'#c2bd9f' };
const corTipo = t => CORES[t] || CORES.Normal;
const ICONES = {
  'Água':   '<path d="M12 2C8 8 5 11.5 5 15a7 7 0 0 0 14 0c0-3.5-3-7-7-13z"/>',
  'Fogo':   '<path d="M12 2c1 4 6 6.5 6 12a6 6 0 0 1-12 0c0-2.4 1.2-4.2 2.4-5.3 0 2.3 1.1 3.5 2.3 3.6C9.8 8 11.6 4.8 12 2z"/>',
  'Planta': '<path d="M20 3C9 3 4 8.5 4 15.5c0 2 .6 3.8 1.2 5C6 15 9.5 11.6 14 10c-4.2 2.6-6.7 6-7.2 10.5C15 20.5 20 15 20 3z"/>',
  'Elétrico':'<path d="M13.5 2 4 14h7l-1.5 8L19 10h-7z"/>',
  'Poção':  '<path d="M9 2h6v2h-1v4.4l5.4 9A3 3 0 0 1 16.8 22H7.2a3 3 0 0 1-2.6-4.6l5.4-9V4H9z" fill="#5fb6e0"/><path d="M7 15h10" stroke="#fff" stroke-width="1.5"/>',
  'Cura Total':'<path d="M12 21s-8.5-5.2-8.5-11.2A4.7 4.7 0 0 1 12 7a4.7 4.7 0 0 1 8.5 2.8C20.5 15.8 12 21 12 21z" fill="#e0587a"/><path d="M12 10v6M9 13h6" stroke="#fff" stroke-width="2"/>',
  'Troca':  '<path d="M5 8h13l-4-4M19 16H6l4 4" fill="none" stroke="#3b6fd0" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  'Evolução Rápida':'<path d="M5 13l7-7 7 7M5 20l7-7 7 7" fill="none" stroke="#e0a312" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
  'Troféu': '<path d="M7 3h10v5a5 5 0 0 1-10 0z" fill="#f5c518"/><path d="M7 5H4v1.5A3.5 3.5 0 0 0 7.5 10M17 5h3v1.5A3.5 3.5 0 0 1 16.5 10M12 13v4M8 21h8l-1-4H9z" fill="none" stroke="#c89a05" stroke-width="1.8" stroke-linejoin="round"/>',
  estrela:  '<path d="M12 2.8l2.7 5.6 6.1.8-4.5 4.2 1.2 6.1L12 16.6l-5.5 2.9 1.2-6.1-4.5-4.2 6.1-.8z"/>'
};
const icone = (k, cor) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="${cor || 'currentColor'}">${ICONES[k] || ICONES.estrela}</svg>`;
const escurecer = c => `color-mix(in srgb, ${c} 60%, #000)`;

function cartaHTML(c, o = {}) {
  const tam = o.tam || 'h', attrs = o.attrs || '';
  const cls = `carta t-${tam}${o.off ? ' off' : ''}${o.sel ? ' sel' : ''}${o.extra ? ' ' + o.extra : ''}`;
  if (o.verso) return `<div class="${cls} verso" aria-label="Carta virada"><div class="c-in"><b>TCG</b></div></div>`;
  if (c instanceof CartaTreinador) {
    const e = c.estrategia;
    return `<button class="${cls} trein" ${attrs} aria-label="${esc(c.nome)}: ${esc(e.descricao)}"><div class="c-in">
      <span class="c-rot">${c.nome === 'Troféu' ? 'Prêmio' : 'Treinador'}</span>
      <div class="c-topo"><span class="c-nome">${esc(c.nome)}</span></div>
      <div class="c-arte">${icone(c.nome)}</div>
      <p class="c-desc" style="margin:0">${esc(e.descricao)}</p></div></button>`;
  }
  const t = c.tipoElemento, cor = corTipo(t), pct = Math.round(c.hpAtual / c.hpMaximo * 100);
  const vc = pct > 60 ? '#3cb043' : pct > 30 ? '#f0b51d' : '#e0321f';
  // Linha do ataque: bolinhas = custo do ataque (cheias quando já pagas), depois energias/limite e o dano.
  const n = c.energiasAnexadas.length;
  const bolas = Array.from({ length: c.custoAtaque }, (_, k) => `<b class="${k < n ? 'on' : ''}"></b>`).join('');
  const sprite = spriteDe(c.numeroDex);
  return `<button class="${cls}" ${attrs} style="--tc:${cor};--td:${escurecer(cor)};--vc:${vc}"
    aria-label="${esc(c.nome)}, ${esc(t)}, HP ${c.hpAtual} de ${c.hpMaximo}, ataque ${c.danoAtaque} custando ${c.custoAtaque} energias, energias ${c.energiasAnexadas.length} de ${c.limiteEnergias}"><div class="c-in">
    <div class="c-topo"><span class="c-nome">${esc(c.nome)}</span><span class="c-hp"><small>HP</small>${c.hpAtual}</span></div>
    <div class="c-arte">${icone(t, escurecer(cor))}${sprite ? `<img src="${sprite}" alt="" loading="lazy" onerror="this.remove()">` : ''}${c.basico ? '' : '<span class="selo-evo">Evolução</span>'}</div>
    <div class="c-sub"><span>${c.basico ? 'Básico' : 'De ' + esc(c.evoluiDe)}</span><span>${esc(t)}</span></div>
    <div class="c-vida"><i style="width:${pct}%"></i></div>
    <div class="c-atq"><span class="c-en" title="Custo do ataque">${bolas}</span><span class="c-qtd" title="Energias anexadas / limite">${n}/${c.limiteEnergias}</span><span class="c-dano">${c.danoAtaque}</span></div></div></button>`;
}
