import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import Header from "../components/Header";
import { useCarregar } from "../hooks/useCarregar";
import { api, lerUsuario } from "../utils/api";
import { formatarData, hoje, mensagemErro } from "../utils/formatar";
import type { Aluno, Frequencia, StatusFrequencia, Turma } from "../types";

interface Aviso {
  tipo: "success" | "danger" | "warning";
  texto: string;
}

const STATUS: { valor: StatusFrequencia; rotulo: string; classe: string }[] = [
  { valor: "PRESENTE", rotulo: "Presente", classe: "text-bg-success" },
  { valor: "FALTA", rotulo: "Falta", classe: "text-bg-danger" },
  { valor: "JUSTIFICADA", rotulo: "Justificada", classe: "text-bg-warning" },
];

type Aba = "lancar" | "consultar";

function Carregando() {
  return (
    <div className="text-center py-5">
      <div className="spinner-border text-primary" role="status">
        <span className="visually-hidden">Carregando</span>
      </div>
    </div>
  );
}

function Lancar({
  alunos,
  turmas,
  onAviso,
}: {
  alunos: Aluno[];
  turmas: Turma[];
  onAviso: (aviso: Aviso) => void;
}) {
  const [turmaId, setTurmaId] = useState("");
  const [materiaId, setMateriaId] = useState("");
  const [data, setData] = useState(hoje());
  const [status, setStatus] = useState<Record<number, StatusFrequencia>>({});
  const [enviando, setEnviando] = useState(false);

  const daTurma = useMemo(() => alunos.filter((a) => a.id_turma === Number(turmaId)), [alunos, turmaId]);
  const statusDe = (id: number): StatusFrequencia => status[id] ?? "PRESENTE";

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const materia = Number(materiaId);
    if (!turmaId) return onAviso({ tipo: "warning", texto: "Selecione a turma." });
    if (!Number.isInteger(materia) || materia <= 0) return onAviso({ tipo: "warning", texto: "Informe o ID da matéria." });
    if (!data) return onAviso({ tipo: "warning", texto: "Informe a data da aula." });
    if (daTurma.length === 0) return onAviso({ tipo: "warning", texto: "Esta turma não tem alunos." });

    setEnviando(true);
    const resultados = await Promise.allSettled(
      daTurma.map((a) =>
        api.post("/frequencias", {
          alunoId: a.id,
          turmaId: Number(turmaId),
          materiaId: materia,
          dataAula: data,
          status: statusDe(a.id),
        }),
      ),
    );
    const falhas = resultados.flatMap((r, i) =>
      r.status === "rejected" ? [`${daTurma[i]?.nome ?? "Aluno"}: ${mensagemErro(r.reason)}`] : [],
    );
    setEnviando(false);
    if (falhas.length === 0) {
      onAviso({ tipo: "success", texto: `Frequência lançada para ${daTurma.length} aluno(s).` });
      setStatus({});
      return;
    }
    onAviso({
      tipo: "warning",
      texto: `${resultados.length - falhas.length} lançada(s), ${falhas.length} com erro. ${falhas.slice(0, 3).join(" | ")}`,
    });
  }

  return (
    <form onSubmit={enviar} noValidate>
      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <label htmlFor="f-turma" className="form-label small fw-semibold">
            Turma
          </label>
          <select
            id="f-turma"
            className="form-select"
            value={turmaId}
            onChange={(e) => {
              setTurmaId(e.target.value);
              setStatus({});
            }}
          >
            <option value="">Selecione...</option>
            {turmas.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nome} · {t.ano}
              </option>
            ))}
          </select>
        </div>
        <div className="col-md-4">
          <label htmlFor="f-materia" className="form-label small fw-semibold">
            ID da matéria
          </label>
          <input
            id="f-materia"
            className="form-control"
            type="number"
            min={1}
            value={materiaId}
            onChange={(e) => setMateriaId(e.target.value)}
          />
        </div>
        <div className="col-md-4">
          <label htmlFor="f-data" className="form-label small fw-semibold">
            Data da aula
          </label>
          <input
            id="f-data"
            className="form-control"
            type="date"
            max={hoje()}
            value={data}
            onChange={(e) => setData(e.target.value)}
          />
        </div>
      </div>

      {turmaId && daTurma.length === 0 && <div className="text-center text-secondary py-4">Nenhum aluno nesta turma.</div>}

      {daTurma.length > 0 && (
        <>
          <div className="d-flex justify-content-between align-items-center mb-2">
            <span className="text-secondary small">{daTurma.length} aluno(s)</span>
            <button type="button" className="btn btn-sm btn-outline-success" onClick={() => setStatus({})}>
              Marcar todos como presentes
            </button>
          </div>
          <div className="table-responsive mb-3">
            <table className="table align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>Aluno</th>
                  <th className="w-25">Situação</th>
                </tr>
              </thead>
              <tbody>
                {daTurma.map((a) => (
                  <tr key={a.id}>
                    <td className="fw-semibold">{a.nome}</td>
                    <td>
                      <select
                        className="form-select form-select-sm"
                        aria-label={`Situação de ${a.nome}`}
                        value={statusDe(a.id)}
                        onChange={(e) => setStatus((s) => ({ ...s, [a.id]: e.target.value as StatusFrequencia }))}
                      >
                        {STATUS.map((s) => (
                          <option key={s.valor} value={s.valor}>
                            {s.rotulo}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button type="submit" className="btn btn-primary" disabled={enviando}>
            {enviando ? "Lançando..." : "Lançar frequência"}
          </button>
        </>
      )}
    </form>
  );
}

function Consultar({
  alunos,
  diretor,
  onAviso,
}: {
  alunos: Aluno[];
  diretor: boolean;
  onAviso: (aviso: Aviso) => void;
}) {
  const [alunoId, setAlunoId] = useState("");
  const lista = useCarregar<Frequencia[]>(alunoId ? `/frequencias/aluno/${alunoId}` : null, []);
  const [salvando, setSalvando] = useState<number | null>(null);
  const [exclusao, setExclusao] = useState<Frequencia | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erroModal, setErroModal] = useState("");

  const ordenadas = useMemo(() => [...lista.dados].sort((a, b) => b.data_aula.localeCompare(a.data_aula)), [lista.dados]);
  const contagem = (s: StatusFrequencia) => lista.dados.filter((f) => f.status === s).length;

  async function alterar(f: Frequencia, novo: StatusFrequencia) {
    setSalvando(f.id);
    try {
      await api.put(`/frequencias/${f.id}`, { status: novo });
      lista.recarregar();
      onAviso({ tipo: "success", texto: "Frequência corrigida." });
    } catch (e) {
      onAviso({ tipo: "danger", texto: mensagemErro(e) });
    } finally {
      setSalvando(null);
    }
  }

  async function excluir() {
    if (!exclusao) return;
    setEnviando(true);
    setErroModal("");
    try {
      await api.delete(`/frequencias/${exclusao.id}`);
      setExclusao(null);
      lista.recarregar();
      onAviso({ tipo: "success", texto: "Registro excluído." });
    } catch (e) {
      setErroModal(mensagemErro(e));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <div className="row mb-3">
        <div className="col-md-5">
          <label htmlFor="c-aluno" className="form-label small fw-semibold">
            Aluno
          </label>
          <select id="c-aluno" className="form-select" value={alunoId} onChange={(e) => setAlunoId(e.target.value)}>
            <option value="">Selecione...</option>
            {alunos.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nome}
              </option>
            ))}
          </select>
        </div>
      </div>

      {!alunoId ? (
        <div className="text-center text-secondary py-5">Selecione um aluno para ver a frequência.</div>
      ) : lista.carregando ? (
        <Carregando />
      ) : lista.erro ? (
        <div className="alert alert-danger d-flex justify-content-between align-items-center mb-0" role="alert">
          <span>{lista.erro}</span>
          <button type="button" className="btn btn-sm btn-outline-danger" onClick={lista.recarregar}>
            Tentar de novo
          </button>
        </div>
      ) : ordenadas.length === 0 ? (
        <div className="text-center text-secondary py-5">Nenhuma frequência registrada para este aluno.</div>
      ) : (
        <>
          <div className="d-flex flex-wrap gap-2 mb-3">
            {STATUS.map((s) => (
              <span key={s.valor} className={`badge ${s.classe} fs-6`}>
                {s.rotulo}: {contagem(s.valor)}
              </span>
            ))}
          </div>
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>Data da aula</th>
                  <th>Matéria</th>
                  <th className="w-25">Situação</th>
                  {diretor && <th className="text-end">Ação</th>}
                </tr>
              </thead>
              <tbody>
                {ordenadas.map((f) => (
                  <tr key={f.id}>
                    <td>{formatarData(f.data_aula)}</td>
                    <td>#{f.materia_id}</td>
                    <td>
                      <select
                        className="form-select form-select-sm"
                        aria-label="Situação"
                        value={f.status}
                        disabled={salvando === f.id}
                        onChange={(e) => alterar(f, e.target.value as StatusFrequencia)}
                      >
                        {STATUS.map((s) => (
                          <option key={s.valor} value={s.valor}>
                            {s.rotulo}
                          </option>
                        ))}
                      </select>
                    </td>
                    {diretor && (
                      <td className="text-end">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => {
                            setErroModal("");
                            setExclusao(f);
                          }}
                        >
                          Excluir
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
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
                  <h2 className="modal-title h5">Excluir registro</h2>
                  <button type="button" className="btn-close" aria-label="Fechar" onClick={() => setExclusao(null)} />
                </div>
                <div className="modal-body">
                  <p className="mb-0">Excluir a frequência de {formatarData(exclusao.data_aula)}?</p>
                  {erroModal && <div className="alert alert-danger mt-3 mb-0 py-2 small">{erroModal}</div>}
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setExclusao(null)} disabled={enviando}>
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
    </>
  );
}

export default function Frequencias() {
  const diretor = lerUsuario()?.perfil === "diretor";
  const alunos = useCarregar<Aluno[]>("/alunos", []);
  const turmas = useCarregar<Turma[]>("/turmas", []);
  const [aba, setAba] = useState<Aba>("lancar");
  const [aviso, setAviso] = useState<Aviso | null>(null);

  const erro = alunos.erro || turmas.erro;

  return (
    <div className="min-vh-100 bg-body-tertiary">
      <Header />
      <main className="container py-4">
        <div className="mb-4">
          <h1 className="h3 fw-bold mb-0">Frequências</h1>
          <p className="text-secondary mb-0">Lançamento e correção de presença</p>
        </div>

        {aviso && (
          <div className={`alert alert-${aviso.tipo} alert-dismissible`} role="alert">
            {aviso.texto}
            <button type="button" className="btn-close" aria-label="Fechar" onClick={() => setAviso(null)} />
          </div>
        )}

        <div className="card shadow-sm">
          <div className="card-header bg-white">
            <ul className="nav nav-tabs card-header-tabs">
              {(["lancar", "consultar"] as Aba[]).map((a) => (
                <li key={a} className="nav-item">
                  <button
                    type="button"
                    className={`nav-link${aba === a ? " active" : ""}`}
                    aria-current={aba === a ? "page" : undefined}
                    onClick={() => setAba(a)}
                  >
                    {a === "lancar" ? "Lançar frequência" : "Consultar por aluno"}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="card-body">
            {alunos.carregando || turmas.carregando ? (
              <Carregando />
            ) : erro ? (
              <div className="alert alert-danger d-flex justify-content-between align-items-center mb-0" role="alert">
                <span>{erro}</span>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-danger"
                  onClick={() => {
                    alunos.recarregar();
                    turmas.recarregar();
                  }}
                >
                  Tentar de novo
                </button>
              </div>
            ) : aba === "lancar" ? (
              <Lancar alunos={alunos.dados} turmas={turmas.dados} onAviso={setAviso} />
            ) : (
              <Consultar alunos={alunos.dados} diretor={diretor} onAviso={setAviso} />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}