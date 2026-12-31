const webpush = require('web-push');
const { Inscricao } = require('./models');

const ativo = process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY;
if (ativo) {
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || 'mailto:admin@example.com',
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );
}

async function avisarNovoPedido(pedido) {
  if (!ativo) return;
  const payload = JSON.stringify({
    titulo: 'Novo pedido #' + pedido.numero,
    corpo: pedido.cliente + ' - R$ ' + pedido.total.toFixed(2).replace('.', ','),
    url: '/admin/'
  });
  const inscricoes = await Inscricao.find();
  for (const i of inscricoes) {
    try {
      await webpush.sendNotification(i.dados, payload);
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) {
        await Inscricao.deleteOne({ endpoint: i.endpoint });
      }
    }
  }
}

module.exports = { avisarNovoPedido };
