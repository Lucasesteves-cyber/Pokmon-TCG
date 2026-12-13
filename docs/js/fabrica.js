/* Pacote fabrica: times prontos, regra de cópias e montagem do baralho. */
const { LIMITE_BARALHO, TAMANHO_MAO_INICIAL, QUANTIDADE_PREMIOS } = Regras;
// [nome, tipo, hp, dano, evoluiDe, cópias, nº Pokédex]
const TIMES = {
  agua: { nome: 'Água', cor: '#2f7fc8', desc: 'Squirtle, Froakie, Magikarp, Psyduck e Eevee.', linhas: [
    ['Froakie','Água',40,10,null,4,656],['Frogadier','Água',65,30,'Froakie',3,657],['Greninja','Água',90,60,'Frogadier',2,658],
    ['Magikarp','Água',30,5,null,4,129],['Gyarados','Água',130,80,'Magikarp',2,130],
    ['Squirtle','Água',50,15,null,4,7],['Wartortle','Água',80,35,'Squirtle',3,8],['Blastoise','Água',120,70,'Wartortle',4,9],
    ['Psyduck','Água',50,20,null,4,54],['Golduck','Água',90,55,'Psyduck',4,55],
    ['Eevee','Normal',55,15,null,4,133],['Vaporeon','Água',100,50,'Eevee',2,134]] },
  fogo: { nome: 'Fogo', cor: '#d9561f', desc: 'Charmander, Torchic, Chimchar, Growlithe e o lendário Entei.', linhas: [
    ['Charmander','Fogo',50,15,null,4,4],['Charmeleon','Fogo',75,35,'Charmander',3,5],['Charizard','Fogo',130,90,'Charmeleon',3,6],
    ['Growlithe','Fogo',55,20,null,4,58],['Arcanine','Fogo',120,75,'Growlithe',2,59],
    ['Torchic','Fogo',45,15,null,4,255],['Combusken','Fogo',70,35,'Torchic',4,256],['Blaziken','Fogo',125,85,'Combusken',3,257],
    ['Chimchar','Fogo',45,15,null,4,390],['Monferno','Fogo',70,35,'Chimchar',4,391],['Infernape','Fogo',115,80,'Monferno',3,392],
    ['Entei','Fogo',120,70,null,2,244]] },
  planta: { nome: 'Planta', cor: '#3f9a3c', desc: 'Bulbasaur, Chikorita, Treecko, Rowlet e o lendário Celebi.', linhas: [
    ['Bulbasaur','Planta',55,15,null,4,1],['Ivysaur','Planta',80,35,'Bulbasaur',3,2],['Venusaur','Planta',130,80,'Ivysaur',2,3],
    ['Chikorita','Planta',50,15,null,4,152],['Bayleef','Planta',75,32,'Chikorita',3,153],['Meganium','Planta',125,75,'Bayleef',2,154],
    ['Treecko','Planta',45,15,null,4,252],['Grovyle','Planta',70,33,'Treecko',3,253],['Sceptile','Planta',120,78,'Grovyle',3,254],
    ['Rowlet','Planta',45,10,null,4,722],['Dartrix','Planta',65,28,'Rowlet',4,723],['Decidueye','Planta',115,72,'Dartrix',2,724],
    ['Celebi','Planta',100,60,null,2,251]] }
};
const modeloDe = ([nome, tipo, hp, dano, evoluiDe, copias, dex]) => ({ nome, tipo, hp, dano, evoluiDe, copias, dex });
const composicaoDoTime = chave => TIMES[chave].linhas.map(modeloDe);

const CartaPokemonFactory = {
  HP_PADRAO: 50, DANO_PADRAO: 20,
  criar: m => new CartaPokemon(m.nome, m.tipo, m.hp > 0 ? m.hp : 50, m.dano > 0 ? m.dano : 20, m.evoluiDe || null, m.dex || -1)
};
const BaralhosPadrao = {
  adicionarComposicao(j, comp) { comp.forEach(m => { for (let k = 0; k < m.copias; k++) j.adicionarAoBaralho(CartaPokemonFactory.criar(m)); }); },
  adicionarCartasTreinador(j) {
    Regras.CARTAS_TREINADOR.forEach(([n, q]) => { for (let k = 0; k < q; k++) j.adicionarAoBaralho(new CartaTreinador(n)); });
  },
  /** Como no TCG oficial: os prêmios são as primeiras cartas do baralho já embaralhado, viradas para baixo. */
  separarPremios(j) { j.premios.push(...j.baralho.splice(0, QUANTIDADE_PREMIOS)); }
};
/** Regra de cópias (Regras.COPIAS_BASICO / COPIAS_EVOLUCAO), respeitando o limite do baralho. */
function adicionarLinha(comp, linha) {
  const adicionados = [];
  for (const p of linha) {
    const total = comp.reduce((s, m) => s + m.copias, 0);
    if (total >= LIMITE_BARALHO) break;
    if (comp.some(m => m.nome === p.nome)) continue;
    const q = Math.min(p.evoluiDe ? Regras.COPIAS_EVOLUCAO : Regras.COPIAS_BASICO, LIMITE_BARALHO - total);
    comp.push({ ...p, copias: q });
    adicionados.push(q + 'x ' + p.nome);
  }
  return adicionados;
}
