/* Telas antes da partida: menu, nome, escolha de time, montador e cara ou coroa. */
const app = $('#app');
const jogo = { modoSolo: true, nomes: [], comps: [], disponiveis: new Set(), ativo: false };

const ICONES_MENU = {
  solo: '<rect x="4" y="7" width="16" height="12" rx="3"/><path d="M12 3v4M9 16h6"/><circle cx="9" cy="12" r="1.2" fill="currentColor"/><circle cx="15" cy="12" r="1.2" fill="currentColor"/>',
  pvp: '<circle cx="8" cy="8" r="3"/><circle cx="16.5" cy="8" r="3"/><path d="M2.5 20c0-3.2 2.5-5.8 5.5-5.8s5.5 2.6 5.5 5.8M14.5 14.4c.6-.2 1.3-.3 2-.3 2.9 0 5 2.6 5 5.9"/>',
  online: '<path d="M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M8.8 16a4.8 4.8 0 0 1 6.4 0"/><circle cx="12" cy="19.3" r="1.3" fill="currentColor"/>'
};
const svgMenu = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

function telaMenu() {
  jogo.ativo = false;
  const exemplo = [['Blastoise','Água',120,70,'Wartortle',1,9],['Charizard','Fogo',130,90,'Charmeleon',1,6],['Venusaur','Planta',130,80,'Ivysaur',1,3]]
    .map(l => { const c = CartaPokemonFactory.criar(modeloDe(l)); c.limiteEnergias = 7; c.energiasAnexadas = [1, 2]; return c; });
  exemplo[0].hpAtual = 60;
  const total = HistoricoPartidas.carregar().length;
  const modos = [
    ['solo', 'Jogar contra o Bot', 'Sozinho, contra o computador'],
    ['pvp', 'Dois jogadores', 'Revezando no mesmo aparelho'],
    ['online', 'Jogar online', 'Cada um no seu aparelho, com código de sala']
  ];
  const refletor = `<svg viewBox="0 0 120 80" aria-hidden="true"><rect x="2" y="2" width="116" height="58" rx="6" fill="#1a2740" stroke="#4a5d7e" stroke-width="3"/>
    ${Array.from({ length: 12 }, (_, k) => `<circle cx="${17 + (k % 6) * 17.2}" cy="${18 + Math.floor(k / 6) * 24}" r="7.5" fill="#fffdf2"/>`).join('')}
    <path d="M60 60v18" stroke="#4a5d7e" stroke-width="5"/></svg>`;
  const brilho = (x, y, r) => `<path class="brilho" d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="#fff6c8"/>`;
  app.innerHTML = `<div class="tela capa">
    <div class="estadio" aria-hidden="true">
      <div class="facho e"></div><div class="facho d"></div>
      <div class="torcida"></div><div class="placas"></div><div class="campo"></div>
      <div class="refletor e">${refletor}</div><div class="refletor d">${refletor}</div>
    </div>
    <header class="capa-titulo">
      <h1>Pokémon TCG</h1>
      <div class="faixa"><span>Trading Card Game</span></div>
      <p class="retro">Retro Battle</p>
    </header>
    <div class="capa-corpo">
      <div class="capa-menu">
        <nav class="modos" aria-label="Modos de jogo">${modos.map(([id, t, d], i) => `<button class="modo${i ? '' : ' pri'}" data-ir="${id}">
          ${svgMenu(ICONES_MENU[id])}<span><b>${t}</b><small>${d}</small></span>${svgMenu('<path d="M9 6l6 6-6 6"/>')}</button>`).join('')}</nav>
        <div class="menu-pe"><button data-ir="regras">Como jogar</button>${total ? `<button data-ir="placar">Placar (${total} partida${total > 1 ? 's' : ''})</button>` : ''}</div>
      </div>
      <div class="capa-cartas">
        <svg class="elementos" viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="g-fogo" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#ff3d00" stop-opacity="0"/><stop offset=".4" stop-color="#ff6a00"/><stop offset="1" stop-color="#ffd23f"/></linearGradient>
            <linearGradient id="g-agua" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1e88ff" stop-opacity="0"/><stop offset=".5" stop-color="#3fa9ff"/><stop offset="1" stop-color="#bfe6ff"/></linearGradient>
            <linearGradient id="g-folha" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9be15d"/><stop offset="1" stop-color="#2e9e47" stop-opacity="0"/></linearGradient>
            <filter id="g-luz" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
          </defs>
          <g filter="url(#g-luz)" fill="none" stroke-linecap="round">
            <path d="M40 250C10 170 40 60 150 30" stroke="url(#g-fogo)" stroke-width="9"/>
            <path d="M58 262C30 190 58 90 160 52" stroke="url(#g-fogo)" stroke-width="4" opacity=".8"/>
            <path d="M30 270C120 300 250 300 330 262" stroke="url(#g-agua)" stroke-width="8"/>
            <path d="M60 282C150 302 240 296 300 276" stroke="url(#g-agua)" stroke-width="3.5" opacity=".8"/>
            <path d="M300 20C380 60 400 160 360 250" stroke="url(#g-folha)" stroke-width="7"/>
          </g>
          <g fill="#7fd35a">
            <path d="M372 70q16-6 20 8q-14 8-20-8z"/><path d="M386 140q14 4 10 18q-14-2-10-18z"/><path d="M356 34q12-10 22 0q-12 10-22 0z"/>
          </g>
          ${brilho(60, 40, 9)}${brilho(352, 18, 7)}${brilho(20, 150, 6)}${brilho(390, 210, 8)}${brilho(200, 8, 6)}${brilho(250, 292, 7)}
        </svg>
        <div class="leque">${exemplo.map(c => cartaHTML(c, { tam: 'm', attrs: 'tabindex="-1" aria-hidden="true"' })).join('')}</div>
      </div>
    </div>
  </div>`;
  app.querySelector('[data-ir=solo]').onclick = () => fluxoNovoJogo(true);
  app.querySelector('[data-ir=pvp]').onclick = () => fluxoNovoJogo(false);
  app.querySelector('[data-ir=online]').onclick = () => fluxoOnline();
  app.querySelector('[data-ir=regras]').onclick = () => mostrar('Como jogar', `<ul class="regras">
    <li>Todo turno você compra 1 carta (menos no primeiro). Baralho vazio na hora de comprar é derrota.</li>
    <li>Baixe Pokémon Básicos no Ativo ou no Banco (até ${Regras.LIMITE_BANCO}) e evolua os que já estão em campo a partir do Turno ${Regras.TURNO_MINIMO}.</li>
    <li>Anexe 1 Energia por turno. As bolinhas douradas embaixo da carta são o custo do ataque e enchem conforme você anexa energia. Atacar encerra o turno.</li>
    <li>As energias ficam no Pokémon quando ele evolui, então vale carregar o Básico antes de evoluir.</li>
    <li>Água vence Fogo, Fogo vence Planta, Planta vence Água, e cada tipo tem suas vantagens: dano dobrado.</li>
    <li>Recuar custa ${Regras.CUSTO_RECUO} energia (1 vez por turno). A carta Troca recua de graça.</li>
    <li>Cada nocaute dá uma carta de prêmio, que vai para a sua mão (são ${Regras.QUANTIDADE_PREMIOS}). ${Regras.VENCE_COM_PREMIOS ? `Vence quem pegar os ${Regras.QUANTIDADE_PREMIOS} prêmios ou deixar o outro sem Pokémon em campo.` : 'Acabar os prêmios não encerra a partida: vence quem deixar o outro sem Pokémon em campo, ou quando o adversário não tiver mais cartas para comprar.'}</li></ul>`);
  const bPlacar = app.querySelector('[data-ir=placar]');
  if (bPlacar) bPlacar.onclick = () => mostrar('Placar deste aparelho', `<ol class="ranking">${HistoricoPartidas.vitoriasPorJogador().slice(0, 10)
    .map(([n, v]) => `<li><span>${esc(n)}</span><b>${v} vitória${v > 1 ? 's' : ''}</b></li>`).join('')}</ol>`);
}

function telaNome(titulo, padrao, proibido) {
  return new Promise(res => {
    app.innerHTML = `<div class="tela passo"><h2>${esc(titulo)}</h2>
      <form class="campo-nome"><input id="nome" maxlength="18" autocomplete="off" value="${esc(padrao)}" aria-label="Nome do treinador"><button class="btn">Continuar</button></form>
      <p class="erro-txt" id="err"></p><button class="btn fraco" id="voltar">Voltar ao menu</button></div>`;
    const inp = $('#nome'); inp.focus(); inp.select();
    $('#voltar').onclick = telaMenu;
    app.querySelector('form').onsubmit = e => {
      e.preventDefault();
      const n = inp.value.replace(/[;\n]/g, '').trim();
      if (!n) { $('#err').textContent = 'O nome não pode ficar vazio.'; return; }
      if (proibido && n.toLowerCase() === proibido.toLowerCase()) { $('#err').textContent = 'Esse nome já está em uso nesta partida.'; return; }
      res(n);
    };
  });
}

async function telaEscolhaTime(nome) {
  const online = await PokeApiCliente.disponivel();
  while (true) {
    const escolha = await new Promise(res => {
      const finais = k => TIMES[k].linhas.filter(l => !POOL.some(m => m.evoluiDe === l[0])).map(l => l[6]);
      app.innerHTML = `<div class="tela passo"><h2>${esc(nome)}, escolha seu time</h2><p class="dica">Times prontos têm ${LIMITE_BARALHO} Pokémon + ${Regras.CARTAS_TREINADOR.reduce((s, c) => s + c[1], 0)} cartas de Treinador.</p>
        <div class="times">${Object.entries(TIMES).map(([k, t]) => `<button class="time" data-t="${k}" style="--tc:${t.cor}" ${jogo.disponiveis.has(k) ? '' : 'disabled'}>
          <h3>Time ${t.nome}</h3><p>${jogo.disponiveis.has(k) ? esc(t.desc) : 'Já escolhido pelo outro treinador.'}</p>
          <div class="sprites">${finais(k).map(d => `<img src="${spriteDe(d)}" alt="" onerror="this.remove()">`).join('')}</div></button>`).join('')}
          <button class="time custom" data-t="custom"><h3>Montar o meu</h3>
          <p>${online ? 'Qualquer Pokémon da 1ª à 6ª geração, buscado na PokeAPI. Escolha um e a linha evolutiva vem junto.' : 'Sem acesso à PokeAPI aqui: monte misturando as linhas dos três times prontos.'}</p></button>
        </div><button class="btn fraco" id="voltar">Voltar ao menu</button></div>`;
      app.querySelectorAll('[data-t]').forEach(b => b.onclick = () => res(b.dataset.t));
      $('#voltar').onclick = () => res('menu');
    });
    if (escolha === 'menu') { telaMenu(); return null; }
    if (escolha === 'custom') { const c = await telaConstrutor(nome, online); if (c) return c; continue; }
    jogo.disponiveis.delete(escolha);
    return composicaoDoTime(escolha);
  }
}

function telaConstrutor(nome, online) {
  return new Promise(res => {
    const comp = [];
    const GERACOES = [[0,151],[151,251],[251,386],[386,493],[493,649],[649,721]];
    let ger = 0, lista = [], filtro = '', ocupado = false;
    app.innerHTML = `<div class="tela mont">
      <div class="mont-topo"><h2>Time de ${esc(nome)}</h2><span class="cont" id="cont">0 / ${LIMITE_BARALHO}</span>
        <button class="btn fraco" id="voltar">Voltar</button><button class="btn" id="ok" disabled>Concluir time</button></div>
      <div class="mont-corpo">
        <div class="mont-lista">
          ${online ? `<div class="abas" role="group" aria-label="Geração">${GERACOES.map((_, i) => `<button data-g="${i}" aria-pressed="${i === 0}">${i + 1}ª geração</button>`).join('')}</div>`
                   : `<p class="aviso">A PokeAPI não está acessível daqui, então a lista mostra os Pokémon dos times prontos. Hospedado no GitHub Pages, aparecem os 721.</p>`}
          <input class="busca" id="busca" placeholder="Buscar pelo nome" aria-label="Buscar Pokémon pelo nome">
          <p class="status" id="status">Escolha um Pokémon: a linha evolutiva inteira entra junto (Básico ${Regras.COPIAS_BASICO} cópias, evolução ${Regras.COPIAS_EVOLUCAO}).</p>
          <div class="grade" id="grade"></div>
        </div>
        <aside class="mont-lado"><h3>No time</h3><ul class="escolhidos" id="esc"></ul><p class="status" id="vazio">Nenhum Pokémon ainda.</p></aside>
      </div></div>`;
    const status = t => $('#status').textContent = t;
    const desenharGrade = () => {
      const f = filtro.toLowerCase();
      $('#grade').innerHTML = lista.filter(p => p.nome.toLowerCase().includes(f)).map(p => `<button class="poke" data-dex="${p.dex}" data-nome="${esc(p.nome)}">
        <img src="${spriteDe(p.dex)}" alt="" loading="lazy" onerror="this.outerHTML='<span class=sem>#${p.dex}</span>'"><span>${esc(p.nome)}</span><small>#${p.dex}</small></button>`).join('') || '<p class="status">Nada encontrado.</p>';
    };
    const desenharEscolhidos = () => {
      const total = comp.reduce((s, m) => s + m.copias, 0);
      $('#cont').textContent = `${total} / ${LIMITE_BARALHO}`;
      $('#vazio').hidden = comp.length > 0;
      $('#esc').innerHTML = comp.map((m, i) => `<li><img src="${spriteDe(m.dex)}" alt="" onerror="this.style.visibility='hidden'"><b>${m.copias}x</b><span>${esc(m.nome)}<br><small style="color:var(--suave)">${esc(m.tipo)} · HP ${m.hp} · ${m.dano} dano</small></span><button data-rm="${i}" aria-label="Tirar ${esc(m.nome)}">✕</button></li>`).join('');
      $('#ok').disabled = !comp.some(m => !m.evoluiDe);
      $('#ok').title = $('#ok').disabled ? 'Coloque pelo menos um Pokémon Básico' : '';
    };
    const carregarGeracao = async g => {
      ger = g; app.querySelectorAll('[data-g]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.g === g));
      if (!online) { lista = POOL.map(m => ({ dex: m.dex, nome: m.nome })).filter((p, i, a) => a.findIndex(x => x.nome === p.nome) === i); desenharGrade(); return; }
      $('#grade').innerHTML = '<p class="status">Carregando a lista da PokeAPI…</p>';
      try { const [a, b] = GERACOES[g]; lista = await PokeApiCliente.buscarNomes(a, b - a); if (ger === g) desenharGrade(); }
      catch (e) { $('#grade').innerHTML = `<p class="aviso">${esc(e.message)}</p>`; }
    };
    app.querySelectorAll('[data-g]').forEach(b => b.onclick = () => carregarGeracao(+b.dataset.g));
    $('#busca').oninput = e => { filtro = e.target.value; desenharGrade(); };
    $('#voltar').onclick = () => res(null);
    $('#ok').onclick = () => res(comp);
    $('#esc').onclick = e => { const b = e.target.closest('[data-rm]'); if (b) { comp.splice(+b.dataset.rm, 1); desenharEscolhidos(); } };
    $('#grade').onclick = async e => {
      const b = e.target.closest('.poke'); if (!b || ocupado) return;
      if (comp.reduce((s, m) => s + m.copias, 0) >= LIMITE_BARALHO) { status(`O time já está no limite de ${LIMITE_BARALHO} cartas.`); return; }
      ocupado = true; status(`Buscando a linha evolutiva de ${b.dataset.nome}…`);
      try {
        const linha = online ? await PokeApiCliente.buscarLinhaEvolutiva(+b.dataset.dex) : linhaOffline(b.dataset.nome);
        const add = adicionarLinha(comp, linha);
        status(add.length ? 'Entrou no time: ' + add.join(', ') + '.' : 'Essa linha já está no time (ou não cabe mais).');
        desenharEscolhidos();
      } catch (err) { status(err.message); }
      ocupado = false;
    };
    carregarGeracao(0); desenharEscolhidos();
  });
}

async function montarTimeBot() {
  app.innerHTML = `<div class="tela passo" style="place-content:center"><h2>O Bot está montando o time</h2><p class="dica" id="prog">Sorteando Pokémon…</p></div>`;
  const comp = [];
  if (await PokeApiCliente.disponivel()) {
    const sorteados = Array.from({ length: 14 }, () => 1 + Math.floor(Math.random() * PokeApiCliente.ULTIMO_NUMERO_DEX));
    let feitos = 0;
    const trabalhador = async () => {
      while (sorteados.length && comp.reduce((s, m) => s + m.copias, 0) < LIMITE_BARALHO) {
        const dex = sorteados.pop();
        try { adicionarLinha(comp, await PokeApiCliente.buscarLinhaEvolutiva(dex)); } catch { /* um Pokémon que falhou não impede o sorteio */ }
        feitos++; const p = $('#prog'); if (p) p.textContent = `${comp.reduce((s, m) => s + m.copias, 0)} de ${LIMITE_BARALHO} cartas · ${feitos} sorteios`;
      }
    };
    await Promise.all(Array.from({ length: 4 }, trabalhador));
  }
  if (comp.reduce((s, m) => s + m.copias, 0) < 20 || !comp.some(m => !m.evoluiDe)) {
    comp.length = 0;  // sem PokeAPI: o Bot sorteia linhas dos times prontos
    embaralhar(POOL.filter(m => !m.evoluiDe)).forEach(b => {
      if (comp.reduce((s, m) => s + m.copias, 0) < LIMITE_BARALHO) adicionarLinha(comp, [b, ...POOL.filter(m => m.evoluiDe === b.nome).flatMap(e => [e, ...POOL.filter(x => x.evoluiDe === e.nome)])]);
    });
    await sleep(500);
  }
  return comp;
}

async function fluxoNovoJogo(solo) {
  jogo.modoSolo = solo; jogo.disponiveis = new Set(Object.keys(TIMES));
  jogo.nomes[0] = await telaNome(solo ? 'Qual é o seu nome de treinador?' : 'Treinador 1, qual é o seu nome?', 'Treinador 1');
  if (!(jogo.comps[0] = await telaEscolhaTime(jogo.nomes[0]))) return;
  if (solo) { jogo.nomes[1] = 'Bot'; jogo.comps[1] = await montarTimeBot(); }
  else {
    jogo.nomes[1] = await telaNome('Treinador 2, qual é o seu nome?', 'Treinador 2', jogo.nomes[0]);
    if (!(jogo.comps[1] = await telaEscolhaTime(jogo.nomes[1]))) return;
  }
  iniciarPartida();
}
async function trocarTimes() {
  jogo.disponiveis = new Set(Object.keys(TIMES));
  if (!(jogo.comps[0] = await telaEscolhaTime(jogo.nomes[0]))) return;
  if (jogo.modoSolo) jogo.comps[1] = await montarTimeBot();
  else if (!(jogo.comps[1] = await telaEscolhaTime(jogo.nomes[1]))) return;
  iniciarPartida();
}

/* ---------- cara ou coroa ---------- */
const moedaHTML = () => `<div class="palco"><div class="pula" id="pula"><div class="moeda" id="moeda">
  <div class="face cara">${icone('Fogo', '#8a5a00')}</div><div class="face coroa">${icone('estrela', '#fff')}</div></div></div></div>`;
function girarMoeda(lado) {
  $('#pula').classList.add('vai');
  $('#moeda').style.transform = `rotateY(${360 * 6 + (lado === 'coroa' ? 180 : 0)}deg)`;
}
function telaMoeda(n1, n2) {
  return new Promise(res => {
    app.innerHTML = `<div class="tela passo" style="align-content:center"><h2>Cara ou coroa</h2>
      <p class="dica">${esc(n1)}, escolha um lado. Acertou, você começa.</p>
      ${moedaHTML()}
      <div class="faces-esc" id="lados"><button class="btn" data-l="cara">Cara (chama)</button><button class="btn" data-l="coroa" style="background:#6aa5e6;box-shadow:0 3px 0 #2f5fa8">Coroa (estrela)</button></div>
      <p id="res" class="dica" style="min-height:3em;font-size:20px;color:var(--ink)"></p></div>`;
    app.querySelectorAll('[data-l]').forEach(b => b.onclick = async () => {
      $('#lados').hidden = true;
      const saiu = Math.random() < .5 ? 'cara' : 'coroa';
      const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;
      girarMoeda(saiu);
      await sleep(reduzido ? 200 : 1900);
      const j1 = saiu === b.dataset.l;
      $('#res').innerHTML = `Deu <b>${saiu}</b>. ${esc(j1 ? n1 : n2)} começa!<br><button class="btn" id="vai" style="margin-top:14px">Começar a partida</button>`;
      $('#vai').focus(); $('#vai').onclick = () => res(j1);
    });
  });
}
