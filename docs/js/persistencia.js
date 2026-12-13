/* Pacote persistencia: histórico de partidas salvo no navegador (localStorage). */
const HistoricoPartidas = {
  CHAVE: 'ptcg-historico-v1',
  carregar() { try { const a = JSON.parse(localStorage.getItem(this.CHAVE) || '[]'); return Array.isArray(a) ? a.filter(r => r && r.vencedor) : []; } catch { return []; } },
  registrar(r) { try { const a = this.carregar(); a.push(r); localStorage.setItem(this.CHAVE, JSON.stringify(a.slice(-300))); return true; } catch { return false; } },
  vitoriasPorJogador() {
    const m = new Map(); this.carregar().forEach(r => m.set(r.vencedor, (m.get(r.vencedor) || 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }
};
