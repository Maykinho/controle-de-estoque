// Controle de Estoque — front-end falando com o back-end (API REST + SQLite)
// Mesma tela da versão localStorage, mas tudo salvo no servidor/banco de dados.
let produtos = [], movimentos = [], soBaixo = false;
const brl = (v) => Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const api = async (path, opts) => {
  const r = await fetch(path, { headers: { "Content-Type": "application/json" }, ...opts });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.erro || "Erro na API");
  return d;
};

async function carregar() {
  produtos = await api("/api/produtos");
  movimentos = await api("/api/movimentos");
  renderizar();
}

function renderizar() {
  const busca = (document.getElementById("busca").value || "").toLowerCase();
  const corpo = document.getElementById("tabela-produtos");
  corpo.innerHTML = "";
  let lista = produtos.filter((p) => (p.nome + " " + (p.categoria || "")).toLowerCase().includes(busca));
  if (soBaixo) lista = lista.filter((p) => p.quantidade <= 5);
  lista.forEach((p) => {
    const tr = document.createElement("tr");
    const selo = p.quantidade === 0 ? ' <span class="badge bg-danger">ESGOTADO</span>'
      : p.quantidade <= 5 ? ' <span class="badge bg-warning text-dark">ESTOQUE BAIXO</span>' : "";
    tr.innerHTML = `<td>${p.nome}${selo}<br><small class="text-muted">${p.categoria || ""}</small></td>
      <td>${p.quantidade}</td><td>${brl(p.precoCompra)}</td><td>${brl(p.precoVenda)}</td>
      <td>${brl(p.precoVenda - p.precoCompra)}</td><td></td>`;
    const td = tr.querySelector("td:last-child");
    const mk = (txt, cls, fn) => { const b = document.createElement("button"); b.className = "btn btn-sm " + cls; b.textContent = txt; b.onclick = fn; return b; };
    td.append(
      mk("−", "btn-outline-secondary me-1", async () => { if (p.quantidade > 0) { await api("/api/movimentos", { method: "POST", body: JSON.stringify({ produtoId: p.id, tipo: "saida", quantidade: 1, obs: "Ajuste −" }) }); carregar(); } }),
      mk("+", "btn-outline-secondary me-1", async () => { await api("/api/movimentos", { method: "POST", body: JSON.stringify({ produtoId: p.id, tipo: "entrada", quantidade: 1, obs: "Ajuste +" }) }); carregar(); }),
      mk("Excluir", "btn-outline-danger", async () => { if (confirm(`Excluir ${p.nome}?`)) { await api(`/api/produtos/${p.id}`, { method: "DELETE" }); carregar(); } })
    );
    corpo.appendChild(tr);
  });
  document.getElementById("total-produtos").textContent = produtos.length;
  document.getElementById("total-itens").textContent = produtos.reduce((s, p) => s + p.quantidade, 0);
  document.getElementById("valor-compra").textContent = brl(produtos.reduce((s, p) => s + p.quantidade * p.precoCompra, 0));
  document.getElementById("valor-venda").textContent = brl(produtos.reduce((s, p) => s + p.quantidade * p.precoVenda, 0));
  document.getElementById("mov-produto").innerHTML = produtos.map((p) => `<option value="${p.id}">${p.nome}</option>`).join("");
  const hist = document.getElementById("historico");
  hist.innerHTML = movimentos.length === 0 ? '<li class="list-group-item text-muted">Nenhuma movimentação registrada ainda.</li>' : "";
  movimentos.slice(0, 50).forEach((m) => {
    const li = document.createElement("li"); li.className = "list-group-item";
    li.textContent = `${new Date(m.data).toLocaleString("pt-BR")} — ${m.produto} — ${m.tipo} ${m.quantidade} — saldo: ${m.saldo}${m.obs ? " — " + m.obs : ""}`;
    hist.appendChild(li);
  });
}

document.getElementById("form-produto").addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    await api("/api/produtos", { method: "POST", body: JSON.stringify({
      nome: document.getElementById("nome").value.trim(),
      categoria: document.getElementById("categoria").value.trim(),
      quantidade: Number(document.getElementById("quantidade").value),
      precoCompra: Number(document.getElementById("preco-compra").value),
      precoVenda: Number(document.getElementById("preco-venda").value),
    })});
    e.target.reset(); carregar();
  } catch (err) { alert(err.message); }
});

document.getElementById("form-movimento").addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    await api("/api/movimentos", { method: "POST", body: JSON.stringify({
      produtoId: Number(document.getElementById("mov-produto").value),
      tipo: document.getElementById("mov-tipo").value,
      quantidade: Number(document.getElementById("mov-quantidade").value),
      obs: document.getElementById("mov-obs").value.trim(),
    })});
    e.target.reset(); carregar();
  } catch (err) { alert(err.message); }
});

document.getElementById("busca").addEventListener("input", renderizar);
document.getElementById("filtro-baixo").addEventListener("click", (e) => {
  soBaixo = !soBaixo; e.target.classList.toggle("btn-secondary", soBaixo); renderizar();
});
document.getElementById("calc-calcular").addEventListener("click", () => {
  const compra = Number(document.getElementById("calc-compra").value);
  const margem = Number(document.getElementById("calc-margem").value);
  const out = document.getElementById("calc-resultado");
  if (!compra || margem >= 100) { out.textContent = "Informe um preço de compra e uma margem menor que 100%."; return; }
  const venda = compra / (1 - margem / 100);
  out.textContent = `Preço sugerido: ${brl(venda)} — lucro ${brl(venda - compra)} por unidade.`;
});

carregar().catch((e) => alert("Não consegui falar com o servidor: " + e.message + ". O back-end está rodando?"));
