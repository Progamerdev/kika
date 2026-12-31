require('dotenv').config();
const express = require('express');
const path = require('path');
const mongoose = require('mongoose');
const catalogo = require('./catalogo');
const { Pedido, Inscricao, proximoNumero } = require('./models');
const { avisarNovoPedido } = require('./push');

const app = express();
app.use(express.json());

// ---------- autenticação simples do painel ----------
function auth(req, res, next) {
  const h = req.headers.authorization || '';
  const [tipo, cred] = h.split(' ');
  if (tipo === 'Basic' && cred) {
    const [u, ...resto] = Buffer.from(cred, 'base64').toString().split(':');
    const p = resto.join(':');
    if (u === process.env.ADMIN_USER && p === process.env.ADMIN_PASS) return next();
  }
  res.set('WWW-Authenticate', 'Basic realm="Painel Acai da Kika"');
  res.status(401).send('Acesso restrito');
}

// ---------- catálogo e chave pública ----------
app.get('/api/catalogo', (req, res) => res.json(catalogo));
app.get('/api/vapid-public-key', (req, res) =>
  res.json({ chave: process.env.VAPID_PUBLIC_KEY || '' })
);

// ---------- cálculo de preço no servidor ----------
function calcularItem(item) {
  const tam = catalogo.tamanhos.find(t => t.id === item.tamanho);
  if (!tam) throw new Error('Tamanho inválido');

  if (item.pronto) {
    const p = catalogo.prontos.find(x => x.id === item.pronto);
    if (!p || p.precos[item.tamanho] == null) throw new Error('Copo pronto inválido');
    return { tipo: 'pronto', nome: p.nome, tamanho: tam.nome, camadas: [], preco: p.precos[item.tamanho] };
  }

  const todos = [...catalogo.acompanhamentos, ...catalogo.frutas, ...catalogo.caldas];
  let preco = tam.preco;
  const camadas = [];
  for (const id of item.camadas || []) {
    const c = todos.find(x => x.id === id);
    if (!c) throw new Error('Ingrediente inválido');
    preco += c.preco;
    camadas.push(c.nome);
  }
  return { tipo: 'montado', nome: 'Açaí montado', tamanho: tam.nome, camadas, preco };
}

// ---------- criar pedido (cliente) ----------
app.post('/api/pedidos', async (req, res) => {
  try {
    const { cliente, telefone, endereco, pagamento, itens } = req.body;
    if (!cliente || !telefone || !Array.isArray(itens) || itens.length === 0) {
      return res.status(400).json({ erro: 'Preencha nome, telefone e pelo menos um item.' });
    }
    const calculados = itens.map(calcularItem);
    const total = calculados.reduce((s, i) => s + i.preco, 0);
    const pedido = await Pedido.create({
      numero: await proximoNumero(),
      cliente, telefone,
      endereco: endereco || '',
      pagamento: pagamento || '',
      itens: calculados,
      total
    });
    avisarNovoPedido(pedido).catch(console.error);
    res.json({ ok: true, numero: pedido.numero, total });
  } catch (e) {
    res.status(400).json({ erro: e.message });
  }
});

// ---------- rotas do painel ----------
app.get('/api/admin/pedidos', auth, async (req, res) => {
  const pedidos = await Pedido.find().sort({ criadoEm: -1 }).limit(200);
  res.json(pedidos);
});

app.patch('/api/admin/pedidos/:id', auth, async (req, res) => {
  const validos = ['novo', 'preparando', 'pronto', 'entregue', 'cancelado'];
  if (!validos.includes(req.body.status)) return res.status(400).json({ erro: 'Status inválido' });
  await Pedido.findByIdAndUpdate(req.params.id, { status: req.body.status });
  res.json({ ok: true });
});

app.post('/api/admin/push/inscrever', auth, async (req, res) => {
  const s = req.body;
  await Inscricao.findOneAndUpdate({ endpoint: s.endpoint }, { endpoint: s.endpoint, dados: s }, { upsert: true });
  res.json({ ok: true });
});

// ---------- arquivos estáticos ----------
app.use('/admin', auth, express.static(path.join(__dirname, 'public/admin')));
app.use(express.static(path.join(__dirname, 'public')));

// ---------- iniciar ----------
const porta = process.env.PORT || 3000;
mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('MongoDB conectado');
    app.listen(porta, () => console.log('Açaí da Kika no ar na porta ' + porta));
  })
  .catch(e => {
    console.error('Erro ao conectar no MongoDB:', e.message);
    process.exit(1);
  });
