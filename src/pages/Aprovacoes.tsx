import { useState } from "react";
import Header from "../components/Header";
import { useCarregar } from "../hooks/useCarregar";
import { api } from "../utils/api";
import { formatarCpf, formatarDataHora, mensagemErro } from "../utils/formatar";
import type { Pendente } from "../types";

interface Aviso {
  tipo: "success" | "danger" | "warning";
  texto: string;
}

function Pendentes({
  tipo,
  titulo,
  onAviso,
}: {
  tipo: "professores" | "diretores";
  titulo: string;
  onAviso: (aviso: Aviso) => void;
}) {
  const lista = useCarregar<Pendente[]>(`/auth/pendentes/${tipo}`, []);
  const [ativandoCpf, setAtivandoCpf] = useState<string | null>(null);

  async function ativar(p: Pendente) {
    setAtivandoCpf(p.cpf);
    try {
      await api.patch(`/auth/${tipo}/ativar`, { cpf: p.cpf });
      lista.recarregar();
      onAviso({ tipo: "success", texto: `${p.nome} foi ativado(a).` });
    } catch (e) {
      onAviso({ tipo: "danger", texto: mensagemErro(e) });
    } finally {
      setAtivandoCpf(null);
    }
  }

  return (
    <div className="card shadow-sm mb-4">
      <div className="card-header bg-white d-flex justify-content-between align-items-center">
        <h2 className="h5 mb-0">{titulo}</h2>
        {!lista.carregando && !lista.erro && <span className="badge text-bg-warning">{lista.dados.length}</span>}
      </div>
      <div className="card-body">
        {lista.carregando ? (
          <div className="text-center py-5">
            <div className="spinner-border text-primary" role="status">
              <span className="visually-hidden">Carregando</span>
            </div>
          </div>
        ) : lista.erro ? (
          <div className="alert alert-danger d-flex justify-content-between align-items-center mb-0" role="alert">
            <span>{lista.erro}</span>
            <button type="button" className="btn btn-sm btn-outline-danger" onClick={lista.recarregar}>
              Tentar de novo
            </button>
          </div>
        ) : lista.dados.length === 0 ? (
          <div className="text-center text-secondary py-4">Nenhuma conta aguardando ativação.</div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>Nome</th>
                  <th>CPF</th>
                  <th>Cadastro</th>
                  <th className="text-end">Ação</th>
                </tr>
              </thead>
              <tbody>
                {lista.dados.map((p) => (
                  <tr key={p.id}>
                    <td className="fw-semibold">{p.nome}</td>
                    <td>{formatarCpf(p.cpf)}</td>
                    <td>{formatarDataHora(p.cadastradoem ?? p.cadastradoEm)}</td>
                    <td className="text-end">
                      <button
                        type="button"
                        className="btn btn-sm btn-success"
                        disabled={ativandoCpf === p.cpf}
                        onClick={() => ativar(p)}
                      >
                        {ativandoCpf === p.cpf ? "Ativando..." : "Ativar"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Aprovacoes() {
  const [aviso, setAviso] = useState<Aviso | null>(null);

  return (
    <div className="min-vh-100 bg-body-tertiary">
      <Header />
      <main className="container py-4">
        <div className="mb-4">
          <h1 className="h3 fw-bold mb-0">Aprovações</h1>
          <p className="text-secondary mb-0">Contas inativas, novas ou desativadas, aguardando ativação</p>
        </div>

        {aviso && (
          <div className={`alert alert-${aviso.tipo} alert-dismissible`} role="alert">
            {aviso.texto}
            <button type="button" className="btn-close" aria-label="Fechar" onClick={() => setAviso(null)} />
          </div>
        )}

        <Pendentes tipo="professores" titulo="Professores" onAviso={setAviso} />
        <Pendentes tipo="diretores" titulo="Diretores" onAviso={setAviso} />
      </main>
    </div>
  );
}