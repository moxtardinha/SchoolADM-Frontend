import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import Header from "../components/Header";
import { useCarregar } from "../hooks/useCarregar";
import { api } from "../utils/api";
import { mensagemErro } from "../utils/formatar";
import type { Pessoa, Turma, Vinculo } from "../types";

interface Aviso {
  tipo: "success" | "danger" | "warning";
  texto: string;
}

export default function ProfessoresTurmas() {
  const vinculos = useCarregar<Vinculo[]>("/professores-turmas", []);
  const professores = useCarregar<Pessoa[]>("/professores", []);
  const turmas = useCarregar<Turma[]>("/turmas", []);
  const [professorId, setProfessorId] = useState("");
  const [turmaId, setTurmaId] = useState("");
  const [filtro, setFiltro] = useState("");
  const [adicionando, setAdicionando] = useState(false);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [exclusao, setExclusao] = useState<Vinculo | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erroModal, setErroModal] = useState("");

  const professorPorId = useMemo(() => new Map(professores.dados.map((p) => [p.id, p] as const)), [professores.dados]);
  const turmaPorId = useMemo(() => new Map(turmas.dados.map((t) => [t.id, t] as const)), [turmas.dados]);
  const visiveis = useMemo(
    () => (filtro ? vinculos.dados.filter((v) => v.turma_id === Number(filtro)) : vinculos.dados),
    [vinculos.dados, filtro],
  );

  const carregando = vinculos.carregando || professores.carregando || turmas.carregando;
  const erro = vinculos.erro || professores.erro || turmas.erro;

  function recarregarTudo() {
    vinculos.recarregar();
    professores.recarregar();
    turmas.recarregar();
  }

  async function vincular(e: FormEvent) {
    e.preventDefault();
    if (!professorId || !turmaId) {
      setAviso({ tipo: "warning", texto: "Selecione o professor e a turma." });
      return;
    }
    setAdicionando(true);
    try {
      await api.post("/professores-turmas", { professorId: Number(professorId), turmaId: Number(turmaId) });
      vinculos.recarregar();
      setAviso({ tipo: "success", texto: "Professor vinculado à turma." });
    } catch (e) {
      setAviso({ tipo: "danger", texto: mensagemErro(e) });
    } finally {
      setAdicionando(false);
    }
  }

  async function desvincular() {
    if (!exclusao) return;
    setEnviando(true);
    setErroModal("");
    try {
      await api.delete(`/professores-turmas/${exclusao.professor_id}/${exclusao.turma_id}`);
      setExclusao(null);
      vinculos.recarregar();
      setAviso({ tipo: "success", texto: "Vínculo removido." });
    } catch (e) {
      setErroModal(mensagemErro(e));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="min-vh-100 bg-body-tertiary">
      <Header />
      <main className="container py-4">
        <div className="mb-4">
          <h1 className="h3 fw-bold mb-0">Professores e turmas</h1>
          <p className="text-secondary mb-0">Vínculo de professores com as turmas em que lecionam</p>
        </div>

        {aviso && (
          <div className={`alert alert-${aviso.tipo} alert-dismissible`} role="alert">
            {aviso.texto}
            <button type="button" className="btn-close" aria-label="Fechar" onClick={() => setAviso(null)} />
          </div>
        )}

        <div className="card shadow-sm mb-4">
          <div className="card-body">
            <h2 className="h6 fw-semibold mb-3">Novo vínculo</h2>
            <form className="row g-3 align-items-end" onSubmit={vincular}>
              <div className="col-md-5">
                <label htmlFor="v-professor" className="form-label small fw-semibold">
                  Professor
                </label>
                <select
                  id="v-professor"
                  className="form-select"
                  value={professorId}
                  onChange={(e) => setProfessorId(e.target.value)}
                >
                  <option value="">Selecione...</option>
                  {professores.dados.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nome}
                      {p.ativo ? "" : " (inativo)"}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-md-5">
                <label htmlFor="v-turma" className="form-label small fw-semibold">
                  Turma
                </label>
                <select id="v-turma" className="form-select" value={turmaId} onChange={(e) => setTurmaId(e.target.value)}>
                  <option value="">Selecione...</option>
                  {turmas.dados.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nome} · {t.ano}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-md-2">
                <button type="submit" className="btn btn-primary w-100" disabled={adicionando}>
                  {adicionando ? "Vinculando..." : "Vincular"}
                </button>
              </div>
            </form>
          </div>
        </div>

        <div className="card shadow-sm">
          <div className="card-body">
            <div className="row mb-3">
              <div className="col-md-4">
                <label htmlFor="filtro-turma" className="form-label small fw-semibold">
                  Filtrar por turma
                </label>
                <select
                  id="filtro-turma"
                  className="form-select"
                  value={filtro}
                  onChange={(e) => setFiltro(e.target.value)}
                >
                  <option value="">Todas as turmas</option>
                  {turmas.dados.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nome} · {t.ano}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {carregando ? (
              <div className="text-center py-5">
                <div className="spinner-border text-primary" role="status">
                  <span className="visually-hidden">Carregando</span>
                </div>
              </div>
            ) : erro ? (
              <div className="alert alert-danger d-flex justify-content-between align-items-center mb-0" role="alert">
                <span>{erro}</span>
                <button type="button" className="btn btn-sm btn-outline-danger" onClick={recarregarTudo}>
                  Tentar de novo
                </button>
              </div>
            ) : visiveis.length === 0 ? (
              <div className="text-center text-secondary py-5">Nenhum vínculo encontrado.</div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Professor</th>
                      <th>Turma</th>
                      <th className="text-end">Ação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visiveis.map((v) => {
                      const professor = professorPorId.get(v.professor_id);
                      const turma = turmaPorId.get(v.turma_id);
                      return (
                        <tr key={`${v.professor_id}-${v.turma_id}`}>
                          <td className="fw-semibold">{professor?.nome ?? `Professor #${v.professor_id}`}</td>
                          <td>{turma ? `${turma.nome} · ${turma.ano}` : `Turma #${v.turma_id}`}</td>
                          <td className="text-end">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger"
                              onClick={() => {
                                setErroModal("");
                                setExclusao(v);
                              }}
                            >
                              Desvincular
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </main>

      {exclusao && (
        <>
          <div className="modal-backdrop fade show" />
          <div className="modal fade show d-block" tabIndex={-1} role="dialog" aria-modal="true">
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content border-0 shadow">
                <div className="modal-header">
                  <h2 className="modal-title h5">Desvincular professor</h2>
                  <button type="button" className="btn-close" aria-label="Fechar" onClick={() => setExclusao(null)} />
                </div>
                <div className="modal-body">
                  <p className="mb-0">
                    Remover {professorPorId.get(exclusao.professor_id)?.nome ?? "o professor"} desta turma?
                  </p>
                  {erroModal && <div className="alert alert-danger mt-3 mb-0 py-2 small">{erroModal}</div>}
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setExclusao(null)} disabled={enviando}>
                    Cancelar
                  </button>
                  <button type="button" className="btn btn-danger" onClick={desvincular} disabled={enviando}>
                    {enviando ? "Aguarde..." : "Desvincular"}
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