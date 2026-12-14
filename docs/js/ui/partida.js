/* Partida: turnos, tabuleiro e ações do jogador (o antigo AppGUI.java). */
function aoEvento(ev, origem) {
  if (ev.tipo === TipoEvento.COMPRA && origem === jogo.bot) { registrar(`${origem.nome} comprou uma carta.`); return; }
  registrar(ev.mensagem);
}
function registrar(msg) { jogo.log.push(msg); const f = $('#feed'); if (f) f.innerHTML = feedHTML(); }
const feedHTML = () => jogo.log.filter(m => !/^(Bot \(jogada ignorada\)|Jogada recusada)/.test(m)).slice(-3).map(m => `<li>${esc(m)}</li>`).join('');

async function iniciarPartida() {
  Carta.seq = 0;
  const [j1, j2] = [0, 1].map(i => {
    const j = new Jogador(jogo.nomes[i]);
    BaralhosPadrao.adicionarComposicao(j, jogo.comps[i]);
    BaralhosPadrao.adicionarCartasTreinador(j);
    j.embaralhar();
    BaralhosPadrao.separarPremios(j);
    for (let k = 0; k < TAMANHO_MAO_INICIAL; k++) j.comprarCarta();
    j.adicionarOuvinte(aoEvento);
    return j;
  });
  Object.assign(jogo, { j1, j2, bot: jogo.modoSolo ? j2 : null, log: [], turno: 1, ocupado: false });
  const j1Comeca = await telaMoeda(j1.nome, j2.nome);
  jogo.atual = j1Comeca ? j1 : j2; jogo.adv = j1Comeca ? j2 : j1;
  jogo.primeiro = new Set([j1, j2]);
  jogo.ativo = true;
  registrar(`Cara ou coroa: ${jogo.atual.nome} começa a partida.`);
  if (!jogo.modoSolo) { render(); await capa({ titulo: `Vez de ${jogo.atual.nome}`, texto: 'Passe o aparelho. O outro treinador não deve ver a sua mão.', botao: 'Estou pronto' }); }
  iniciarTurno();
}

const eu = () => (jogo.modoSolo || jogo.online) ? jogo.j1 : jogo.atual;
const outro = j => j === jogo.j1 ? jogo.j2 : jogo.j1;
const vezBot = () => jogo.bot && jogo.atual === jogo.bot;
const minhaVez = () => jogo.ativo && !jogo.ocupado && !vezBot() && eu() === jogo.atual;

function iniciarTurno() {
  if (!jogo.ativo) return;
  const j = jogo.atual;
  if (jogo.primeiro.has(j)) jogo.primeiro.delete(j);
  else {
    try { j.comprarCarta(); }
    catch (e) { if (e instanceof BaralhoVazioException) { fimDeJogo(jogo.adv, j, `${j.nome} não tinha mais cartas para comprar.`); return; } throw e; }
  }
  j.resetarEvolucoesDoTurno();
  render();
  if (vezBot()) setTimeout(turnoBot, 900);
}
async function trocarTurno() {
  [jogo.atual, jogo.adv] = [jogo.adv, jogo.atual];
  jogo.turno++;
  if (!jogo.modoSolo) { render(); await capa({ titulo: `Vez de ${jogo.atual.nome}`, texto: 'Passe o aparelho. O outro treinador não deve ver a sua mão.', botao: 'Estou pronto' }); }
  iniciarTurno();
}
/** Faz uma jogada do humano: no modo online manda para o servidor, no offline aplica aqui mesmo. */
function fazer(acao, dados) {
  if (jogo.online) { Online.enviar({ tipo: 'acao', acao, dados }); return true; }
  return executar(() => aplicarAcao(jogo.atual, jogo.adv, jogo.turno, acao, dados));
}
function executar(fn) {
  try { fn(); return true; }
  catch (e) { if (e instanceof JogadaInvalidaException) { toast(e.message, 'erro'); jogo.log.push('Jogada recusada: ' + e.message); return false; } throw e; }
}
function tentarBot(fn) {
  try { fn(); return true; }
  catch (e) { if (e instanceof JogadaInvalidaException) { jogo.log.push('Bot (jogada ignorada): ' + e.message); return false; } throw e; }
}
function verificarVitoria(atk, def) {
  const motivo = Regras.VENCE_COM_PREMIOS && !atk.premios.length ? `Conquistou os ${QUANTIDADE_PREMIOS} prêmios!` : def.semPokemonEmCampo() ? 'Não sobrou nenhum Pokémon em campo do adversário.' : null;
  if (!motivo) return false;
  fimDeJogo(atk, def, motivo); return true;
}

async function animarAtaque(atacante, alvo, hpAntes) {
  const superEf = TabelaDeTipos.eSuperEfetivo(atacante.pokemonAtivo?.tipoElemento ?? '', alvo.tipoElemento);
  return animarGolpe(atacante === eu(), hpAntes - alvo.hpAtual, superEf, alvo.nocauteado);
}
/** Animação do golpe. deMim: quem ataca é o Ativo da esquerda (o seu). */
async function animarGolpe(deMim, dano, superEf, ko) {
  const deBaixo = deMim;
  const elA = $(deBaixo ? '#ativo-eu .carta' : '#ativo-op .carta'), elD = $(deBaixo ? '#ativo-op .carta' : '#ativo-eu .carta');
  if (elA) elA.classList.add(deBaixo ? 'golpe-dir' : 'golpe-esq');
  await sleep(220);
  const fl = document.createElement('div'); fl.className = 'flash'; document.body.append(fl); setTimeout(() => fl.remove(), 500);
  if (elD) {
    elD.classList.add('apanha');
    const r = elD.getBoundingClientRect(), n = document.createElement('div');
    n.className = 'dano-voa'; n.style.left = r.left + r.width / 2 + 'px'; n.style.top = r.top + r.height * .3 + 'px';
    n.innerHTML = `-${dano}${dano > 0 && superEf ? '<small>super efetivo</small>' : ''}`;
    document.body.append(n); setTimeout(() => n.remove(), 1000);
    if (ko) { await sleep(450); elD.classList.add('ko'); }
  }
  await sleep(ko ? 650 : 550);
}

async function acaoAtacar() {
  if (!minhaVez()) return;
  if (jogo.online) { fazer('atacar'); return; }
  const a = jogo.atual, d = jogo.adv, alvo = d.pokemonAtivo, hp = alvo?.hpAtual;
  if (!executar(() => a.atacar(d, jogo.turno))) { render(); return; }
  jogo.ocupado = true;
  await animarAtaque(a, alvo, hp);
  jogo.ocupado = false;
  if (verificarVitoria(a, d)) return;
  a.encerrarRodada();
  trocarTurno();
}
function acaoPassar() { if (!minhaVez()) return; if (jogo.online) { Online.enviar({ tipo: 'passar' }); return; } jogo.atual.encerrarRodada(); trocarTurno(); }

/* ---------- desenho do tabuleiro ---------- */
function pilhasHTML(j) {
  return `<aside class="pilhas" aria-label="Seu baralho e zona morta"><span class="rotulo-dono">${esc(j.nome)}</span>
    ${cartaHTML(null, { verso: true, tam: 'b' })}<span>Baralho ${j.baralho.length}</span>
    <span class="premios" title="Cartas de prêmio restantes">${'<i></i>'.repeat(j.premios.length)}</span><span>Prêmios ${j.premios.length}</span>
    <button class="morta" data-acao="morta" data-lado="eu"><span class="pilha ${j.zonaMorta.length ? 'tem' : ''}">${j.zonaMorta.length}</span>Zona morta</button></aside>`;
}
function lutadorHTML(j, lado, titulo) {
  return `<figure class="lutador ${lado}" id="ativo-${lado}"><figcaption>${esc(titulo)}</figcaption>
    ${j.pokemonAtivo ? cartaHTML(j.pokemonAtivo, { tam: 'a', attrs: `data-acao="campo" data-lado="${lado}" data-i="0"` }) : '<div class="vazio t-a">Sem Pokémon Ativo</div>'}</figure>`;
}
function miniHTML(p, ativo) {
  if (!p) return `<span class="mini vaz${ativo ? ' ativo' : ''}"></span>`;
  const pct = Math.round(p.hpAtual / p.hpMaximo * 100), cor = corTipo(p.tipoElemento);
  const vc = pct > 60 ? '#3cb043' : pct > 30 ? '#f0b51d' : '#e0321f';
  return `<span class="mini${ativo ? ' ativo' : ''}" style="--tc:${cor};--vc:${vc};--hp:${pct}%" title="${esc(p.nome)} ${p.hpAtual}/${p.hpMaximo} HP">${p.numeroDex > 0 ? `<img src="${spriteDe(p.numeroDex)}" alt="" onerror="this.remove()">` : ''}<i></i></span>`;
}
/** Espelho: o campo inteiro do adversário em miniatura, no canto oposto ao seu baralho. */
function espelhoHTML(j) {
  const banco = [...j.banco, ...Array(Jogador.LIMITE_BANCO - j.banco.length).fill(null)];
  return `<button class="espelho" data-acao="espelho" aria-label="Campo de ${esc(j.nome)}: abrir">
    <div class="esp-topo"><b>Campo de ${esc(j.nome)}</b><span>Mão ${j.mao.length}</span></div>
    <div class="esp-campo">${miniHTML(j.pokemonAtivo, true)}${banco.map(p => miniHTML(p)).join('')}</div>
    <div class="esp-info"><span>Baralho ${j.baralho.length}</span><span>Prêmios ${j.premios.length}</span><span>Zona morta ${j.zonaMorta.length}</span></div>
    <span class="esp-dica">Toque para ver as cartas</span></button>`;
}
function podeUsarDaMao(j, c) {
  if (c instanceof CartaTreinador) return true;
  if (c.basico) return !j.pokemonAtivo || j.banco.length < Jogador.LIMITE_BANCO;
  return j.emCampo().some(p => p.nome.toLowerCase() === c.evoluiDe.toLowerCase());
}
function render() {
  if (!jogo.ativo && !jogo.j1) return;
  const me = eu(), op = outro(me), atual = jogo.atual;
  const vez = minhaVez();
  const { dano, superEfetivo } = me.danoContra(op);
  const at = me.pokemonAtivo, falta = at ? at.custoAtaque - at.energiasAnexadas.length : 0;
  const podeAtacar = vez && jogo.turno >= Jogador.TURNO_MINIMO && at && falta <= 0 && op.pokemonAtivo && !me.atacouNestaRodada;
  const vazios = Jogador.LIMITE_BANCO - me.banco.length;
  app.innerHTML = `<div class="mesa">
    <header class="barra"><h1>Pokémon TCG</h1>
      <button class="btn fraco" data-acao="log">Histórico</button><button class="btn fraco" data-acao="sair">Sair</button></header>
    <section class="arena">
      ${pilhasHTML(me)}
      <div class="batalha" aria-label="Campo de batalha">${lutadorHTML(me, 'eu', jogo.modoSolo || jogo.online || vez ? 'Seu Ativo' : 'Ativo de ' + me.nome)}<span class="vs">VS</span>${lutadorHTML(op, 'op', 'Ativo de ' + op.nome)}</div>
      ${espelhoHTML(op)}
    </section>
    <div class="meio">
      <div class="vez"><h2>${vez ? 'Sua vez' : vezBot() ? 'Vez do Bot…' : 'Vez de ' + esc(atual.nome)}</h2><span>Turno ${jogo.turno}${jogo.turno < 2 ? ' · ninguém ataca nem evolui ainda' : ''}</span></div>
      <ol class="feed" id="feed" aria-live="polite">${feedHTML()}</ol>
      ${vez ? `<div class="chips"><span class="chip ${me.energiaAnexadaNestaRodada ? '' : 'ok'}">${me.energiaAnexadaNestaRodada ? 'Energia usada' : 'Energia disponível'}</span>
        <span class="chip ${me.recuouNesteTurno ? '' : 'ok'}">${me.recuouNesteTurno ? 'Já recuou' : 'Recuo disponível'}</span></div>
      <button class="btn verm btn-atq" data-acao="atacar" ${podeAtacar ? '' : 'aria-disabled="true" style="opacity:.55"'}>Atacar${at ? ` · ${dano}` : ''}${falta > 0 ? `<small>falta${falta > 1 ? 'm' : ''} ${falta} energia${falta > 1 ? 's' : ''}</small>` : superEfetivo ? '<small>super efetivo, dano dobrado</small>' : ''}</button>
      <button class="btn" data-acao="passar">Passar o turno</button>` : ''}
    </div>
    <section class="meu-banco" aria-label="Seu Banco"><span class="rotulo">Banco</span>${me.banco.map((p, i) => cartaHTML(p, { tam: 'b', attrs: `data-acao="campo" data-lado="eu" data-i="${i + 1}"` })).join('')}${'<div class="vazio t-b">Banco</div>'.repeat(vazios)}</section>
    <section class="mao" aria-label="Sua mão">${me.mao.length ? me.mao.map((c, i) => cartaHTML(c, { tam: 'h', attrs: `data-acao="mao" data-i="${i}"`, off: !vez || !podeUsarDaMao(me, c) })).join('') : '<span class="mao-vazia">Mão vazia</span>'}</section>
  </div>`;
}

app.addEventListener('click', async e => {
  const b = e.target.closest('[data-acao]'); if (!b || !jogo.j1 || !$('#modal').hidden) return;
  const acao = b.dataset.acao, i = +b.dataset.i;
  if (acao === 'log') return mostrar('Histórico da partida', `<ol class="log">${jogo.log.slice().reverse().map(m => `<li>${esc(m)}</li>`).join('')}</ol>`);
  if (acao === 'sair') { if (await escolher({ titulo: 'Sair da partida?', texto: 'A partida atual não será salva.', opcoes: [{ rotulo: 'Sair para o menu', valor: 1 }] })) { if (jogo.online) Online.sair(); jogo.ativo = false; jogo.j1 = null; telaMenu(); } return; }
  if (acao === 'espelho') {
    const j = outro(eu());
    return mostrar(`Campo de ${j.nome}`, `<p>Baralho ${j.baralho.length} · Mão ${j.mao.length} · Prêmios ${j.premios.length}</p>
      <div class="campo-op">${j.pokemonAtivo ? `<div class="opc-c">${cartaHTML(j.pokemonAtivo, { tam: 'm' })}<span>Ativo</span></div>` : ''}${j.banco.map(p => `<div class="opc-c">${cartaHTML(p, { tam: 'm' })}<span>Banco</span></div>`).join('') || '<p>Banco vazio.</p>'}</div>
      ${j.zonaMorta.length ? `<h3 style="font-size:20px">Zona morta (${j.zonaMorta.length})</h3><div class="campo-op">${j.zonaMorta.map(c => cartaHTML(c, { tam: 'b', off: true })).join('')}</div>` : ''}`);
  }
  if (acao === 'morta') {
    const j = b.dataset.lado === 'eu' ? eu() : outro(eu());
    return mostrar(`Zona morta de ${j.nome}`, j.zonaMorta.length ? `<div class="opc-cartas">${j.zonaMorta.map(c => cartaHTML(c, { tam: 'm', off: true })).join('')}</div>` : '<p>Nenhum Pokémon nocauteado ainda.</p>');
  }
  if (acao === 'campo' && b.dataset.lado === 'op') { const c = outro(eu()).getPokemonDoCampoPorIndice(i); return mostrar(c.nome, `<div class="zoom">${cartaHTML(c, { tam: 'g' })}</div>`); }
  if (acao === 'campo' && !minhaVez()) { const c = eu().getPokemonDoCampoPorIndice(i); return mostrar(c.nome, `<div class="zoom">${cartaHTML(c, { tam: 'g' })}</div>`); }
  if (!minhaVez()) { if (acao === 'mao') toast(vezBot() ? 'Espere o Bot terminar a jogada.' : 'Não é a sua vez.', 'erro'); return; }
  if (acao === 'atacar') return acaoAtacar();
  if (acao === 'passar') return acaoPassar();
  if (acao === 'mao') await clicarMao(i);
  if (acao === 'campo') await clicarCampo(i);
  render();
});

async function clicarMao(i) {
  const j = jogo.atual, c = j.mao[i];
  if (c instanceof CartaTreinador) return usarTreinador(i, c);
  if (c.basico) {
    const v = await escolher({ titulo: `Colocar ${c.nome} onde?`, opcoes: [
      { rotulo: 'Pokémon Ativo', valor: 'a', off: !!j.pokemonAtivo, desc: j.pokemonAtivo ? `Já ocupado por ${j.pokemonAtivo.nome}` : 'É ele quem ataca e apanha' },
      { rotulo: 'Banco', valor: 'b', off: j.banco.length >= Jogador.LIMITE_BANCO, desc: `${j.banco.length} de ${Jogador.LIMITE_BANCO} vagas ocupadas` }] });
    if (v) fazer('colocar', { iMao: i, destino: v === 'a' ? 0 : 1 });
    return;
  }
  const alvos = j.emCampo().filter(p => p.nome.toLowerCase() === c.evoluiDe.toLowerCase());
  if (!alvos.length) { toast(`${c.nome} evolui de ${c.evoluiDe}. Coloque um ${c.evoluiDe} em campo primeiro.`, 'erro'); return; }
  const alvo = alvos.length === 1 ? alvos[0] : await escolher({ titulo: `Evoluir qual ${c.evoluiDe}?`, opcoes: alvos.map(p => ({ carta: p, valor: p, rotulo: p === j.pokemonAtivo ? 'Ativo' : 'Banco' })) });
  if (alvo) fazer('evoluir', { iMao: i, alvo: indiceNoCampo(j, alvo) });
}

async function clicarCampo(i) {
  const j = jogo.atual, p = j.getPokemonDoCampoPorIndice(i); if (!p) return;
  const ehAtivo = i === 0, evos = j.indicesDeEvolucoesNaMao(p);
  const opcoes = [
    { rotulo: 'Anexar Energia', valor: 'energia', off: j.energiaAnexadaNestaRodada, desc: j.energiaAnexadaNestaRodada ? 'Já usou a energia deste turno' : `${p.energiasAnexadas.length} de ${p.limiteEnergias}` },
    { rotulo: 'Evoluir', valor: 'evoluir', off: !evos.length, desc: evos.length ? evos.map(k => j.mao[k].nome).join(', ') : 'Nenhuma evolução dele na mão' }];
  if (!ehAtivo && !j.pokemonAtivo) opcoes.push({ rotulo: 'Subir para o Ativo', valor: 'promover', desc: 'Grátis: você está sem Ativo' });
  else if (!ehAtivo) opcoes.push({ rotulo: 'Recuar para cá', valor: 'recuar', off: j.recuouNesteTurno, desc: `Troca com ${j.pokemonAtivo.nome}, custa ${Jogador.CUSTO_RECUO} energia do Ativo` });
  const v = await escolher({ titulo: `${p.nome}: o que fazer?`, opcoes });
  if (v === 'energia') fazer('energia', { alvo: i });
  if (v === 'promover') fazer('promover', { iBanco: i - 1 });
  if (v === 'recuar') fazer('recuar', { iBanco: i - 1 });
  if (v === 'evoluir') {
    const k = evos.length === 1 ? evos[0] : await escolher({ titulo: `Evoluir ${p.nome} para qual forma?`, opcoes: evos.map(k => ({ carta: j.mao[k], valor: k })) });
    if (k != null) fazer('evoluir', { iMao: k, alvo: i });
  }
}

async function usarTreinador(i, c) {
  const j = jogo.atual, ef = c.estrategia, params = {};
  switch (ef.tipoAlvoNecessario) {
    case TipoAlvo.POKEMON_EM_CAMPO: {
      if (!j.emCampo().length) { toast('Você não tem Pokémon em campo.', 'erro'); return; }
      const alvo = await escolher({ titulo: ef.textoSelecaoAlvo, opcoes: j.emCampo().map(p => ({ carta: p, valor: p, rotulo: `${p.hpAtual}/${p.hpMaximo} HP` })) });
      if (!alvo) return; params.alvo = indiceNoCampo(j, alvo); break;
    }
    case TipoAlvo.POKEMON_NO_BANCO: {
      if (!j.banco.length) { toast('Seu Banco está vazio!', 'erro'); return; }
      const k = await escolher({ titulo: ef.textoSelecaoAlvo, opcoes: j.banco.map((p, n) => ({ carta: p, valor: n, rotulo: `${p.hpAtual}/${p.hpMaximo} HP` })) });
      if (k == null) return; params.iBanco = k; break;
    }
    case TipoAlvo.CARTA_EVOLUCAO_E_ALVO: {
      const alvos = j.emCampo().filter(p => j.indicesDeEvolucoesNaMao(p).length);
      if (!alvos.length) { toast('Nenhum Pokémon seu em campo tem evolução na sua mão.', 'erro'); return; }
      const alvo = await escolher({ titulo: 'Evolução Rápida: qual Pokémon vai evoluir?', opcoes: alvos.map(p => ({ carta: p, valor: p })) });
      if (!alvo) return;
      const evos = j.indicesDeEvolucoesNaMao(alvo);
      const k = evos.length === 1 ? evos[0] : await escolher({ titulo: `Evoluir ${alvo.nome} para qual forma?`, opcoes: evos.map(k => ({ carta: j.mao[k], valor: k })) });
      if (k == null) return; params.alvo = indiceNoCampo(j, alvo); params.iEvo = k; break;
    }
  }
  fazer('treinador', { iMao: i, ...params });
}

/* ---------- fim de jogo ---------- */
function fimDeJogo(vencedor, perdedor, motivo) {
  jogo.ativo = false; render();
  const salvo = HistoricoPartidas.registrar({ data: new Date().toISOString(), vencedor: vencedor.nome, perdedor: perdedor.nome, modo: jogo.modoSolo ? 'Solo' : 'PvP', turnos: jogo.turno, motivo });
  const vit = new Map(HistoricoPartidas.vitoriasPorJogador()), total = HistoricoPartidas.carregar().length;
  const ganhouHumano = !jogo.bot || vencedor !== jogo.bot;
  const el = document.createElement('div');
  el.className = 'cobre fim' + (ganhouHumano ? '' : ' azul');
  el.innerHTML = `<h2>${esc(vencedor.nome)} venceu!</h2><p>${esc(perdedor.nome)} perdeu. ${esc(motivo)}<br>Partida encerrada no Turno ${jogo.turno}.</p>
    <div class="placar">${salvo ? `<h3>Placar deste aparelho (${total} partida${total > 1 ? 's' : ''})</h3><ol><li><span>${esc(vencedor.nome)}</span><b>${vit.get(vencedor.nome) || 0}</b></li><li><span>${esc(perdedor.nome)}</span><b>${vit.get(perdedor.nome) || 0}</b></li></ol>` : '<p>Não deu para salvar o resultado neste navegador.</p>'}</div>
    <div class="menu-bts" style="justify-content:center"><button class="btn" data-f="mesma">Revanche, mesmo time</button><button class="btn" data-f="trocar">Revanche trocando de time</button><button class="btn fraco" data-f="menu" style="color:#fff">Menu</button></div>`;
  setTimeout(() => { document.body.append(el); el.querySelector('button').focus(); }, 700);
  el.onclick = e => {
    const f = e.target.closest('[data-f]')?.dataset.f; if (!f) return;
    el.remove(); jogo.j1 = null;
    if (f === 'mesma') iniciarPartida(); else if (f === 'trocar') trocarTimes(); else telaMenu();
  };
}
