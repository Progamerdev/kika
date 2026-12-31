const lista = document.getElementById('pedidos');
const json = { 'Content-Type': 'application/json' };

function el(tag, texto, pai) {
  const e = document.createElement(tag);
  e.textContent = texto;
  pai.appendChild(e);
  return e;
}

async function carregar() {
  if (document.activeElement.tagName === 'SELECT') return;
  const pedidos = await (await fetch('/api/admin/pedidos')).json();
  lista.innerHTML = '';
  pedidos.forEach(p => {
    const d = el('article', '', lista);
    el('h3', '#' + p.numero + ' ' + p.cliente + ' - R$ ' + p.total.toFixed(2), d);
    el('p', [p.telefone, p.endereco, p.pagamento, new Date(p.criadoEm).toLocaleString('pt-BR')].join(' | '), d);
    p.itens.forEach(i => el('p', i.nome + ' ' + i.tamanho + ' ' + i.camadas.join(' > '), d));
    const s = el('select', '', d);
    ['novo', 'preparando', 'pronto', 'entregue', 'cancelado'].forEach(v => el('option', v, s));
    s.value = p.status;
    s.onchange = () => {
      fetch('/api/admin/pedidos/' + p._id, { method: 'PATCH', headers: json, body: JSON.stringify({ status: s.value }) });
      s.blur();
    };
  });
}

document.getElementById('ativar').onclick = async () => {
  if (await Notification.requestPermission() !== 'granted') return alert('Permissão negada');
  await navigator.serviceWorker.register('/sw.js');
  const reg = await navigator.serviceWorker.ready;
  const { chave } = await (await fetch('/api/vapid-public-key')).json();
  const b64 = (chave + '='.repeat((4 - chave.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  const sub = await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: Uint8Array.from(atob(b64), c => c.charCodeAt(0))
  });
  await fetch('/api/admin/push/inscrever', { method: 'POST', headers: json, body: JSON.stringify(sub) });
  alert('Notificações ativadas!');
};

carregar();
setInterval(carregar, 10000);
