import * as THREE from 'three';

const $ = id => document.getElementById(id);
const reais = v => 'R$ ' + v.toFixed(2).replace('.', ',');
const cat = await (await fetch('/api/catalogo')).json();
const extras = [...cat.acompanhamentos, ...cat.frutas, ...cat.caldas];
let tamanho = '330', camadas = [], carrinho = [];

// cores só para o desenho dos copos prontos
const visual = {
  'banana-granola': ['#f9d65c', '#b07a35'],
  'morangotella': ['#e63946', '#4a2414'],
  'acai-tropical': ['#e63946', '#8ac926', '#f9d65c', '#fff3d6'],
  'rei-pacoca': ['#c8a26b', '#f3d58a'],
  'ninho-express': ['#fff3d6', '#f6ecd2']
};

// ---------- 3D ----------
const canvas = $('cena');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const cena = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
camera.position.set(0, 2.2, 8);
camera.lookAt(0, 0, 0);
cena.add(new THREE.HemisphereLight(0xffffff, 0x664455, 2.5));
const luz = new THREE.DirectionalLight(0xffffff, 1.5);
luz.position.set(3, 5, 4);
cena.add(luz);
const copo = new THREE.Group(), recheio = new THREE.Group();
copo.add(recheio);
cena.add(copo);

const ALT = 3, BASE = 0.8, TOPO = 1.2;
const raio = y => BASE + (TOPO - BASE) * (y / ALT);
copo.add(new THREE.Mesh(
  new THREE.CylinderGeometry(TOPO + 0.04, BASE + 0.04, ALT, 48, 1, true),
  new THREE.MeshStandardMaterial({ color: 0x9fc4d8, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false })
));
const borda = new THREE.Mesh(new THREE.TorusGeometry(TOPO + 0.05, 0.05, 8, 48), new THREE.MeshStandardMaterial({ color: 0xffffff }));
borda.rotation.x = Math.PI / 2;
borda.position.y = ALT / 2;
copo.add(borda);

function desenhar(cores) {
  recheio.children.forEach(m => { m.geometry.dispose(); m.material.dispose(); });
  recheio.clear();
  const lista = cores.flatMap(c => [c, '#3d0a35']);
  const h = Math.min(0.5, ALT / (lista.length || 1));
  lista.forEach((cor, i) => {
    const m = new THREE.Mesh(
      new THREE.CylinderGeometry(raio((i + 1) * h), raio(i * h), h, 48),
      new THREE.MeshStandardMaterial({ color: cor, roughness: 0.8 })
    );
    m.userData.y = -ALT / 2 + i * h + h / 2;
    m.position.y = m.userData.y + (i >= lista.length - 2 ? 2 : 0);
    recheio.add(m);
  });
}
const desenharMontado = () => desenhar(camadas.map(id => extras.find(e => e.id === id).cor));

renderer.setAnimationLoop(() => {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const alvo = tamanho === '500' ? 1 : 0.8;
  copo.scale.lerp(new THREE.Vector3(alvo, alvo, alvo), 0.12);
  copo.rotation.y += 0.005;
  recheio.children.forEach(m => m.position.y += (m.userData.y - m.position.y) * 0.15);
  renderer.render(cena, camera);
});

// ---------- tela ----------
function botao(pai, texto, acao) {
  const b = document.createElement('button');
  b.textContent = texto;
  b.onclick = () => acao(b);
  $(pai).appendChild(b);
  return b;
}

cat.tamanhos.forEach(t => {
  const b = botao('tamanhos', t.nome + ' ' + reais(t.preco), () => {
    tamanho = t.id;
    [...$('tamanhos').children].forEach(x => x.classList.toggle('ativo', x === b));
  });
  if (t.id === tamanho) b.classList.add('ativo');
});

extras.forEach(e => botao('extras', e.nome + (e.preco ? ' +' + reais(e.preco) : ''), () => {
  if (camadas.length >= 8) return alert('Máximo de 8 camadas');
  camadas.push(e.id);
  desenharMontado();
}));

$('desfazer').onclick = () => { camadas.pop(); desenharMontado(); };

$('add').onclick = () => {
  const t = cat.tamanhos.find(x => x.id === tamanho);
  const itens = camadas.map(id => extras.find(e => e.id === id));
  carrinho.push({
    tamanho, camadas: [...camadas],
    texto: 'Açaí ' + t.nome + ': ' + (itens.map(i => i.nome).join(', ') || 'puro'),
    preco: t.preco + itens.reduce((s, i) => s + i.preco, 0)
  });
  camadas = [];
  desenharMontado();
  atualizar();
};

cat.prontos.forEach(p => Object.entries(p.precos).forEach(([tam, preco]) =>
  botao('prontos', p.nome + ' ' + tam + 'ml ' + reais(preco), () => {
    tamanho = tam;
    desenhar(visual[p.id]);
    carrinho.push({ tamanho: tam, pronto: p.id, texto: p.nome + ' ' + tam + 'ml', preco });
    atualizar();
  })
));

function atualizar() {
  $('carrinho').innerHTML = '';
  carrinho.forEach((item, i) => {
    const li = document.createElement('li');
    li.textContent = item.texto + ' - ' + reais(item.preco) + ' ';
    const x = document.createElement('button');
    x.textContent = 'Remover';
    x.onclick = () => { carrinho.splice(i, 1); atualizar(); };
    li.appendChild(x);
    $('carrinho').appendChild(li);
  });
  $('total').textContent = 'Total: ' + reais(carrinho.reduce((s, i) => s + i.preco, 0));
}
atualizar();

$('enviar').onclick = async () => {
  $('enviar').disabled = true;
  try {
    const r = await fetch('/api/pedidos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cliente: $('cliente').value, telefone: $('telefone').value,
        endereco: $('endereco').value, pagamento: $('pagamento').value, itens: carrinho
      })
    });
    const d = await r.json();
    if (!r.ok) throw new Error(d.erro);
    alert('Pedido #' + d.numero + ' enviado! Total ' + reais(d.total));
    carrinho = [];
    atualizar();
  } catch (e) {
    alert(e.message);
  }
  $('enviar').disabled = false;
};
