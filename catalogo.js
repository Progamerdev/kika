module.exports = {
  tamanhos: [
    { id: '330', nome: '330ml', preco: 13 },
    { id: '500', nome: '500ml', preco: 16 }
  ],
  acompanhamentos: [
    { id: 'pacoca', nome: 'Paçoca', preco: 0, cor: '#c8a26b' },
    { id: 'leite-po', nome: 'Leite em pó', preco: 0, cor: '#f6ecd2' },
    { id: 'confete', nome: 'Confete', preco: 0, cor: '#ff6f91' },
    { id: 'bis', nome: 'Bis', preco: 0, cor: '#5a3a22' }
  ],
  frutas: [
    { id: 'morango', nome: 'Morango', preco: 0, cor: '#e63946' },
    { id: 'banana', nome: 'Banana', preco: 0, cor: '#f9d65c' },
    { id: 'kiwi', nome: 'Kiwi', preco: 0, cor: '#8ac926' }
  ],
  caldas: [
    { id: 'leite-condensado', nome: 'Leite condensado', preco: 0, cor: '#fff3d6' },
    { id: 'calda-morango', nome: 'Calda de morango', preco: 0, cor: '#d62856' },
    { id: 'chocolate', nome: 'Chocolate', preco: 0, cor: '#3b1f14' }
  ],
  prontos: [
    { id: 'banana-granola', nome: 'Banana com Granola', precos: { '330': 12, '500': 14 } },
    { id: 'morangotella', nome: 'Morangotella', descricao: 'Açaí com morango e Nutella', precos: { '330': 14, '500': 17 } },
    { id: 'acai-tropical', nome: 'Açaí Tropical', descricao: 'Morango, kiwi e banana com leite condensado e leite em pó', precos: { '330': 14, '500': 16 } },
    { id: 'rei-pacoca', nome: 'Rei Paçoca', precos: { '500': 16 } },
    { id: 'ninho-express', nome: 'Ninho Express', precos: { '500': 16 } }
  ]
};
