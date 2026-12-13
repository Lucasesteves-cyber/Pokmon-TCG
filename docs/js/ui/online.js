/*
 * Modo online: conversa com o servidor do notebook por WebSocket.
 * O servidor é o juiz; aqui só mostramos a mesa que ele manda e enviamos as jogadas.
 */
const Online = {
  ws: null, fila: [], processando: false, saindo: false, aoSala: null, aoErro: null, eraMinhaVez: false,

  /** seguro = true usa wss:// (obrigatório quando o jogo foi aberto por um link https, como o do túnel). */
  conectar(endereco, seguro) {
    this.saindo = false;
    return new Promise((ok, falha) => {
      let ws;
      try { ws = new WebSocket(`${seguro ? 'wss' : 'ws'}://${endereco}/ws`); } catch { falha(new Error('Endereço inválido.')); return; }
      const tempo = setTimeout(() => { ws.close(); falha(new Error('O servidor não respondeu.')); }, 6000);
      ws.onopen = () => { clearTimeout(tempo); this.ws = ws; ok(); };
      ws.onerror = () => { clearTimeout(tempo); falha(new Error('Não deu para conectar.')); };
      ws.onmessage = e => { try { this.fila.push(JSON.parse(e.data)); this.processar(); } catch { /* mensagem quebrada: ignora */ } };
      ws.onclose = () => { if (this.ws === ws) { this.ws = null; if (!this.saindo) this.caiu(); } };
    });
  },
  enviar(msg) {
    if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(msg));
    else toast('Sem conexão com o servidor.', 'erro');
  },
  sair() { this.saindo = true; this.fila = []; if (this.ws) this.ws.close(); this.ws = null; jogo.online = false; },
  async caiu() {
    jogo.ativo = false; jogo.online = false;
    document.querySelector('.cobre.fim')?.remove();
    await capa({ titulo: 'A conexão caiu', texto: 'Não estou mais falando com o servidor. Confira se o notebook continua ligado e na mesma rede.', botao: 'Voltar ao menu', azul: true });
    jogo.j1 = null; telaMenu();
  },

  // As mensagens são tratadas uma de cada vez, para a animação de um ataque terminar antes da próxima mesa.
  async processar() {
    if (this.processando) return;
    this.processando = true;
    while (this.fila.length) { const m = this.fila.shift(); try { await this.tratar(m); } catch (e) { console.error(e); } }
    this.processando = false;
  },
  async tratar(m) {
    switch (m.tipo) {
      case 'sala': if (this.aoSala) this.aoSala(m.codigo, m.enderecos || []); break;
      case 'erro': if (this.aoErro) this.aoErro(m.mensagem); else toast(m.mensagem, 'erro'); break;
      case 'aviso': toast(m.mensagem); break;
      case 'inicio':
        this.aoErro = null; this.eraMinhaVez = false;
        document.querySelector('.cobre.fim')?.remove();
        jogo.ativo = false;
        await telaMoedaOnline(m);
        break;
      case 'estado': await this.aplicarEstado(m); break;
      case 'saiu':
        if (this.saindo) return;
        this.saindo = true; jogo.ativo = false;
        document.querySelector('.cobre.fim')?.remove();
        await capa({ titulo: `${m.nome || 'O outro jogador'} saiu`, texto: 'A partida online foi encerrada.', botao: 'Voltar ao menu', azul: true });
        this.sair(); jogo.j1 = null; telaMenu();
        break;
    }
  },
  async aplicarEstado(m) {
    if (m.ataque && $('#ativo-eu')) {
      jogo.ocupado = true;
      await animarGolpe(m.ataque.deMim, m.ataque.dano, m.ataque.superEf, m.ataque.ko);
    }
    const me = reidratarJogador(m.voce), op = reidratarJogador(m.oponente);
    Object.assign(jogo, { online: true, modoSolo: false, bot: null, j1: me, j2: op, turno: m.turno, log: m.log,
      ativo: !m.fim, ocupado: false, atual: m.suaVez ? me : op, adv: m.suaVez ? op : me });
    if (m.suaVez && !this.eraMinhaVez) toast('Sua vez!');
    this.eraMinhaVez = m.suaVez;
    render();
    if (m.fim) fimOnline(m.fim);
  }
};

/* ---------- telas do modo online ---------- */
async function fluxoOnline() {
  jogo.online = false; jogo.disponiveis = new Set(Object.keys(TIMES));
  const nome = await telaNome('Seu nome de treinador para jogar online', 'Treinador');
  const comp = await telaEscolhaTime(nome);
  if (comp) telaSala(nome, comp);
}

function telaSala(nome, comp) {
  let salvo = '';
  try { salvo = localStorage.getItem('ptcg-servidor') || ''; } catch { /* sem localStorage */ }
  // Aberto pelo endereço do notebook (http://192.168...:3000): o servidor é ele mesmo, não precisa perguntar.
  // Também vale para o link do túnel (https://...trycloudflare.com), que leva ao mesmo servidor.
  const noGitHub = /github\.io$/.test(location.hostname);
  const peloServidor = /^https?:$/.test(location.protocol) && !noGitHub;
  const padrao = peloServidor ? location.host : salvo;
  app.innerHTML = `<div class="tela passo"><h2>Jogar online</h2>
    <p class="dica">Crie uma sala ou entre com o código que o outro jogador te passou.</p>
    ${noGitHub ? '<p class="aviso">Pelo link do GitHub Pages só dá para entrar com o link público do servidor (o https://... que aparece na janela do túnel). Em casa, o mais fácil é abrir direto o endereço 192.168... do servidor.</p>' : ''}
    <div class="sala">
      <label ${peloServidor ? 'hidden' : ''} id="campo-srv">Endereço do servidor<input id="srv" value="${esc(padrao)}" placeholder="192.168.0.15:3000 ou https://….trycloudflare.com" autocomplete="off" inputmode="url"></label>
      <div class="sala-entrar"><input id="cod" maxlength="4" placeholder="Código" autocomplete="off" aria-label="Código da sala"><button class="btn" id="entrar">Entrar na sala</button></div>
      <div class="sala-ou">ou</div>
      <button class="btn" id="criar">Criar uma sala<small>e passar o código para o outro</small></button>
      <p class="erro-txt" id="err"></p>
      ${peloServidor ? `<p class="sala-srv">Servidor: ${esc(location.host)} · <button class="link" id="trocar-srv">trocar</button></p>` : ''}
    </div>
    <button class="btn fraco" id="voltar">Voltar ao menu</button></div>`;
  const trocar = $('#trocar-srv');
  if (trocar) trocar.onclick = () => { $('#campo-srv').hidden = false; trocar.parentElement.hidden = true; $('#srv').focus(); };
  if (peloServidor) $('#cod').focus();
  $('#cod').oninput = e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); };
  $('#voltar').onclick = () => { Online.sair(); telaMenu(); };
  const ir = async msg => {
    const err = $('#err'); err.textContent = '';
    const bruto = $('#srv').value.trim();
    const seguro = /^(https|wss):\/\//i.test(bruto) || (peloServidor && location.protocol === 'https:' && bruto === location.host);
    const end = bruto.replace(/^(https?|wss?):\/\//i, '').replace(/\/.*$/, '');
    if (!end) { $('#campo-srv').hidden = false; err.textContent = 'Digite o endereço que aparece na janela do servidor.'; return; }
    if (msg.tipo === 'entrar' && msg.codigo.length !== 4) { err.textContent = 'O código tem 4 letras.'; return; }
    try { localStorage.setItem('ptcg-servidor', bruto); } catch { /* tudo bem */ }
    $('#criar').disabled = $('#entrar').disabled = true;
    Online.sair();
    try { await Online.conectar(end, seguro); }
    catch { err.textContent = `Não consegui falar com o servidor em ${end}. Ele está ligado? O endereço está certo?`; $('#criar').disabled = $('#entrar').disabled = false; return; }
    Online.aoErro = m => { err.textContent = m; $('#criar').disabled = $('#entrar').disabled = false; Online.sair(); };
    Online.aoSala = (codigo, enderecos) => telaEspera(codigo, /^(localhost|127\.)/.test(end) && enderecos.length
      ? enderecos.map(e => 'http://' + e) : [(seguro ? 'https://' : 'http://') + end]);
    Online.enviar({ ...msg, nome, comp });
  };
  $('#criar').onclick = () => ir({ tipo: 'criar' });
  $('#entrar').onclick = () => ir({ tipo: 'entrar', codigo: $('#cod').value });
  $('#cod').onkeydown = e => { if (e.key === 'Enter') $('#entrar').click(); };
}

function telaEspera(codigo, enderecos) {
  app.innerHTML = `<div class="tela passo"><h2>Sala criada</h2>
    <p class="dica">Passe este código para o outro jogador.</p>
    <div class="codigo-sala" aria-label="Código da sala">${esc(codigo)}</div>
    <p class="dica">Ele abre <b>${enderecos.map(esc).join('</b> ou <b>')}</b> no celular ou no computador, escolhe <b>Jogar online</b> e entra com o código.<br>Esperando o outro jogador…</p>
    <button class="btn fraco" id="cancelar">Cancelar</button></div>`;
  $('#cancelar').onclick = () => { Online.sair(); telaMenu(); };
}

function telaMoedaOnline(m) {
  return new Promise(res => {
    const quem = m.voceComeca ? 'Você começa' : `${m.nomes[m.resultado === 'cara' ? 0 : 1]} começa`;
    app.innerHTML = `<div class="tela passo" style="align-content:center"><h2>Cara ou coroa</h2>
      <p class="dica">${esc(m.nomes[0])} criou a sala e ficou com cara. ${esc(m.nomes[1])} ficou com coroa.</p>
      ${moedaHTML()}<p id="res" class="dica" style="min-height:3em;font-size:20px;color:var(--ink)"></p></div>`;
    requestAnimationFrame(async () => {
      girarMoeda(m.resultado);
      await sleep(matchMedia('(prefers-reduced-motion: reduce)').matches ? 200 : 1900);
      $('#res').innerHTML = `Deu <b>${m.resultado}</b>. ${esc(quem)}!<br><button class="btn" id="vai" style="margin-top:14px">Ir para a mesa</button>`;
      $('#vai').focus(); $('#vai').onclick = () => res();
    });
  });
}

function fimOnline(fim) {
  const venci = fim.vencedor === jogo.j1.nome;
  HistoricoPartidas.registrar({ data: new Date().toISOString(), vencedor: fim.vencedor, perdedor: fim.perdedor, modo: 'Online', turnos: jogo.turno, motivo: fim.motivo });
  const el = document.createElement('div');
  el.className = 'cobre fim' + (venci ? '' : ' azul');
  el.innerHTML = `<h2>${venci ? 'Você venceu!' : esc(fim.vencedor) + ' venceu!'}</h2>
    <p>${esc(fim.perdedor)} perdeu. ${esc(fim.motivo)}<br>Partida encerrada no Turno ${jogo.turno}.</p>
    <div class="menu-bts" style="justify-content:center"><button class="btn" data-f="revanche">Pedir revanche</button><button class="btn fraco" data-f="menu" style="color:#fff">Sair para o menu</button></div>`;
  setTimeout(() => { if (!jogo.ativo && jogo.online) { document.body.append(el); el.querySelector('button').focus(); } }, 900);
  el.onclick = e => {
    const b = e.target.closest('[data-f]'); if (!b) return;
    if (b.dataset.f === 'revanche') { Online.enviar({ tipo: 'revanche' }); b.disabled = true; b.textContent = 'Esperando o outro jogador…'; }
    else { el.remove(); Online.sair(); jogo.j1 = null; telaMenu(); }
  };
}
