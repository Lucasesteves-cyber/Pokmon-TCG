/* Pacote servicos: acesso à PokeAPI (e o modo sem internet). */
const PokeApiCliente = {
  URL_BASE: 'https://pokeapi.co/api/v2/',
  ULTIMO_NUMERO_DEX: 721,
  TIPOS: { water:'Água', fire:'Fogo', grass:'Planta', electric:'Elétrico', psychic:'Psíquico', ice:'Gelo', dragon:'Dragão', dark:'Sombrio',
           fairy:'Fada', fighting:'Lutador', flying:'Voador', poison:'Veneno', ground:'Terra', rock:'Pedra', bug:'Inseto', ghost:'Fantasma', steel:'Aço' },
  cache: new Map(),
  disponivelPromise: null,
  capitalizar: t => t ? (t = t.replace(/-/g, ' '), t[0].toUpperCase() + t.slice(1)) : t,
  async baixar(url) {
    if (this.cache.has(url)) return this.cache.get(url);
    const ctrl = new AbortController(); const tempo = setTimeout(() => ctrl.abort(), 8000);
    let r;
    try { r = await fetch(url, { signal: ctrl.signal }); }
    catch { throw new PokeApiException('Não foi possível falar com a PokeAPI. Verifique sua conexão com a internet.'); }
    finally { clearTimeout(tempo); }
    if (r.status === 404) throw new PokeApiException('A PokeAPI não encontrou esse Pokémon.');
    if (!r.ok) throw new PokeApiException(`A PokeAPI respondeu com erro ${r.status}. Tente de novo em instantes.`);
    const json = await r.json(); this.cache.set(url, json); return json;
  },
  disponivel() {
    return this.disponivelPromise ||= this.baixar(this.URL_BASE + 'pokemon?limit=1').then(() => true, () => false);
  },
  async buscarNomes(offset, limite) {
    const j = await this.baixar(`${this.URL_BASE}pokemon?offset=${offset}&limit=${limite}`);
    return j.results.map((r, i) => ({ dex: offset + i + 1, nome: this.capitalizar(r.name) }));
  },
  async buscarPokemon(dex) {
    if (dex < 1 || dex > this.ULTIMO_NUMERO_DEX) throw new PokeApiException(`Número da Pokédex inválido: ${dex}.`);
    const [p, e] = await Promise.all([this.baixar(this.URL_BASE + 'pokemon/' + dex), this.baixar(this.URL_BASE + 'pokemon-species/' + dex)]);
    const stat = n => (p.stats.find(s => s.stat.name === n) || {}).base_stat || 0;
    const pre = e.evolves_from_species;
    return {
      nome: this.capitalizar(e.name || p.species.name), tipo: this.TIPOS[p.types[0].type.name] || 'Normal',
      hp: stat('hp'), dano: stat('attack'), dex,
      evoluiDe: pre ? this.capitalizar(pre.name) : null,
      dexPre: pre ? +pre.url.match(/\/(\d+)\/?$/)[1] : -1
    };
  },
  async buscarLinhaEvolutiva(dex) {
    const linha = [], vistos = new Set();
    let atual = dex;
    while (atual > 0 && !vistos.has(atual)) { vistos.add(atual); const p = await this.buscarPokemon(atual); linha.unshift(p); atual = p.dexPre; }
    return linha;
  }
};
// Versão sem internet: linhas evolutivas dos times prontos.
const POOL = Object.values(TIMES).flatMap(t => t.linhas.map(modeloDe));
function linhaOffline(nome) {
  const linha = []; let p = POOL.find(m => m.nome === nome);
  while (p) { linha.unshift(p); p = p.evoluiDe ? POOL.find(m => m.nome === p.evoluiDe) : null; }
  return linha;
}
