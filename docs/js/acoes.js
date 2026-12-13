/*
 * Ações do jogo (padrão Command, simplificado).
 *
 * Cada jogada vira uma mensagem simples, com índices no lugar de objetos:
 *   { acao: 'energia', dados: { alvo: 0 } }    → anexa energia no Ativo
 *   { acao: 'evoluir', dados: { iMao: 3, alvo: 2 } }
 * Posições no campo: 0 = Ativo, 1..5 = Banco.
 *
 * A MESMA função aplica a jogada no navegador (modo offline) e no servidor
 * (modo online). Assim as regras ficam num lugar só: a classe Jogador.
 */
const ACOES = ['colocar', 'promover', 'energia', 'evoluir', 'recuar', 'treinador', 'atacar'];

function indiceNoCampo(j, p) {
  if (!p) return -1;
  return p === j.pokemonAtivo ? 0 : j.banco.indexOf(p) + 1;
}

function aplicarAcao(j, oponente, turno, acao, d = {}) {
  const num = v => (v === undefined || v === null ? undefined : Number(v));
  const campo = i => (num(i) === undefined ? null : j.getPokemonDoCampoPorIndice(num(i)));
  switch (acao) {
    case 'colocar':   return j.colocarPokemonEmCampo(num(d.iMao), num(d.destino));
    case 'promover':  return j.promoverDoBanco(num(d.iBanco));
    case 'energia':   return j.anexarEnergia(campo(d.alvo));
    case 'evoluir':   return j.evoluir(num(d.iMao), campo(d.alvo), turno);
    case 'recuar':    return j.recuar(num(d.iBanco));
    case 'treinador': return j.usarCartaTreinador(num(d.iMao), {
      alvo: campo(d.alvo) || undefined, indiceBanco: num(d.iBanco), indiceCartaEvolucao: num(d.iEvo) });
    case 'atacar':    return j.atacar(oponente, turno);
    default: throw new JogadaInvalidaException('Jogada desconhecida: ' + acao);
  }
}

/** Fotografia do jogador para mandar pela rede. A mão do adversário vai só como quantidade. */
function serializarCarta(c) {
  if (!c) return null;
  if (c instanceof CartaTreinador) return { k: 't', id: c.id, nome: c.nome };
  return { k: 'p', id: c.id, nome: c.nome, tipoElemento: c.tipoElemento, hpMaximo: c.hpMaximo, hpAtual: c.hpAtual,
    danoAtaque: c.danoAtaque, evoluiDe: c.evoluiDe, numeroDex: c.numeroDex, energias: c.energiasAnexadas.length,
    limiteEnergias: c.limiteEnergias, evoluiuNesteTurno: c.evoluiuNesteTurno };
}
function serializarJogador(j, mostrarMao) {
  return { nome: j.nome, baralho: j.baralho.length, premios: j.premios.length,
    mao: mostrarMao ? j.mao.map(serializarCarta) : j.mao.length,
    ativo: serializarCarta(j.pokemonAtivo), banco: j.banco.map(serializarCarta), zonaMorta: j.zonaMorta.map(serializarCarta),
    energiaAnexadaNestaRodada: j.energiaAnexadaNestaRodada, atacouNestaRodada: j.atacouNestaRodada, recuouNesteTurno: j.recuouNesteTurno };
}
/** Caminho de volta: transforma a fotografia em objetos com os mesmos métodos das classes. */
function reidratarCarta(o) {
  if (!o) return null;
  if (o.k === 't') return Object.assign(Object.create(CartaTreinador.prototype),
    { id: o.id, nome: o.nome, tipoCarta: 'Treinador', estrategia: EfeitoTreinadorRegistro.resolver(o.nome) });
  const { k, energias, ...resto } = o;
  return Object.assign(Object.create(CartaPokemon.prototype), resto, { tipoCarta: 'Pokémon', energiasAnexadas: Array(energias).fill(null) });
}
function reidratarJogador(o) {
  return Object.assign(Object.create(Jogador.prototype), {
    nome: o.nome, ouvintes: [], baralho: Array(o.baralho).fill(null), premios: Array(o.premios).fill(null),
    mao: Array.isArray(o.mao) ? o.mao.map(reidratarCarta) : Array(o.mao).fill(null),
    pokemonAtivo: reidratarCarta(o.ativo), banco: o.banco.map(reidratarCarta), zonaMorta: o.zonaMorta.map(reidratarCarta),
    energiaAnexadaNestaRodada: o.energiaAnexadaNestaRodada, atacouNestaRodada: o.atacouNestaRodada, recuouNesteTurno: o.recuouNesteTurno });
}

