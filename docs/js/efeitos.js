/* Pacote efeitos: padrão Strategy. Cada carta de Treinador guarda a estratégia do seu efeito. */
const TipoAlvo = Object.freeze({ NENHUM: 'nenhum', POKEMON_EM_CAMPO: 'campo', POKEMON_NO_BANCO: 'banco', CARTA_EVOLUCAO_E_ALVO: 'evo' });

class EfeitoTreinador {          // "interface"
  get nome() { throw new Error('abstrato'); }
  get tipoAlvoNecessario() { return TipoAlvo.NENHUM; }
  get textoSelecaoAlvo() { return this.nome; }
  get descricao() { return ''; }
  aplicar(jogador, indiceNaMao, parametros) { throw new Error('abstrato'); }
}
class EfeitoPocao extends EfeitoTreinador {
  static CURA = 30;
  get nome() { return 'Poção'; }
  get tipoAlvoNecessario() { return TipoAlvo.POKEMON_EM_CAMPO; }
  get textoSelecaoAlvo() { return `Curar qual Pokémon? (Poção: +${EfeitoPocao.CURA} HP)`; }
  get descricao() { return `Cura ${EfeitoPocao.CURA} HP de um Pokémon seu em campo.`; }
  aplicar(j, i, p) {
    if (!p.alvo) throw new JogadaInvalidaException('Escolha um Pokémon válido em campo para curar!');
    p.alvo.curar(EfeitoPocao.CURA);
    j.mao.splice(i, 1);
    j.notificar(TipoEvento.TREINADOR, `${j.nome} usou Poção em ${p.alvo.nome} (${p.alvo.hpAtual}/${p.alvo.hpMaximo} HP).`);
  }
}
class EfeitoCuraTotal extends EfeitoTreinador {
  get nome() { return 'Cura Total'; }
  get tipoAlvoNecessario() { return TipoAlvo.POKEMON_EM_CAMPO; }
  get textoSelecaoAlvo() { return 'Curar qual Pokémon? (Cura Total: HP completo)'; }
  get descricao() { return 'Restaura todo o HP de um Pokémon seu em campo.'; }
  aplicar(j, i, p) {
    if (!p.alvo) throw new JogadaInvalidaException('Escolha um Pokémon válido em campo para curar!');
    p.alvo.curar(p.alvo.hpMaximo);
    j.mao.splice(i, 1);
    j.notificar(TipoEvento.TREINADOR, `${j.nome} usou Cura Total em ${p.alvo.nome}. HP cheio de novo!`);
  }
}
class EfeitoTroca extends EfeitoTreinador {
  get nome() { return 'Troca'; }
  get tipoAlvoNecessario() { return TipoAlvo.POKEMON_NO_BANCO; }
  get textoSelecaoAlvo() { return 'Trocar o Ativo por quem do Banco?'; }
  get descricao() { return 'Troca o seu Ativo por um Pokémon do Banco, sem gastar energia.'; }
  aplicar(j, i, p) {
    j.trocarAtivoComBanco(p.indiceBanco);
    j.mao.splice(i, 1);
    j.notificar(TipoEvento.TREINADOR, `${j.nome} usou Troca: recuo grátis, sem gastar energia.`);
  }
}
class EfeitoEvolucaoRapida extends EfeitoTreinador {
  get nome() { return 'Evolução Rápida'; }
  get tipoAlvoNecessario() { return TipoAlvo.CARTA_EVOLUCAO_E_ALVO; }
  get descricao() { return 'Evolui um Pokémon agora, sem esperar turno.'; }
  aplicar(j, i, p) {
    const carta = j.mao[i];
    j.executarEvolucao(p.indiceCartaEvolucao, p.alvo);
    j.mao.splice(j.mao.indexOf(carta), 1);
    j.notificar(TipoEvento.TREINADOR, `${j.nome} usou Evolução Rápida.`);
  }
}
class EfeitoNenhum extends EfeitoTreinador {   // Null Object
  get nome() { return 'Troféu'; }
  get descricao() { return 'Carta-prêmio. Não tem efeito para usar.'; }
  aplicar() { throw new JogadaInvalidaException('O Troféu é só uma carta-prêmio: ele não tem efeito para usar.'); }
}
const EfeitoTreinadorRegistro = {
  mapa: new Map([['Poção', new EfeitoPocao()], ['Cura Total', new EfeitoCuraTotal()], ['Troca', new EfeitoTroca()],
                 ['Evolução Rápida', new EfeitoEvolucaoRapida()], ['Troféu', new EfeitoNenhum()]]),
  resolver(nome) { return this.mapa.get(nome) || this.mapa.get('Troféu'); }
};
