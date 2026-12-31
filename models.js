const mongoose = require('mongoose');

const pedidoSchema = new mongoose.Schema({
  numero: { type: Number, index: true },
  cliente: { type: String, required: true },
  telefone: { type: String, required: true },
  endereco: { type: String, default: '' },
  pagamento: { type: String, default: '' },
  itens: { type: Array, required: true },
  total: { type: Number, required: true },
  status: { type: String, default: 'novo' },
  criadoEm: { type: Date, default: Date.now }
});

const contadorSchema = new mongoose.Schema({
  _id: String,
  seq: { type: Number, default: 0 }
});

const inscricaoSchema = new mongoose.Schema({
  endpoint: { type: String, unique: true },
  dados: Object
});

const Pedido = mongoose.model('Pedido', pedidoSchema);
const Contador = mongoose.model('Contador', contadorSchema);
const Inscricao = mongoose.model('Inscricao', inscricaoSchema);

async function proximoNumero() {
  const c = await Contador.findByIdAndUpdate(
    'pedidos',
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return c.seq;
}

module.exports = { Pedido, Inscricao, proximoNumero };
