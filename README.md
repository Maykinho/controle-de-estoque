# Controle de Estoque — site completo (Dia 7 do desafio)

Versão completa do Controle de Estoque para o mercadinho de bairro:

- **Front-end:** HTML + CSS + JavaScript + Bootstrap (mesma tela da versão anterior)
- **Back-end:** API REST em Python (somente biblioteca padrão, nada para instalar)
- **Banco de dados:** SQLite (`backend/estoque.db`, criado sozinho na primeira execução)

Funciona com quantidade, preço de compra e preço de venda por produto, calculadora
de margem (preço sugerido = compra ÷ (1 − margem)), entradas/saídas/ajustes com
saldo, e histórico completo de movimentações — tudo salvo no banco, não no navegador.

## Como rodar

```bash
python3 backend/server.py
```

Depois abra http://localhost:8791 no navegador.

## API

| Método | Rota | O que faz |
|---|---|---|
| GET | `/api/produtos?busca=...` | Lista produtos (com busca opcional) |
| POST | `/api/produtos` | Cadastra produto (registra o estoque inicial) |
| DELETE | `/api/produtos/<id>` | Exclui produto (registra no histórico) |
| POST | `/api/movimentos` | Entrada/saída: `{produtoId, tipo: "entrada"\|"saida", quantidade, obs}` |
| GET | `/api/movimentos` | Histórico (mais recentes primeiro) |
| GET | `/api/resumo` | Totais de produtos, itens, valor em compra e venda potencial |

Exemplo:

```bash
curl -X POST localhost:8791/api/produtos -H 'Content-Type: application/json' \
  -d '{"nome":"Arroz 5kg","categoria":"Mercearia","quantidade":20,"precoCompra":18,"precoVenda":24.9}'
```
