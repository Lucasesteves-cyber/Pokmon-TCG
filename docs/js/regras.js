/*
 * Regras ajustáveis do jogo. Para deixar o jogo mais rápido, mais lento ou
 * mais difícil, mude os números aqui; o resto do código lê tudo daqui.
 */
const Regras = Object.freeze({
  LIMITE_BANCO: 5,          // Pokémon no Banco
  CUSTO_RECUO: 1,           // energias que o Ativo perde ao recuar
  TURNO_MINIMO: 2,          // a partir de qual turno da partida dá para atacar e evoluir
  LIMITE_BARALHO: 40,       // cartas de Pokémon por time
  TAMANHO_MAO_INICIAL: 6,
  QUANTIDADE_PREMIOS: 3,    // cartas de prêmio separadas do baralho (no Java eram 2 Troféus)
  VENCE_COM_PREMIOS: false, // true = pegar todos os prêmios encerra a partida (regra do Java); false = o jogo continua
  COPIAS_BASICO: 4,
  COPIAS_EVOLUCAO: 2,

  // Custo de energia do ataque, pelo dano: ataques fracos custam 1, os fortes custam 2.
  // [dano até, energias]. Acima do último valor, custa CUSTO_MAXIMO.
  FAIXAS_CUSTO: [[40, 1]],
  CUSTO_MAXIMO: 2,

  // Quem é super efetivo (dano dobrado) contra quem.
  // A base é o triângulo do Java (Água > Fogo > Planta > Água); os outros tipos
  // valem para os Pokémon do time customizado.
  FRAQUEZAS: {
    'Água':     ['Fogo', 'Pedra', 'Terra'],
    'Fogo':     ['Planta', 'Gelo', 'Inseto', 'Aço'],
    'Planta':   ['Água', 'Terra', 'Pedra'],
    'Elétrico': ['Água', 'Voador'],
    'Gelo':     ['Planta', 'Terra', 'Voador', 'Dragão'],
    'Lutador':  ['Normal', 'Gelo', 'Pedra', 'Sombrio', 'Aço'],
    'Veneno':   ['Planta', 'Fada'],
    'Terra':    ['Fogo', 'Elétrico', 'Veneno', 'Pedra', 'Aço'],
    'Voador':   ['Planta', 'Lutador', 'Inseto'],
    'Psíquico': ['Lutador', 'Veneno'],
    'Inseto':   ['Planta', 'Psíquico', 'Sombrio'],
    'Pedra':    ['Fogo', 'Gelo', 'Voador', 'Inseto'],
    'Fantasma': ['Psíquico', 'Fantasma'],
    'Dragão':   ['Dragão'],
    'Sombrio':  ['Psíquico', 'Fantasma'],
    'Aço':      ['Gelo', 'Pedra', 'Fada'],
    'Fada':     ['Lutador', 'Dragão', 'Sombrio']
  },

  // Cartas de Treinador que entram em todo baralho.
  CARTAS_TREINADOR: [['Poção', 4], ['Troca', 3], ['Evolução Rápida', 3], ['Cura Total', 3]]
});

/** Energias que um ataque com esse dano custa. */
function custoDeEnergia(dano) {
  for (const [ate, custo] of Regras.FAIXAS_CUSTO) if (dano <= ate) return custo;
  return Regras.CUSTO_MAXIMO;
}
