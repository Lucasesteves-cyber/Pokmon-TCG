/* Telas antes da partida: menu, nome, escolha de time, montador e cara ou coroa. */
const app = $('#app');
const jogo = { modoSolo: true, nomes: [], comps: [], disponiveis: new Set(), ativo: false };

function telaMenu() {
  jogo.ativo = false;
  const exemplo = [['Blastoise','Água',120,70,'Wartortle',1,9],['Charizard','Fogo',130,90,'Charmeleon',1,6],['Venusaur','Planta',130,80,'Ivysaur',1,3]]
    .map(l => { const c = CartaPokemonFactory.criar(modeloDe(l)); c.limiteEnergias = 7; c.energiasAnexadas = [1, 2, 3]; return c; });
  exemplo[0].hpAtual = 60;
  const ranking = HistoricoPartidas.vitoriasPorJogador().slice(0, 5);
  const total = HistoricoPartidas.carregar().length;
  app.innerHTML = `<div class="tela menu">
    <div class="menu-esq">
      <h1>Pokémon TCG<span>edição web</span></h1>
      <p>Monte um time, tire cara ou coroa e derrube o Ativo do adversário. Quem pegar todos os prêmios primeiro leva.</p>
      <div class="menu-bts">
        <button class="btn" data-ir="solo">Jogar contra o Bot<small>sozinho</small></button>
        <button class="btn fraco" data-ir="pvp" style="color:#fff;box-shadow:inset 0 0 0 2px rgba(255,255,255,.6)">Dois jogadores<small>no mesmo aparelho</small></button>
        <button class="btn fraco" data-ir="online" style="color:#fff;box-shadow:inset 0 0 0 2px rgba(255,255,255,.6)">Jogar online<small>cada um no seu aparelho</small></button>
      </div>
      ${total ? `<div class="placar"><h3>Placar deste aparelho</h3><ol>${ranking.map(([n, v]) => `<li><span>${esc(n)}</span><b>${v} vitória${v > 1 ? 's' : ''}</b></li>`).join('')}</ol><small style="opacity:.75">${total} partida${total > 1 ? 's' : ''} salva${total > 1 ? 's' : ''}</small></div>` : ''}
      <details class="regras"><summary>Como jogar</summary><ul>
        <li>Todo turno você compra 1 carta (menos no primeiro). Baralho vazio na hora de comprar é derrota.</li>
        <li>Baixe Pokémon Básicos no Ativo ou no Banco (até 5) e evolua os que já estão em campo a partir do Turno 2.</li>
        <li>Anexe 1 Energia por turno. As bolinhas douradas embaixo da carta são o custo do ataque e enchem conforme você anexa energia. Quanto mais forte o golpe, mais energia ele pede. Atacar encerra o turno.</li>
        <li>As energias ficam no Pokémon quando ele evolui, então vale carregar o Básico antes de evoluir.</li>
        <li>Água vence Fogo, Fogo vence Planta, Planta vence Água, e cada tipo tem suas vantagens: dano dobrado.</li>
        <li>Recuar custa 1 energia (1 vez por turno). A carta Troca recua de graça.</li>
        <li>Cada nocaute dá uma carta de prêmio (que vai para a sua mão). Vence quem pegar os ${Regras.QUANTIDADE_PREMIOS} prêmios ou deixar o outro sem Pokémon em campo.</li>
      </ul></details>
    </div>
    <div class="menu-dir"><div class="leque">${exemplo.map(c => cartaHTML(c, { tam: 'm', attrs: 'tabindex="-1" aria-hidden="true"' })).join('')}</div></div>
  </div>`;
  app.querySelector('[data-ir=solo]').onclick = () => fluxoNovoJogo(true);
  app.querySelector('[data-ir=pvp]').onclick = () => fluxoNovoJogo(false);
  app.querySelector('[data-ir=online]').onclick = () => fluxoOnline();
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
