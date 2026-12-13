/* Pacote excecoes: as mesmas exceções da versão Java. */
class JogoException extends Error {}
class JogadaInvalidaException extends JogoException {}
class BaralhoVazioException extends JogoException {
  constructor(nome) { super(nome + ' não tem mais cartas para comprar!'); this.jogador = nome; }
}
class PokeApiException extends Error {}
