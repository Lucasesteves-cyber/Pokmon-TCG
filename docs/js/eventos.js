/* Pacote eventos: padrão Observer. O Jogador avisa os ouvintes a cada jogada. */
const TipoEvento = Object.freeze({
  COMPRA: 'compra', POKEMON_EM_CAMPO: 'campo', ENERGIA: 'energia', EVOLUCAO: 'evolucao',
  ATAQUE: 'ataque', NOCAUTE: 'nocaute', PREMIO: 'premio', TROCA_DE_ATIVO: 'troca',
  TREINADOR: 'treinador', FIM_DE_TURNO: 'fim', INFORMACAO: 'info'
});
class EventoJogo { constructor(tipo, mensagem) { this.tipo = tipo; this.mensagem = mensagem; } }
