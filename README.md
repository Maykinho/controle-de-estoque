# Controle de Estoque — Mercadinho de bairro

Controle de estoque em HTML, CSS (Bootstrap 5) e JavaScript, com dados salvos no navegador (localStorage).

## O que faz
- Cadastrar produtos com nome, categoria, quantidade, preço de compra e preço de venda
- Mostrar lucro por unidade e margem
- Ajustar quantidade com botões +/−
- Registrar entrada e saída, com histórico de movimentações (data, quantidade e saldo)
- Alertar estoque baixo (5 ou menos) e esgotado
- Buscar produtos e filtrar só estoque baixo
- Calculadora de preço de venda: venda = compra ÷ (1 − margem)

## Banco de dados
Os dados ficam salvos no navegador, em localStorage, nas chaves `estoque_produtos` e `estoque_movimentos`. A versão completa do app, com banco de dados no servidor, está no Controle de Estoque do Muse.

## Como rodar
Abra o arquivo `index.html` no navegador.

## Tecnologias
HTML5, CSS3, Bootstrap 5, JavaScript
