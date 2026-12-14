/* Pacote modelo: cartas, tabela de tipos e o Jogador (regras da partida). */
class Carta {
  constructor(nome, tipoCarta) { this.nome = nome; this.tipoCarta = tipoCarta; this.id = ++Carta.seq; }
}
Carta.seq = 0;

class CartaEnergia extends Carta {
  constructor(tipoElemento) { super('Energia de ' + tipoElemento, 'Energia'); this.tipoElemento = tipoElemento; }
}

class CartaPokemon extends Carta {
  constructor(nome, tipoElemento, hpMaximo, danoAtaque, evoluiDe = null, numeroDex = -1) {
    super(nome, 'Pokémon');
    if (hpMaximo <= 0) throw new Error(`O HP de ${nome} precisa ser maior que zero.`);
    if (danoAtaque < 0) throw new Error(`O dano de ${nome} não pode ser negativo.`);
    this.tipoElemento = tipoElemento;
    this.hpMaximo = hpMaximo;
    this.hpAtual = hpMaximo;
    this.danoAtaque = danoAtaque;
    this.evoluiDe = evoluiDe;
    this.numeroDex = numeroDex;
    this.energiasAnexadas = [];
    this.limiteEnergias = 6 + Math.floor(Math.random() * 3);
    this.evoluiuNesteTurno = false;
  }
  get basico() { return !this.evoluiDe; }
  /** Energias que o ataque desta carta custa (ver Regras.FAIXAS_CUSTO). */
  get custoAtaque() { return custoDeEnergia(this.danoAtaque); }
  get podePagarAtaque() { return this.energiasAnexadas.length >= this.custoAtaque; }
  get nocauteado() { return this.hpAtual <= 0; }
  receberDano(dano) { this.hpAtual = Math.max(0, this.hpAtual - dano); }
  curar(qtd) { this.hpAtual = Math.min(this.hpMaximo, this.hpAtual + qtd); }
  anexarEnergia(energia) {
    if (this.energiasAnexadas.length >= this.limiteEnergias) return false;
    this.energiasAnexadas.push(energia);
    return true;
  }
}

const TabelaDeTipos = {
  /** Dano dobrado quando o tipo do atacante está na lista de fraquezas (Regras.FRAQUEZAS). */
  eSuperEfetivo(atacante, defensor) {
    if (!atacante || !defensor) return false;
    return (Regras.FRAQUEZAS[atacante] || []).includes(defensor);
  }
};


class CartaTreinador extends Carta {
  constructor(nome) { super(nome, 'Treinador'); this.estrategia = EfeitoTreinadorRegistro.resolver(nome); }
}

/* =========================================================
   JOGADOR — regras da partida
   ========================================================= */
class Jogador {
  static LIMITE_BANCO = Regras.LIMITE_BANCO;
  static CUSTO_RECUO = Regras.CUSTO_RECUO;
  static TURNO_MINIMO = Regras.TURNO_MINIMO;

  constructor(nome) {
    if (!nome || !nome.trim()) throw new Error('O nome do treinador não pode ficar vazio.');
    this.nome = nome.trim();
    this.baralho = []; this.mao = []; this.banco = []; this.zonaMorta = []; this.premios = []; this.ouvintes = [];
    this.pokemonAtivo = null;
    this.energiaAnexadaNestaRodada = false; this.atacouNestaRodada = false; this.recuouNesteTurno = false;
  }
  adicionarOuvinte(o) { if (o && !this.ouvintes.includes(o)) this.ouvintes.push(o); }
  removerOuvinte(o) { this.ouvintes = this.ouvintes.filter(x => x !== o); }
  notificar(tipo, msg) { const ev = new EventoJogo(tipo, msg); [...this.ouvintes].forEach(o => o(ev, this)); }

  adicionarAoBaralho(c) { this.baralho.push(c); }
  embaralhar() { embaralhar(this.baralho); }
  comprarCarta() {
    if (!this.baralho.length) throw new BaralhoVazioException(this.nome);
    const c = this.baralho.shift();
    this.mao.push(c);
    this.notificar(TipoEvento.COMPRA, `${this.nome} comprou ${c.nome}.`);
  }
  cartaDaMao(i) {
    if (i < 0 || i >= this.mao.length) throw new JogadaInvalidaException(`Posição inválida na mão! Escolha uma carta entre 1 e ${this.mao.length}.`);
    return this.mao[i];
  }

  colocarPokemonEmCampo(i, destino) {
    const p = this.cartaDaMao(i);
    if (!(p instanceof CartaPokemon)) throw new JogadaInvalidaException(`${p.nome} não é um Pokémon!`);
    if (!p.basico) throw new JogadaInvalidaException(`${p.nome} é uma evolução (evolui de ${p.evoluiDe})! Ele não entra direto em campo: evolua um ${p.evoluiDe} que já esteja em campo.`);
    if (destino === 0) {
      if (this.pokemonAtivo) throw new JogadaInvalidaException(`Você já tem um Pokémon Ativo (${this.pokemonAtivo.nome}). Escolha o Banco ou troque de Ativo primeiro.`);
      this.mao.splice(i, 1); this.pokemonAtivo = p;
      this.notificar(TipoEvento.POKEMON_EM_CAMPO, `${this.nome} colocou ${p.nome} como Pokémon Ativo.`);
    } else if (destino === 1) {
      if (this.banco.length >= Jogador.LIMITE_BANCO) throw new JogadaInvalidaException(`O Banco está cheio (máximo de ${Jogador.LIMITE_BANCO} Pokémon)!`);
      this.mao.splice(i, 1); this.banco.push(p);
      this.notificar(TipoEvento.POKEMON_EM_CAMPO, `${this.nome} colocou ${p.nome} no Banco.`);
    } else throw new JogadaInvalidaException('Destino inválido! Escolha 0 (Ativo) ou 1 (Banco).');
  }

  /** Novo na versão web: sem Ativo, um Pokémon do Banco pode subir de graça. */
  promoverDoBanco(iBanco) {
    if (this.pokemonAtivo) throw new JogadaInvalidaException('Você já tem um Pokémon Ativo. Use o recuo para trocar.');
    if (iBanco < 0 || iBanco >= this.banco.length) throw new JogadaInvalidaException('Posição inválida no Banco!');
    this.pokemonAtivo = this.banco.splice(iBanco, 1)[0];
    this.notificar(TipoEvento.TROCA_DE_ATIVO, `${this.nome} mandou ${this.pokemonAtivo.nome} do Banco para o Ativo.`);
  }

  anexarEnergia(destino) {
    if (this.energiaAnexadaNestaRodada) throw new JogadaInvalidaException('Você já anexou uma Energia nesta rodada! Só é permitida 1 por rodada.');
    if (!destino) throw new JogadaInvalidaException('Não há Pokémon para receber a energia!');
    const e = new CartaEnergia(destino.tipoElemento);
    if (!destino.anexarEnergia(e)) throw new JogadaInvalidaException(`${destino.nome} já está no limite de energias (${destino.limiteEnergias})!`);
    this.energiaAnexadaNestaRodada = true;
    this.notificar(TipoEvento.ENERGIA, `${this.nome} anexou uma Energia de ${destino.tipoElemento} em ${destino.nome} (${destino.energiasAnexadas.length}/${destino.limiteEnergias}).`);
  }

  getPokemonDoCampoPorIndice(i) { return i === 0 ? this.pokemonAtivo : (this.banco[i - 1] || null); }

  evoluir(iMao, alvo, turno) {
    if (turno < Jogador.TURNO_MINIMO) throw new JogadaInvalidaException(`Evolução só é permitida a partir do Turno ${Jogador.TURNO_MINIMO}! Espere o próximo turno.`);
    if (alvo && alvo.evoluiuNesteTurno) throw new JogadaInvalidaException(`${alvo.nome} já evoluiu neste turno! Espere o próximo.`);
    this.executarEvolucao(iMao, alvo);
  }
  executarEvolucao(iMao, alvo) {
    const evo = this.cartaDaMao(iMao);
    if (!(evo instanceof CartaPokemon)) throw new JogadaInvalidaException(`${evo.nome} não é um Pokémon!`);
    if (evo.basico) throw new JogadaInvalidaException(`${evo.nome} é uma forma Básica, não uma evolução!`);
    if (!alvo) throw new JogadaInvalidaException('Escolha um Pokémon em campo válido para evoluir!');
    if (evo.evoluiDe.toLowerCase() !== alvo.nome.toLowerCase()) throw new JogadaInvalidaException(`${evo.nome} não evolui de ${alvo.nome}! Ele evolui de ${evo.evoluiDe}.`);
    const iBanco = this.banco.indexOf(alvo);
    if (alvo !== this.pokemonAtivo && iBanco === -1) throw new JogadaInvalidaException(`${alvo.nome} não está em campo!`);
    const danoSofrido = alvo.hpMaximo - alvo.hpAtual;
    alvo.energiasAnexadas.forEach(e => evo.anexarEnergia(e));
    if (danoSofrido > 0) evo.receberDano(danoSofrido);
    if (alvo === this.pokemonAtivo) this.pokemonAtivo = evo; else this.banco[iBanco] = evo;
    this.mao.splice(iMao, 1);
    evo.evoluiuNesteTurno = true;
    this.notificar(TipoEvento.EVOLUCAO, `${alvo.nome} evoluiu para ${evo.nome}!`);
  }

  usarCartaTreinador(iMao, parametros = {}) {
    const c = this.cartaDaMao(iMao);
    if (!(c instanceof CartaTreinador)) throw new JogadaInvalidaException(`${c.nome} não é uma carta de Treinador!`);
    c.estrategia.aplicar(this, iMao, parametros);
  }

  resetarEvolucoesDoTurno() {
    if (this.pokemonAtivo) this.pokemonAtivo.evoluiuNesteTurno = false;
    this.banco.forEach(p => p.evoluiuNesteTurno = false);
  }

  danoContra(oponente) {
    const a = this.pokemonAtivo, d = oponente.pokemonAtivo;
    if (!a || !d) return { dano: a ? a.danoAtaque : 0, superEfetivo: false };
    const se = TabelaDeTipos.eSuperEfetivo(a.tipoElemento, d.tipoElemento);
    return { dano: se ? a.danoAtaque * 2 : a.danoAtaque, superEfetivo: se };
  }

  atacar(oponente, turno) {
    if (turno < Jogador.TURNO_MINIMO) throw new JogadaInvalidaException('Não é permitido atacar no primeiro turno da partida! Espere o próximo turno.');
    if (this.atacouNestaRodada) throw new JogadaInvalidaException('Você já atacou nesta rodada!');
    if (!this.pokemonAtivo) throw new JogadaInvalidaException(`${this.nome} não tem Pokémon Ativo para atacar! (Só o Ativo ataca.)`);
    if (!oponente.pokemonAtivo) throw new JogadaInvalidaException('O oponente não tem Pokémon Ativo para ser atacado!');
    const atk = this.pokemonAtivo;
    if (!atk.podePagarAtaque) throw new JogadaInvalidaException(`${atk.nome} precisa de ${atk.custoAtaque} energia${atk.custoAtaque > 1 ? 's' : ''} para atacar e tem ${atk.energiasAnexadas.length}.`);
    const alvo = oponente.pokemonAtivo;
    const { dano, superEfetivo } = this.danoContra(oponente);
    alvo.receberDano(dano);
    this.atacouNestaRodada = true;
    this.notificar(TipoEvento.ATAQUE, `${this.pokemonAtivo.nome} atacou ${alvo.nome}: ${dano} de dano${superEfetivo ? '. Super efetivo, dano dobrado!' : '.'}`);
    if (alvo.nocauteado) this.resolverNocaute(oponente, alvo);
    else this.notificar(TipoEvento.INFORMACAO, `${alvo.nome} ficou com ${alvo.hpAtual}/${alvo.hpMaximo} HP.`);
  }
  resolverNocaute(oponente, nocauteado) {
    this.notificar(TipoEvento.NOCAUTE, `${nocauteado.nome} foi nocauteado!`);
    oponente.zonaMorta.push(nocauteado);
    oponente.pokemonAtivo = null;
    if (this.premios.length) {
      const premio = this.premios.shift();
      this.mao.push(premio);
      this.notificar(TipoEvento.PREMIO, `${this.nome} pegou um prêmio: ${premio.nome} foi para a mão. ${this.premios.length ? `(faltam ${this.premios.length})` : Regras.VENCE_COM_PREMIOS ? '(era o último!)' : '(era o último, mas a partida continua!)'}`);
    }
    if (oponente.banco.length) {
      oponente.pokemonAtivo = oponente.banco.shift();
      this.notificar(TipoEvento.TROCA_DE_ATIVO, `${oponente.nome} mandou ${oponente.pokemonAtivo.nome} do Banco para o campo.`);
    } else this.notificar(TipoEvento.INFORMACAO, `${oponente.nome} não tem mais Pokémon no Banco!`);
  }

  trocarAtivoComBanco(iBanco) {
    if (!this.pokemonAtivo) throw new JogadaInvalidaException('Você não tem Pokémon Ativo para trocar!');
    if (!this.banco.length) throw new JogadaInvalidaException('Seu Banco está vazio, não há para quem trocar!');
    if (iBanco < 0 || iBanco >= this.banco.length) throw new JogadaInvalidaException(`Posição inválida no Banco! Escolha de 1 a ${this.banco.length}.`);
    const antigo = this.pokemonAtivo;
    this.pokemonAtivo = this.banco.splice(iBanco, 1)[0];
    this.banco.push(antigo);
    this.notificar(TipoEvento.TROCA_DE_ATIVO, `${this.nome} trocou ${antigo.nome} por ${this.pokemonAtivo.nome}.`);
  }
  recuar(iBanco) {
    if (this.recuouNesteTurno) throw new JogadaInvalidaException('Você já recuou nesta rodada! Só é permitido 1 recuo por turno.');
    if (this.pokemonAtivo && this.pokemonAtivo.energiasAnexadas.length < Jogador.CUSTO_RECUO)
      throw new JogadaInvalidaException(`${this.pokemonAtivo.nome} não tem energia para pagar o recuo (${Jogador.CUSTO_RECUO})!`);
    const quem = this.pokemonAtivo;
    this.trocarAtivoComBanco(iBanco);
    quem.energiasAnexadas.splice(0, Jogador.CUSTO_RECUO);
    this.recuouNesteTurno = true;
  }
  encerrarRodada() {
    this.energiaAnexadaNestaRodada = false; this.atacouNestaRodada = false; this.recuouNesteTurno = false;
    this.notificar(TipoEvento.FIM_DE_TURNO, `${this.nome} encerrou o turno.`);
  }

  indicesDeEvolucoesNaMao(alvo) {
    if (!alvo) return [];
    return this.mao.map((c, i) => (c instanceof CartaPokemon && !c.basico && c.evoluiDe.toLowerCase() === alvo.nome.toLowerCase()) ? i : -1).filter(i => i >= 0);
  }
  indiceDoPrimeiroBasicoNaMao() { return this.mao.findIndex(c => c instanceof CartaPokemon && c.basico); }
  emCampo() { return [this.pokemonAtivo, ...this.banco].filter(Boolean); }
  semPokemonEmCampo() { return !this.pokemonAtivo && !this.banco.length; }
}
