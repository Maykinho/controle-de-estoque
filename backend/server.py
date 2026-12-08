#!/usr/bin/env python3
"""Controle de Estoque — back-end (API REST) + banco de dados SQLite.
Somente biblioteca padrão do Python 3: nenhum pacote para instalar.
Uso:  python3 backend/server.py   (porta 8791, ou env PORT)
"""
import json, os, sqlite3
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from datetime import datetime, timezone
from urllib.parse import urlparse, parse_qs

BASE = os.path.dirname(os.path.abspath(__file__))
DB = os.path.join(BASE, "estoque.db")
FRONT = os.path.join(os.path.dirname(BASE), "frontend")
PORT = int(os.environ.get("PORT", "8791"))

def conn():
    c = sqlite3.connect(DB); c.row_factory = sqlite3.Row
    c.execute("""CREATE TABLE IF NOT EXISTS produtos(
        id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL,
        categoria TEXT DEFAULT '', quantidade INTEGER NOT NULL DEFAULT 0,
        preco_compra REAL NOT NULL DEFAULT 0, preco_venda REAL NOT NULL DEFAULT 0)""")
    c.execute("""CREATE TABLE IF NOT EXISTS movimentos(
        id INTEGER PRIMARY KEY AUTOINCREMENT, data TEXT NOT NULL,
        produto_id INTEGER, produto TEXT NOT NULL, tipo TEXT NOT NULL,
        quantidade INTEGER NOT NULL, saldo INTEGER NOT NULL, obs TEXT DEFAULT '')""")
    return c

def prod(r):
    return {"id": r["id"], "nome": r["nome"], "categoria": r["categoria"],
            "quantidade": r["quantidade"], "precoCompra": r["preco_compra"], "precoVenda": r["preco_venda"]}

def mov(r):
    return {"id": r["id"], "data": r["data"], "produto": r["produto"], "tipo": r["tipo"],
            "quantidade": r["quantidade"], "saldo": r["saldo"], "obs": r["obs"]}

def registrar(c, pid, nome, tipo, qtd, saldo, obs=""):
    c.execute("INSERT INTO movimentos(data,produto_id,produto,tipo,quantidade,saldo,obs) VALUES(?,?,?,?,?,?,?)",
              (datetime.now(timezone.utc).isoformat(), pid, nome, tipo, qtd, saldo, obs))

class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def send_json(self, obj, code=200):
        body = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code); self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body)
    def body_json(self):
        n = int(self.headers.get("Content-Length", 0))
        return json.loads(self.rfile.read(n) or b"{}") if n else {}

    def do_GET(self):
        p = urlparse(self.path)
        if p.path == "/api/produtos":
            q = (parse_qs(p.query).get("busca", [""])[0]).lower()
            c = conn(); rows = c.execute("SELECT * FROM produtos ORDER BY nome").fetchall(); c.close()
            lista = [prod(r) for r in rows if q in (r["nome"] + " " + (r["categoria"] or "")).lower()]
            return self.send_json(lista)
        if p.path == "/api/movimentos":
            c = conn(); rows = c.execute("SELECT * FROM movimentos ORDER BY id DESC LIMIT 200").fetchall(); c.close()
            return self.send_json([mov(r) for r in rows])
        if p.path == "/api/resumo":
            c = conn(); rows = c.execute("SELECT * FROM produtos").fetchall(); c.close()
            return self.send_json({
                "totalProdutos": len(rows),
                "totalItens": sum(r["quantidade"] for r in rows),
                "valorCompra": round(sum(r["quantidade"] * r["preco_compra"] for r in rows), 2),
                "valorVenda": round(sum(r["quantidade"] * r["preco_venda"] for r in rows), 2)})
        # arquivos do front-end
        rel = "index.html" if p.path in ("/", "") else p.path.lstrip("/")
        fpath = os.path.normpath(os.path.join(FRONT, rel))
        if not fpath.startswith(FRONT) or not os.path.isfile(fpath):
            return self.send_json({"erro": "não encontrado"}, 404)
        ext = {".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript"}.get(os.path.splitext(fpath)[1], "application/octet-stream")
        data = open(fpath, "rb").read()
        self.send_response(200); self.send_header("Content-Type", ext)
        self.send_header("Content-Length", str(len(data))); self.end_headers(); self.wfile.write(data)

    def do_POST(self):
        p = urlparse(self.path); d = self.body_json(); c = conn()
        try:
            if p.path == "/api/produtos":
                nome = (d.get("nome") or "").strip()
                if not nome: return self.send_json({"erro": "nome obrigatório"}, 400)
                qtd = int(d.get("quantidade", 0))
                cur = c.execute("INSERT INTO produtos(nome,categoria,quantidade,preco_compra,preco_venda) VALUES(?,?,?,?,?)",
                                (nome, d.get("categoria", ""), qtd, float(d.get("precoCompra", 0)), float(d.get("precoVenda", 0))))
                registrar(c, cur.lastrowid, nome, "cadastro", qtd, qtd, "Cadastro inicial"); c.commit()
                r = c.execute("SELECT * FROM produtos WHERE id=?", (cur.lastrowid,)).fetchone()
                return self.send_json(prod(r), 201)
            if p.path == "/api/movimentos":
                pid = int(d.get("produtoId", 0)); tipo = d.get("tipo"); qtd = int(d.get("quantidade", 0))
                r = c.execute("SELECT * FROM produtos WHERE id=?", (pid,)).fetchone()
                if not r: return self.send_json({"erro": "produto não encontrado"}, 404)
                if tipo == "saida" and qtd > r["quantidade"]:
                    return self.send_json({"erro": "Quantidade maior que o estoque."}, 400)
                novo = r["quantidade"] + (qtd if tipo == "entrada" else -qtd)
                c.execute("UPDATE produtos SET quantidade=? WHERE id=?", (novo, pid))
                registrar(c, pid, r["nome"], tipo, qtd, novo, d.get("obs", "")); c.commit()
                r = c.execute("SELECT * FROM produtos WHERE id=?", (pid,)).fetchone()
                return self.send_json(prod(r))
            return self.send_json({"erro": "rota não encontrada"}, 404)
        except (ValueError, TypeError) as e:
            return self.send_json({"erro": str(e)}, 400)
        finally:
            c.close()

    def do_DELETE(self):
        p = urlparse(self.path)
        if p.path.startswith("/api/produtos/"):
            pid = int(p.path.split("/")[-1]); c = conn()
            r = c.execute("SELECT * FROM produtos WHERE id=?", (pid,)).fetchone()
            if not r: c.close(); return self.send_json({"erro": "não encontrado"}, 404)
            registrar(c, pid, r["nome"], "exclusao", r["quantidade"], 0, "Produto excluído")
            c.execute("DELETE FROM produtos WHERE id=?", (pid,)); c.commit(); c.close()
            return self.send_json({"ok": True})
        return self.send_json({"erro": "rota não encontrada"}, 404)

if __name__ == "__main__":
    conn().close()
    print(f"Controle de Estoque rodando em http://localhost:{PORT}  (banco: {DB})")
    ThreadingHTTPServer(("127.0.0.1", PORT), H).serve_forever()
