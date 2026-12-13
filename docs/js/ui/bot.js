/*
 * IA do Bot. Cada jogada passa por tentarBot: se a regra recusar
 * (JogadaInvalidaException), ele só segue para a próxima ideia.
 * Ordem: Pokémon em campo, evoluções, cura, energia, recuo e ataque.
 */
async function turnoBot() {
  if (!jogo.ativo) return;
  const b = jogo.atual, o = jogo.adv;
  jogo.ocupado = true;
  const passo = async (fn, ms = 600) => { if (tentarBot(fn)) { render(); await sleep(ms); return true; } return false; };

  // 1. Garante um Ativo e enche o Banco com os Básicos da mão.
  if (!b.pokemonAtivo) {
    const i = b.indiceDoPrimeiroBasicoNaMao();
    if (i >= 0) await passo(() => b.colocarPokemonEmCampo(i, 0));
    else if (b.banco.length) await passo(() => b.promoverDoBanco(0));
  }
  while (b.indiceDoPrimeiroBasicoNaMao() !== -1 && b.banco.length < Jogador.LIMITE_BANCO)
    if (!await passo(() => b.colocarPokemonEmCampo(b.indiceDoPrimeiroBasicoNaMao(), 1), 450)) break;

  // 2. Evolui o que puder: Ativo primeiro, depois o Banco.
  for (const p of b.emCampo()) {
    const evos = b.indicesDeEvolucoesNaMao(p);
    if (evos.length) await passo(() => b.evoluir(evos[0], p, jogo.turno));
  }

  const ativo = b.pokemonAtivo;
  if (ativo) {
    // 3. Cura o Ativo se ele já perdeu bastante HP.
    if (ativo.hpMaximo - ativo.hpAtual >= 40) {
      const iCura = b.mao.findIndex(c => c instanceof CartaTreinador && (c.nome === 'Cura Total' || c.nome === 'Poção'));
      if (iCura >= 0) await passo(() => b.usarCartaTreinador(iCura, { alvo: ativo }));
    }
    // 4. Energia no Ativo até ele pagar o ataque; depois, prepara o mais forte do Banco.
    let destino = ativo;
    if (ativo.podePagarAtaque && b.banco.length) {
      const livres = b.banco.filter(p => p.energiasAnexadas.length < p.limiteEnergias);
      if (livres.length) destino = livres.reduce((x, y) => y.danoAtaque > x.danoAtaque ? y : x);
    }
    await passo(() => b.anexarEnergia(destino));
    // 5. Se o Ativo não consegue atacar e alguém do Banco consegue, recua.
    if (!b.pokemonAtivo.podePagarAtaque) {
      const i = b.banco.findIndex(p => p.podePagarAtaque);
      if (i >= 0) await passo(() => b.recuar(i));
    }
  }

  // 6. Ataca se der.
  if (b.pokemonAtivo && b.pokemonAtivo.podePagarAtaque && o.pokemonAtivo) {
    const alvo = o.pokemonAtivo, hp = alvo.hpAtual;
    if (tentarBot(() => b.atacar(o, jogo.turno))) {
      await animarAtaque(b, alvo, hp);
      jogo.ocupado = false;
      if (verificarVitoria(b, o)) return;
      b.encerrarRodada(); trocarTurno(); return;
    }
  }
  jogo.ocupado = false;
  b.encerrarRodada(); trocarTurno();
}
