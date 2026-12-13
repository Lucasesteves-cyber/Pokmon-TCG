/* Notificações, janelas de escolha e telas de aviso. */
function toast(msg, tipo = '') {
  const box = $('#toasts'), el = document.createElement('div');
  el.className = 'toast ' + tipo; el.textContent = msg; box.append(el);
  while (box.children.length > 2) box.firstChild.remove();
  setTimeout(() => { el.classList.add('sai'); setTimeout(() => el.remove(), 320); }, tipo === 'erro' ? 4200 : 3200);
}
let modalResolve = null;
function abrirModal(html) { const m = $('#modal'); m.innerHTML = `<div class="caixa" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false; (m.querySelector('[data-opc]:not([disabled])') || m.querySelector('button'))?.focus(); }
function fecharModal(v) { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; m.onclick = null; const r = modalResolve; modalResolve = null; r && r(v); }
function escolher({ titulo, texto = '', opcoes, cancelar = 'Cancelar' }) {
  return new Promise(res => {
    modalResolve = res;
    const deCartas = opcoes.some(o => o.carta);
    abrirModal(`<h2>${esc(titulo)}</h2>${texto ? `<p>${esc(texto)}</p>` : ''}
      <div class="${deCartas ? 'opc-cartas' : 'opc'}">${opcoes.map((o, i) => o.carta
        ? `<div class="opc-c">${cartaHTML(o.carta, { tam: 'm', attrs: `data-opc="${i}"`, off: o.off })}<span>${esc(o.rotulo || '')}</span></div>`
        : `<button class="btn${o.fraco ? ' fraco' : ''}" data-opc="${i}" ${o.off ? 'disabled' : ''}>${esc(o.rotulo)}${o.desc ? `<small>${esc(o.desc)}</small>` : ''}</button>`).join('')}</div>
      ${cancelar ? `<button class="btn fraco" data-opc="-1">${esc(cancelar)}</button>` : ''}`);
    $('#modal').onclick = e => {
      if (e.target.id === 'modal') { if (cancelar) fecharModal(null); return; }
      const b = e.target.closest('[data-opc]'); if (!b || b.disabled) return;
      const i = +b.dataset.opc; fecharModal(i < 0 ? null : opcoes[i].valor);
    };
  });
}
function mostrar(titulo, html) { return new Promise(res => { modalResolve = res; abrirModal(`<h2>${esc(titulo)}</h2>${html}<button class="btn fraco" data-opc="-1">Fechar</button>`); $('#modal').onclick = e => { if (e.target.id === 'modal' || e.target.closest('[data-opc]')) fecharModal(null); }; }); }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden) fecharModal(null); });

function capa({ titulo, texto, botao, azul }) {
  return new Promise(res => {
    const el = document.createElement('div');
    el.className = 'cobre' + (azul ? ' azul' : '');
    el.innerHTML = `<h2>${esc(titulo)}</h2>${texto ? `<p>${esc(texto)}</p>` : ''}<button class="btn">${esc(botao)}</button>`;
    document.body.append(el); el.querySelector('button').focus();
    el.querySelector('button').onclick = () => { el.remove(); res(); };
  });
}
