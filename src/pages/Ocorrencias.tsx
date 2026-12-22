import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import Header from "../components/Header";
import { useCarregar } from "../hooks/useCarregar";
import { api, lerUsuario } from "../utils/api";
import { formatarDataHora, mensagemErro } from "../utils/formatar";
import type { Aluno, Ocorrencia, TipoOcorrencia } from "../types";

interface Aviso {
  tipo: "success" | "danger" | "warning";
  texto: string;
}

interface FormOcorrencia {
  alunoId: string;
  tipo: TipoOcorrencia;
  titulo: string;
  descricao: string;
}

const TIPOS: { valor: TipoOcorrencia; rotulo: string; classe: string }[] = [
  { valor: "DISCIPLINAR", rotulo: "Disciplinar", classe: "text-bg-danger" },
  { valor: "PEDAGOGICA", rotulo: "Pedagógica", classe: "text-bg-info" },
  { valor: "POSITIVA", rotulo: "Positiva", classe: "text-bg-success" },
  { valor: "OUTRA", rotulo: "Outra", classe: "text-bg-secondary" },
];

const formVazio: FormOcorrencia = { alunoId: "", tipo: "DISCIPLINAR", titulo: "", descricao: "" };

export default function Ocorrencias() {
  const diretor = lerUsuario()?.perfil === "diretor";
  const alunos = useCarregar<Aluno[]>("/alunos", []);
  const [alunoFiltro, setAlunoFiltro] = useState("");
  const caminho = alunoFiltro ? `/ocorrencias/aluno/${alunoFiltro}` : diretor ? "/ocorrencias" : null;
  const lista = useCarregar<Ocorrencia[]>(caminho, []);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [edicao, setEdicao] = useState<Ocorrencia | "nova" | null>(null);
  const [form, setForm] = useState<FormOcorrencia>(formVazio);
  const [exclusao, setExclusao] = useState<Ocorrencia | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erroModal, setErroModal] = useState("");

  const alunoPorId = useMemo(() => new Map(alunos.dados.map((a) => [a.id, a] as const)), [alunos.dados]);
  const ordenadas = useMemo(
    () => [...lista.dados].sort((a, b) => b.data_ocorrencia.localeCompare(a.data_ocorrencia)),
    [lista.dados],
  );

  function fecharModais() {
    setEdicao(null);
    setExclusao(null);
    setErroModal("");
  }

  function abrirNova() {
    setForm({ ...formVazio, alunoId: alunoFiltro });
    setErroModal("");
    setEdicao("nova");
  }

  function abrirEdicao(o: Ocorrencia) {
    setForm({ alunoId: String(o.aluno_id), tipo: o.tipo, titulo: o.titulo, descricao: o.descricao });
    setErroModal("");
    setEdicao(o);
  }

  function alterar<K extends keyof FormOcorrencia>(campo: K, valor: FormOcorrencia[K]) {
    setForm((f) => ({ ...f, [campo]: valor }));
  }

  async function executar(acao: () => Promise<unknown>, sucesso: string) {
    setEnviando(true);
    setErroModal("");
    try {
      await acao();
      fecharModais();
      lista.recarregar();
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
    if (form.titulo.trim().length < 3) return setErroModal("O título precisa ter ao menos 3 caracteres.");
    if (form.descricao.trim().length < 5) return setErroModal("A descrição precisa ter ao menos 5 caracteres.");
    const alvo = edicao;
    if (alvo === "nova") {
      const aluno = alunoPorId.get(Number(form.alunoId));
      if (!aluno) return setErroModal("Selecione o aluno.");
      if (!aluno.id_turma) return setErroModal("Este aluno ainda não está em uma turma.");
      const turmaId = aluno.id_turma;
      executar(
        () =>
          api.post("/ocorrencias", {
            alunoId: aluno.id,
            turmaId,
            titulo: form.titulo.trim(),
            descricao: form.descricao.trim(),
            tipo: form.tipo,
          }),
        "Ocorrência registrada.",
      );
      return;
    }
    executar(
      () => api.put(`/ocorrencias/${alvo.id}`, { titulo: form.titulo.trim(), descricao: form.descricao.trim(), tipo: form.tipo }),
      "Ocorrência atualizada.",
    );
  }

  function excluir() {
    if (!exclusao) return;
    const alvo = exclusao;
    executar(() => api.delete(`/ocorrencias/${alvo.id}`), "Ocorrência excluída.");
  }

  return (
    <div className="min-vh-100 bg-body-tertiary">
      <Header />
      <main className="container py-4">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
          <div>
            <h1 className="h3 fw-bold mb-0">Ocorrências</h1>
            <p className="text-secondary mb-0">Registro de ocorrências escolares</p>
          </div>
          {!diretor && (
            <button type="button" className="btn btn-primary" onClick={abrirNova}>
              Nova ocorrência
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
            <div className="row mb-3">
              <div className="col-md-5">
                <label htmlFor="filtro-aluno" className="form-label small fw-semibold">
                  Aluno
                </label>
                <select
                  id="filtro-aluno"
                  className="form-select"
                  value={alunoFiltro}
                  onChange={(e) => setAlunoFiltro(e.target.value)}
                >
                  <option value="">{diretor ? "Todos os alunos" : "Selecione um aluno..."}</option>
                  {alunos.dados.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.nome}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {!caminho ? (
              <div className="text-center text-secondary py-5">Selecione um aluno para ver as ocorrências.</div>
            ) : lista.carregando ? (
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
            ) : ordenadas.length === 0 ? (
              <div className="text-center text-secondary py-5">Nenhuma ocorrência registrada.</div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Data</th>
                      <th>Aluno</th>
                      <th>Tipo</th>
                      <th>Título</th>
                      <th>Descrição</th>
                      <th className="text-end">Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ordenadas.map((o) => {
                      const tipo = TIPOS.find((t) => t.valor === o.tipo);
                      return (
                        <tr key={o.id}>
                          <td className="text-nowrap">{formatarDataHora(o.data_ocorrencia)}</td>
                          <td>{alunoPorId.get(o.aluno_id)?.nome ?? `Aluno #${o.aluno_id}`}</td>
                          <td>
                            <span className={`badge ${tipo?.classe ?? "text-bg-secondary"}`}>{tipo?.rotulo ?? o.tipo}</span>
                          </td>
                          <td className="fw-semibold">{o.titulo}</td>
                          <td className="small">{o.descricao}</td>
                          <td className="text-end text-nowrap">
                            <div className="btn-group btn-group-sm">
                              <button type="button" className="btn btn-outline-primary" onClick={() => abrirEdicao(o)}>
                                Editar
                              </button>
                              {diretor && (
                                <button
                                  type="button"
                                  className="btn btn-outline-danger"
                                  onClick={() => {
                                    setErroModal("");
                                    setExclusao(o);
                                  }}
                                >
                                  Excluir
                                </button>
                              )}
                            </div>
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

      {edicao && (
        <>
          <div className="modal-backdrop fade show" />
          <div className="modal fade show d-block" tabIndex={-1} role="dialog" aria-modal="true">
            <div className="modal-dialog modal-dialog-centered modal-dialog-scrollable modal-lg">
              <div className="modal-content border-0 shadow">
                <div className="modal-header">
                  <h2 className="modal-title h5">{edicao === "nova" ? "Nova ocorrência" : "Editar ocorrência"}</h2>
                  <button type="button" className="btn-close" aria-label="Fechar" onClick={fecharModais} />
                </div>
                <div className="modal-body">
                  <form id="form-ocorrencia" className="row g-3" onSubmit={salvar} noValidate>
                    <div className="col-md-7">
                      <label htmlFor="o-aluno" className="form-label small fw-semibold">
                        Aluno
                      </label>
                      <select
                        id="o-aluno"
                        className="form-select"
                        value={form.alunoId}
                        disabled={edicao !== "nova"}
                        onChange={(e) => alterar("alunoId", e.target.value)}
                      >
                        <option value="">Selecione...</option>
                        {alunos.dados.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.nome}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-md-5">
                      <label htmlFor="o-tipo" className="form-label small fw-semibold">
                        Tipo
                      </label>
                      <select
                        id="o-tipo"
                        className="form-select"
                        value={form.tipo}
                        onChange={(e) => alterar("tipo", e.target.value as TipoOcorrencia)}
                      >
                        {TIPOS.map((t) => (
                          <option key={t.valor} value={t.valor}>
                            {t.rotulo}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-12">
                      <label htmlFor="o-titulo" className="form-label small fw-semibold">
                        Título
                      </label>
                      <input
                        id="o-titulo"
                        className="form-control"
                        maxLength={150}
                        value={form.titulo}
                        onChange={(e) => alterar("titulo", e.target.value)}
                      />
                    </div>
                    <div className="col-12">
                      <label htmlFor="o-descricao" className="form-label small fw-semibold">
                        Descrição
                      </label>
                      <textarea
                        id="o-descricao"
                        className="form-control"
                        rows={5}
                        maxLength={2000}
                        value={form.descricao}
                        onChange={(e) => alterar("descricao", e.target.value)}
                      />
                    </div>
                  </form>
                  {erroModal && <div className="alert alert-danger mt-3 mb-0 py-2 small">{erroModal}</div>}
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-outline-secondary" onClick={fecharModais} disabled={enviando}>
                    Cancelar
                  </button>
                  <button type="submit" form="form-ocorrencia" className="btn btn-primary" disabled={enviando}>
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
                  <h2 className="modal-title h5">Excluir ocorrência</h2>
                  <button type="button" className="btn-close" aria-label="Fechar" onClick={fecharModais} />
                </div>
                <div className="modal-body">
                  <p className="mb-0">
                    Excluir a ocorrência "{exclusao.titulo}"? Ela é um registro oficial e a exclusão não pode ser desfeita.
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