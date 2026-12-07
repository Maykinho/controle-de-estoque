// Controle de estoque — dados salvos no navegador (localStorage, como um banco local)
const CHAVE_PRODUTOS = "estoque_produtos";
const CHAVE_MOVIMENTOS = "estoque_movimentos";

let produtos = JSON.parse(localStorage.getItem(CHAVE_PRODUTOS) || "[]");
let movimentos = JSON.parse(localStorage.getItem(CHAVE_MOVIMENTOS) || "[]");
let soBaixo = false;

const brl = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function salvar() {
  localStorage.setItem(CHAVE_PRODUTOS, JSON.stringify(produtos));
  localStorage.setItem(CHAVE_MOVIMENTOS, JSON.stringify(movimentos));
}

function registrarMovimento(produtoId, tipo, quantidade, obs) {
  const produto = produtos.find((p) => p.id === produtoId);
  if (!produto) return;
  movimentos.unshift({
    data: new Date().toISOString(),
    produto: produto.nome,
    tipo,
    quantidade,
    saldo: produto.quantidade,
    obs: obs || "",
  });
}

function renderizar() {
  const busca = (document.getElementById("busca").value || "").toLowerCase();
  const corpo = document.getElementById("tabela-produtos");
  corpo.innerHTML = "";

  let lista = produtos.filter((p) =>
    (p.nome + " " + (p.categoria || "")).toLowerCase().includes(busca)
  );
  if (soBaixo) lista = lista.filter((p) => p.quantidade <= 5);

  lista.forEach((p) => {
    const tr = document.createElement("tr");
    const lucro = p.precoVenda - p.precoCompra;
    const selo = p.quantidade === 0
      ? ' <span class="badge bg-danger">ESGOTADO</span>'
      : p.quantidade <= 5
        ? ' <span class="badge bg-warning text-dark">ESTOQUE BAIXO</span>'
        : "";
    tr.innerHTML = `<td>${p.nome}${selo}<br><small class="text-muted">${p.categoria || ""}</small></td>
      <td>${p.quantidade}</td><td>${brl(p.precoCompra)}</td><td>${brl(p.precoVenda)}</td>
      <td>${brl(lucro)}</td><td></td>`;
    const td = tr.querySelector("td:last-child");
    const menos = document.createElement("button");
    menos.className = "btn btn-sm btn-outline-secondary me-1";
    menos.textContent = "−";
    menos.onclick = () => { if (p.quantidade > 0) { p.quantidade--; registrarMovimento(p.id, "saida", 1, "Ajuste −"); salvar(); renderizar(); } };
    const mais = document.createElement("button");
    mais.className = "btn btn-sm btn-outline-secondary me-1";
    mais.textContent = "+";
    mais.onclick = () => { p.quantidade++; registrarMovimento(p.id, "entrada", 1, "Ajuste +"); salvar(); renderizar(); };
    const excluir = document.createElement("button");
    excluir.className = "btn btn-sm btn-outline-danger";
    excluir.textContent = "Excluir";
    excluir.onclick = () => { if (confirm(`Excluir ${p.nome}?`)) { produtos = produtos.filter((x) => x.id !== p.id); salvar(); renderizar(); } };
    td.append(menos, mais, excluir);
    corpo.appendChild(tr);
  });

  document.getElementById("total-produtos").textContent = produtos.length;
  document.getElementById("total-itens").textContent = produtos.reduce((s, p) => s + p.quantidade, 0);
  document.getElementById("valor-compra").textContent = brl(produtos.reduce((s, p) => s + p.quantidade * p.precoCompra, 0));
  document.getElementById("valor-venda").textContent = brl(produtos.reduce((s, p) => s + p.quantidade * p.precoVenda, 0));

  const select = document.getElementById("mov-produto");
  select.innerHTML = produtos.map((p) => `<option value="${p.id}">${p.nome}</option>`).join("");

  const hist = document.getElementById("historico");
  hist.innerHTML = movimentos.length === 0
    ? '<li class="list-group-item text-muted">Nenhuma movimentação registrada ainda.</li>'
    : "";
  movimentos.slice(0, 50).forEach((m) => {
    const li = document.createElement("li");
    li.className = "list-group-item";
    li.textContent = `${new Date(m.data).toLocaleString("pt-BR")} — ${m.produto} — ${m.tipo} ${m.quantidade} — saldo: ${m.saldo}${m.obs ? " — " + m.obs : ""}`;
    hist.appendChild(li);
  });
}

document.getElementById("form-produto").addEventListener("submit", (e) => {
  e.preventDefault();
  const produto = {
    id: Date.now(),
    nome: document.getElementById("nome").value.trim(),
    categoria: document.getElementById("categoria").value.trim(),
    quantidade: Number(document.getElementById("quantidade").value),
    precoCompra: Number(document.getElementById("preco-compra").value),
    precoVenda: Number(document.getElementById("preco-venda").value),
  };
  produtos.push(produto);
  registrarMovimento(produto.id, "cadastro", produto.quantidade, "Cadastro inicial");
  salvar(); renderizar(); e.target.reset();
});

document.getElementById("form-movimento").addEventListener("submit", (e) => {
  e.preventDefault();
  const produto = produtos.find((p) => p.id === Number(document.getElementById("mov-produto").value));
  if (!produto) return;
  const tipo = document.getElementById("mov-tipo").value;
  const qtd = Number(document.getElementById("mov-quantidade").value);
  if (tipo === "saida" && qtd > produto.quantidade) { alert("Quantidade maior que o estoque."); return; }
  produto.quantidade += tipo === "entrada" ? qtd : -qtd;
  registrarMovimento(produto.id, tipo, qtd, document.getElementById("mov-obs").value.trim());
  salvar(); renderizar(); e.target.reset();
});

document.getElementById("busca").addEventListener("input", renderizar);
document.getElementById("filtro-baixo").addEventListener("click", (e) => {
  soBaixo = !soBaixo;
  e.target.classList.toggle("btn-secondary", soBaixo);
  renderizar();
});

document.getElementById("calc-calcular").addEventListener("click", () => {
  const compra = Number(document.getElementById("calc-compra").value);
  const margem = Number(document.getElementById("calc-margem").value);
  const out = document.getElementById("calc-resultado");
  if (!compra || margem >= 100) { out.textContent = "Informe um preço de compra e uma margem menor que 100%."; return; }
  const venda = compra / (1 - margem / 100);
  out.textContent = `Preço sugerido: ${brl(venda)} — lucro ${brl(venda - compra)} por unidade.`;
});

renderizar();
