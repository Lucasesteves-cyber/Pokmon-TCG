/*
 * Servidor do modo online do Pokémon TCG.
 *
 * - Entrega o jogo (a pasta docs/) para os navegadores da rede: http://IP-DO-NOTEBOOK:3000
 * - Guarda as salas e é o "juiz" das partidas online: os jogadores mandam as
 *   jogadas, o servidor aplica as regras e devolve a mesa para os dois.
 *
 * As regras NÃO são copiadas aqui: o servidor carrega os mesmos arquivos que o
 * navegador usa (docs/js/modelo.js, efeitos.js, acoes.js...).
 */
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const { WebSocketServer } = require('ws');

const PORTA = Number(process.env.PORT) || 3000;
const PASTA_JOGO = path.join(__dirname, '..', 'docs');

/* ---------- 1. Regras do jogo (os mesmos arquivos do navegador) ---------- */
const ARQUIVOS_REGRAS = ['util.js', 'regras.js', 'excecoes.js', 'eventos.js', 'modelo.js', 'efeitos.js', 'fabrica.js', 'acoes.js'];
const R = vm.runInNewContext(
  ARQUIVOS_REGRAS.map(f => fs.readFileSync(path.join(PASTA_JOGO, 'js', f), 'utf8')).join('\n;\n') +
  '\n;({ Regras, Jogador, CartaPokemon, BaralhosPadrao, TipoEvento, TabelaDeTipos, JogadaInvalidaException,' +
  ' BaralhoVazioException, ACOES, aplicarAcao, serializarJogador });',
  { console }, { filename: 'regras-do-jogo.js' });

/* ---------- 2. Servidor de arquivos (entrega o jogo) ---------- */
const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json; charset=utf-8', '.ico': 'image/x-icon' };

const servidor = http.createServer((req, res) => {
  let url;
  try { url = decodeURIComponent(req.url.split('?')[0]); } catch { url = '/'; }
  if (url === '/') url = '/index.html';
  const arquivo = path.normalize(path.join(PASTA_JOGO, url));
  if (!arquivo.startsWith(PASTA_JOGO + path.sep)) { res.writeHead(403); res.end(); return; }
  fs.readFile(arquivo, (erro, dados) => {
    if (erro) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Não encontrado'); return; }
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(arquivo)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(dados);
  });
});

/* ---------- 3. Salas e partidas ---------- */
const salas = new Map();
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // sem 0/O e 1/I, que confundem
function novoCodigo() {
  let c;
  do { c = Array.from({ length: 4 }, () => LETRAS[Math.floor(Math.random() * LETRAS.length)]).join(''); } while (salas.has(c));
  return c;
}
function ipsDaRede() {
  return Object.values(os.networkInterfaces()).flat().filter(n => n && n.family === 'IPv4' && !n.internal).map(n => n.address);
}
function limparNome(n) { return String(n || '').replace(/[\n;<>]/g, '').trim().slice(0, 18); }

/** Confere o time que veio do navegador (ninguém manda um Pokémon com 9999 de HP). */
function validarComposicao(comp) {
  if (!Array.isArray(comp) || !comp.length) return null;
  const tipos = new Set([...Object.keys(R.Regras.FRAQUEZAS), 'Normal']);
  const limpo = [];
  let total = 0;
  for (const m of comp.slice(0, 40)) {
    const nome = limparNome(m && m.nome).slice(0, 30);
    const hp = Math.round(Number(m.hp)), dano = Math.round(Number(m.dano)), copias = Math.round(Number(m.copias));
    if (!nome || !(hp >= 1 && hp <= 300) || !(dano >= 0 && dano <= 250) || !(copias >= 1 && copias <= R.Regras.COPIAS_BASICO)) return null;
    total += copias;
    limpo.push({ nome, tipo: tipos.has(m.tipo) ? m.tipo : 'Normal', hp, dano, copias,
      evoluiDe: m.evoluiDe ? limparNome(m.evoluiDe).slice(0, 30) : null, dex: Number.isInteger(m.dex) ? m.dex : -1 });
  }
  if (total > R.Regras.LIMITE_BARALHO || !limpo.some(m => !m.evoluiDe)) return null;
  return limpo;
}

class Sala {
  constructor(codigo) {
    this.codigo = codigo;
    this.lugares = [];          // [{ ws, nome, comp, revanche }]
    this.ativa = false;
  }
  enviar(i, msg) { const l = this.lugares[i]; if (l && l.ws.readyState === 1) l.ws.send(JSON.stringify(msg)); }

  iniciar() {
    this.log = [];
    this.js = this.lugares.map(l => {
      const j = new R.Jogador(l.nome);
      R.BaralhosPadrao.adicionarComposicao(j, l.comp);
      R.BaralhosPadrao.adicionarCartasTreinador(j);
      j.embaralhar();
      R.BaralhosPadrao.separarPremios(j);
      for (let k = 0; k < R.Regras.TAMANHO_MAO_INICIAL; k++) j.comprarCarta();
      j.adicionarOuvinte((ev, origem) => this.aoEvento(ev, origem));   // Observer
      return j;
    });
    // Cara ou coroa: quem criou a sala fica com "cara".
    const comeca = Math.random() < 0.5 ? 0 : 1;
    const resultado = comeca === 0 ? 'cara' : 'coroa';
    this.atual = comeca; this.turno = 1; this.primeiro = new Set([0, 1]); this.ativa = true; this.fim = null;
    const nomes = this.lugares.map(l => l.nome);
    this.lugares.forEach((l, i) => { l.revanche = false; this.enviar(i, { tipo: 'inicio', resultado, nomes, voceComeca: comeca === i }); });
    this.log.push({ msg: `Cara ou coroa: ${nomes[comeca]} começa a partida.` });
    console.log(`[${this.codigo}] partida começou: ${nomes.join(' x ')}`);
    this.iniciarTurno();
  }

  aoEvento(ev, origem) {
    const i = this.js.indexOf(origem);
    if (ev.tipo === R.TipoEvento.COMPRA) {   // o adversário não vê qual carta você comprou
      this.log.push({ msg: `${origem.nome} comprou uma carta.`, para: 1 - i });
      this.log.push({ msg: ev.mensagem, para: i });
    } else this.log.push({ msg: ev.mensagem });
  }

  iniciarTurno() {
    const i = this.atual, j = this.js[i];
    if (this.primeiro.has(i)) this.primeiro.delete(i);
    else {
      try { j.comprarCarta(); }
      catch (e) { if (e instanceof R.BaralhoVazioException) return this.encerrar(1 - i, `${j.nome} não tinha mais cartas para comprar.`); throw e; }
    }
    j.resetarEvolucoesDoTurno();
    this.difundir();
  }
  trocarTurno() { this.atual = 1 - this.atual; this.turno++; this.iniciarTurno(); }

  jogada(i, msg) {
    if (!this.ativa) return;
    if (i !== this.atual) return this.enviar(i, { tipo: 'erro', mensagem: 'Não é a sua vez.' });
    const j = this.js[i], o = this.js[1 - i];
    if (msg.tipo === 'passar') { j.encerrarRodada(); return this.trocarTurno(); }
    if (!R.ACOES.includes(msg.acao)) return;

    const alvo = o.pokemonAtivo, hpAntes = alvo ? alvo.hpAtual : 0;
    const superEf = !!(msg.acao === 'atacar' && j.pokemonAtivo && alvo && R.TabelaDeTipos.eSuperEfetivo(j.pokemonAtivo.tipoElemento, alvo.tipoElemento));
    try { R.aplicarAcao(j, o, this.turno, msg.acao, msg.dados || {}); }
    catch (e) { if (e instanceof R.JogadaInvalidaException) return this.enviar(i, { tipo: 'erro', mensagem: e.message }); throw e; }
    if (msg.acao !== 'atacar') return this.difundir();

    // Atacar encerra o turno (e pode encerrar a partida).
    const ataque = { de: i, dano: hpAntes - alvo.hpAtual, superEf, ko: alvo.nocauteado };
    const motivo = R.Regras.VENCE_COM_PREMIOS && !j.premios.length ? `Conquistou os ${R.Regras.QUANTIDADE_PREMIOS} prêmios!`
      : o.semPokemonEmCampo() ? 'Não sobrou nenhum Pokémon em campo do adversário.' : null;
    if (motivo) return this.encerrar(i, motivo, ataque);
    this.difundir(ataque);
    j.encerrarRodada();
    this.trocarTurno();
  }

  encerrar(vencedor, motivo, ataque) {
    this.ativa = false;
    this.fim = { vencedor: this.js[vencedor].nome, perdedor: this.js[1 - vencedor].nome, motivo };
    console.log(`[${this.codigo}] ${this.fim.vencedor} venceu (${motivo})`);
    this.difundir(ataque);
  }

  /** Manda a mesa para cada jogador, do ponto de vista dele (a mão do outro vai escondida). */
  difundir(ataque) {
    [0, 1].forEach(i => this.enviar(i, {
      tipo: 'estado', turno: this.turno, suaVez: this.ativa && this.atual === i,
      voce: R.serializarJogador(this.js[i], true), oponente: R.serializarJogador(this.js[1 - i], false),
      log: this.log.filter(l => l.para === undefined || l.para === i).slice(-80).map(l => l.msg),
      ataque: ataque ? { deMim: ataque.de === i, dano: ataque.dano, superEf: ataque.superEf, ko: ataque.ko } : null,
      fim: this.fim
    }));
  }
}

/* ---------- 4. Conexões (WebSocket) ---------- */
const wss = new WebSocketServer({ server: servidor, path: '/ws' });
wss.on('connection', ws => {
  let sala = null, lugar = -1;
  const erro = mensagem => ws.send(JSON.stringify({ tipo: 'erro', mensagem }));

  ws.on('message', bruto => {
    let m;
    try { m = JSON.parse(bruto); } catch { return; }

    if (m.tipo === 'criar' && !sala) {
      const nome = limparNome(m.nome), comp = validarComposicao(m.comp);
      if (!nome || !comp) return erro('Time ou nome inválido.');
      sala = new Sala(novoCodigo()); salas.set(sala.codigo, sala); lugar = 0;
      sala.lugares.push({ ws, nome, comp });
      ws.send(JSON.stringify({ tipo: 'sala', codigo: sala.codigo, enderecos: ipsDaRede().map(ip => `${ip}:${PORTA}`) }));
      console.log(`[${sala.codigo}] sala criada por ${nome}`);
    } else if (m.tipo === 'entrar' && !sala) {
      const s = salas.get(String(m.codigo || '').trim().toUpperCase());
      let nome = limparNome(m.nome); const comp = validarComposicao(m.comp);
      if (!s) return erro('Não achei essa sala. Confira o código.');
      if (s.lugares.length >= 2) return erro('Essa sala já está cheia.');
      if (!nome || !comp) return erro('Time ou nome inválido.');
      if (nome.toLowerCase() === s.lugares[0].nome.toLowerCase()) nome += ' 2';
      sala = s; lugar = 1;
      sala.lugares.push({ ws, nome, comp });
      sala.iniciar();
    } else if (sala && (m.tipo === 'acao' || m.tipo === 'passar')) {
      try { sala.jogada(lugar, m); }
      catch (e) { console.error(e); erro('Erro no servidor ao fazer essa jogada.'); }
    } else if (sala && m.tipo === 'revanche' && !sala.ativa && sala.lugares.length === 2) {
      sala.lugares[lugar].revanche = true;
      if (sala.lugares.every(l => l.revanche)) sala.iniciar();
      else sala.enviar(1 - lugar, { tipo: 'aviso', mensagem: `${sala.lugares[lugar].nome} quer revanche!` });
    }
  });

  ws.on('close', () => {
    if (!sala) return;
    sala.enviar(1 - lugar, { tipo: 'saiu', nome: sala.lugares[lugar] && sala.lugares[lugar].nome });
    salas.delete(sala.codigo);
    console.log(`[${sala.codigo}] sala fechada (${sala.lugares[lugar] ? sala.lugares[lugar].nome : '?'} saiu)`);
  });
});

/* ---------- 5. Liga ---------- */
servidor.listen(PORTA, () => {
  const ips = ipsDaRede();
  console.log('\n  Pokémon TCG — servidor online ligado!\n');
  console.log(`  Neste notebook:      http://localhost:${PORTA}`);
  ips.forEach(ip => console.log(`  Nos outros aparelhos: http://${ip}:${PORTA}`));
  console.log('\n  (deixe esta janela aberta; para desligar, feche ou aperte Ctrl+C)\n');
});
