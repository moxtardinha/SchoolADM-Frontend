import { useState } from "react";
import type { FormEvent } from "react";
import Header from "../components/Header";
import { useCarregar } from "../hooks/useCarregar";
import { api, lerUsuario } from "../utils/api";
import { mensagemErro } from "../utils/formatar";
import type { Turma } from "../types";

interface Aviso {
  tipo: "success" | "danger" | "warning";
  texto: string;
}

export default function Turmas() {
  const diretor = lerUsuario()?.perfil === "diretor";
  const turmas = useCarregar<Turma[]>("/turmas", []);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [edicao, setEdicao] = useState<Turma | "nova" | null>(null);
  const [nome, setNome] = useState("");
  const [ano, setAno] = useState(String(new Date().getFullYear()));
  const [exclusao, setExclusao] = useState<Turma | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erroModal, setErroModal] = useState("");

  function fecharModais() {
    setEdicao(null);
    setExclusao(null);
    setErroModal("");
  }

  function abrirNova() {
    setNome("");
    setAno(String(new Date().getFullYear()));
    setErroModal("");
    setEdicao("nova");
  }

  function abrirEdicao(t: Turma) {
    setNome(t.nome);
    setAno(String(t.ano));
    setErroModal("");
    setEdicao(t);
  }

  async function executar(acao: () => Promise<unknown>, sucesso: string) {
    setEnviando(true);
    setErroModal("");
    try {
      await acao();
      fecharModais();
      turmas.recarregar();
      setAviso({ tipo: "success", texto: sucesso });
    } catch (e) {
      setErroModal(mensagemErro(e));
    } finally {
      setEnviando(false);
    }
  }

  function salvar(e: FormEvent) {
    e.preventDefault();
    if (!edicao) return;
    if (nome.trim().length < 2) return setErroModal("O nome precisa ter ao menos 2 caracteres.");
    if (!Number.isInteger(Number(ano))) return setErroModal("Informe um ano válido.");
    const corpo = { nome: nome.trim(), ano: Number(ano) };
    const alvo = edicao;
    executar(
      () => (alvo === "nova" ? api.post("/turmas", corpo) : api.put(`/turmas/${alvo.id}`, corpo)),
      alvo === "nova" ? "Turma criada." : "Turma atualizada.",
    );
  }

  function excluir() {
    if (!exclusao) return;
    const turma = exclusao;
    executar(() => api.delete(`/turmas/${turma.id}`), "Turma excluída.");
  }

  return (
    <div className="min-vh-100 bg-body-tertiary">
      <Header />
      <main className="container py-4">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
          <div>
            <h1 className="h3 fw-bold mb-0">Turmas</h1>
            <p className="text-secondary mb-0">Turmas e anos letivos</p>
          </div>
          {diretor && (
            <button type="button" className="btn btn-primary" onClick={abrirNova}>
              Nova turma
            </button>
          )}
        </div>

        {aviso && (
          <div className={`alert alert-${aviso.tipo} alert-dismissible`} role="alert">
            {aviso.texto}
            <button type="button" className="btn-close" aria-label="Fechar" onClick={() => setAviso(null)} />
          </div>
        )}

        <div className="card shadow-sm">
          <div className="card-body">
            {turmas.carregando ? (
              <div className="text-center py-5">
                <div className="spinner-border text-primary" role="status">
                  <span className="visually-hidden">Carregando</span>
                </div>
              </div>
            ) : turmas.erro ? (
              <div className="alert alert-danger d-flex justify-content-between align-items-center mb-0" role="alert">
                <span>{turmas.erro}</span>
                <button type="button" className="btn btn-sm btn-outline-danger" onClick={turmas.recarregar}>
                  Tentar de novo
                </button>
              </div>
            ) : turmas.dados.length === 0 ? (
              <div className="text-center text-secondary py-5">Nenhuma turma cadastrada.</div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Turma</th>
                      <th>Ano</th>
                      {diretor && <th className="text-end">Ações</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {turmas.dados.map((t) => (
                      <tr key={t.id}>
                        <td className="fw-semibold">{t.nome}</td>
                        <td>{t.ano}</td>
                        {diretor && (
                          <td className="text-end text-nowrap">
                            <div className="btn-group btn-group-sm">
                              <button type="button" className="btn btn-outline-primary" onClick={() => abrirEdicao(t)}>
                                Editar
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline-danger"
                                onClick={() => {
                                  setErroModal("");
                                  setExclusao(t);
                                }}
                              >
                                Excluir
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </main>

      {edicao && (
        <>
          <div className="modal-backdrop fade show" />
          <div className="modal fade show d-block" tabIndex={-1} role="dialog" aria-modal="true">
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content border-0 shadow">
                <div className="modal-header">
                  <h2 className="modal-title h5">{edicao === "nova" ? "Nova turma" : "Editar turma"}</h2>
                  <button type="button" className="btn-close" aria-label="Fechar" onClick={fecharModais} />
                </div>
                <div className="modal-body">
                  <form id="form-turma" className="row g-3" onSubmit={salvar} noValidate>
                    <div className="col-12">
                      <label htmlFor="nome-turma" className="form-label small fw-semibold">
                        Nome da turma
                      </label>
                      <input
                        id="nome-turma"
                        className="form-control"
                        value={nome}
                        maxLength={100}
                        onChange={(e) => setNome(e.target.value)}
                      />
                    </div>
                    <div className="col-12">
                      <label htmlFor="ano-turma" className="form-label small fw-semibold">
                        Ano
                      </label>
                      <input
                        id="ano-turma"
                        className="form-control"
                        type="number"
                        value={ano}
                        onChange={(e) => setAno(e.target.value)}
                      />
                    </div>
                  </form>
                  {erroModal && <div className="alert alert-danger mt-3 mb-0 py-2 small">{erroModal}</div>}
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-outline-secondary" onClick={fecharModais} disabled={enviando}>
                    Cancelar
                  </button>
                  <button type="submit" form="form-turma" className="btn btn-primary" disabled={enviando}>
                    {enviando ? "Salvando..." : "Salvar"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {exclusao && (
        <>
          <div className="modal-backdrop fade show" />
          <div className="modal fade show d-block" tabIndex={-1} role="dialog" aria-modal="true">
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content border-0 shadow">
                <div className="modal-header">
                  <h2 className="modal-title h5">Excluir turma</h2>
                  <button type="button" className="btn-close" aria-label="Fechar" onClick={fecharModais} />
                </div>
                <div className="modal-body">
                  <p className="mb-0">
                    Excluir a turma {exclusao.nome}? Se houver registros vinculados, a exclusão pode ser recusada.
                  </p>
                  {erroModal && <div className="alert alert-danger mt-3 mb-0 py-2 small">{erroModal}</div>}
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-outline-secondary" onClick={fecharModais} disabled={enviando}>
                    Cancelar
                  </button>
                  <button type="button" className="btn btn-danger" onClick={excluir} disabled={enviando}>
                    {enviando ? "Aguarde..." : "Excluir"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}