import { useMemo, useState } from "react";
import type { FormEvent, InputHTMLAttributes } from "react";
import Header from "../components/Header";
import { useCarregar } from "../hooks/useCarregar";
import { api, lerUsuario } from "../utils/api";
import { formatarCpf, formatarData, formatarTelefone, hoje, mensagemErro, soDigitos } from "../utils/formatar";
import type { Aluno, Turma } from "../types";

interface Aviso {
  tipo: "success" | "danger" | "warning";
  texto: string;
}

interface FormAluno {
  nome: string;
  cpf: string;
  telefone: string;
  email: string;
  dataNascimento: string;
  rua: string;
  bairro: string;
  cidade: string;
}

const formVazio: FormAluno = {
  nome: "",
  cpf: "",
  telefone: "",
  email: "",
  dataNascimento: "",
  rua: "",
  bairro: "",
  cidade: "",
};

function Campo({
  id,
  rotulo,
  coluna = "col-12",
  ...resto
}: { id: string; rotulo: string; coluna?: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={coluna}>
      <label htmlFor={id} className="form-label small fw-semibold">
        {rotulo}
      </label>
      <input id={id} className="form-control" {...resto} />
    </div>
  );
}

export default function Alunos() {
  const diretor = lerUsuario()?.perfil === "diretor";
  const alunos = useCarregar<Aluno[]>("/alunos", []);
  const turmas = useCarregar<Turma[]>("/turmas", []);
  const [busca, setBusca] = useState("");
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [edicao, setEdicao] = useState<Aluno | "novo" | null>(null);
  const [form, setForm] = useState<FormAluno>(formVazio);
  const [turmaDe, setTurmaDe] = useState<Aluno | null>(null);
  const [turmaId, setTurmaId] = useState("");
  const [exclusao, setExclusao] = useState<Aluno | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erroModal, setErroModal] = useState("");

  const turmaPorId = useMemo(() => new Map(turmas.dados.map((t) => [t.id, t] as const)), [turmas.dados]);

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) return alunos.dados;
    const digitos = termo.replace(/\D/g, "");
    return alunos.dados.filter(
      (a) => a.nome.toLowerCase().includes(termo) || (digitos !== "" && a.cpf.includes(digitos)),
    );
  }, [alunos.dados, busca]);

  function fecharModais() {
    setEdicao(null);
    setTurmaDe(null);
    setExclusao(null);
    setErroModal("");
  }

  function abrirNovo() {
    setForm(formVazio);
    setErroModal("");
    setEdicao("novo");
  }

  function abrirEdicao(a: Aluno) {
    setForm({
      nome: a.nome,
      cpf: a.cpf,
      telefone: a.telefone,
      email: a.email,
      dataNascimento: a.data_nascimento.slice(0, 10),
      rua: a.rua,
      bairro: a.bairro,
      cidade: a.cidade,
    });
    setErroModal("");
    setEdicao(a);
  }

  function abrirTurma(a: Aluno) {
    setTurmaId(a.id_turma ? String(a.id_turma) : "");
    setErroModal("");
    setTurmaDe(a);
  }

  function alterar(campo: keyof FormAluno, valor: string) {
    setForm((f) => ({ ...f, [campo]: valor }));
  }

  async function executar(acao: () => Promise<unknown>, sucesso: string) {
    setEnviando(true);
    setErroModal("");
    try {
      await acao();
      fecharModais();
      alunos.recarregar();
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
    if (form.nome.trim().length < 5) return setErroModal("O nome precisa ter ao menos 5 caracteres.");
    if (form.cpf.length !== 11) return setErroModal("O CPF precisa ter 11 dígitos.");
    if (form.telefone.length !== 11) return setErroModal("O telefone precisa ter 11 dígitos (DDD + número).");
    if (!form.dataNascimento) return setErroModal("Informe a data de nascimento.");
    const corpo = {
      nome: form.nome.trim(),
      cpf: form.cpf,
      telefone: form.telefone,
      email: form.email.trim(),
      dataNascimento: form.dataNascimento,
      endereco: { rua: form.rua.trim(), bairro: form.bairro.trim(), cidade: form.cidade.trim() },
    };
    const alvo = edicao;
    executar(
      () => (alvo === "novo" ? api.post("/alunos", corpo) : api.put(`/alunos/${alvo.id}`, corpo)),
      alvo === "novo" ? "Aluno cadastrado." : "Aluno atualizado.",
    );
  }

  function atribuir(e: FormEvent) {
    e.preventDefault();
    if (!turmaDe) return;
    if (!turmaId) return setErroModal("Selecione uma turma.");
    const aluno = turmaDe;
    executar(() => api.patch(`/alunos/turma?id=${aluno.id}&idTurma=${turmaId}`), "Turma atribuída.");
  }

  function excluir() {
    if (!exclusao) return;
    const aluno = exclusao;
    executar(() => api.delete(`/alunos/${aluno.id}`), "Aluno excluído.");
  }

  return (
    <div className="min-vh-100 bg-body-tertiary">
      <Header />
      <main className="container py-4">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
          <div>
            <h1 className="h3 fw-bold mb-0">Alunos</h1>
            <p className="text-secondary mb-0">Cadastro, turma e consulta de alunos</p>
          </div>
          <button type="button" className="btn btn-primary" onClick={abrirNovo}>
            Novo aluno
          </button>
        </div>

        {aviso && (
          <div className={`alert alert-${aviso.tipo} alert-dismissible`} role="alert">
            {aviso.texto}
            <button type="button" className="btn-close" aria-label="Fechar" onClick={() => setAviso(null)} />
          </div>
        )}

        <div className="card shadow-sm">
          <div className="card-body">
            <input
              className="form-control mb-3"
              placeholder="Buscar por nome ou CPF"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              aria-label="Buscar aluno"
            />

            {alunos.carregando ? (
              <div className="text-center py-5">
                <div className="spinner-border text-primary" role="status">
                  <span className="visually-hidden">Carregando</span>
                </div>
              </div>
            ) : alunos.erro ? (
              <div className="alert alert-danger d-flex justify-content-between align-items-center mb-0" role="alert">
                <span>{alunos.erro}</span>
                <button type="button" className="btn btn-sm btn-outline-danger" onClick={alunos.recarregar}>
                  Tentar de novo
                </button>
              </div>
            ) : filtrados.length === 0 ? (
              <div className="text-center text-secondary py-5">
                {busca ? "Nenhum aluno encontrado." : "Nenhum aluno cadastrado."}
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Nome</th>
                      <th>CPF</th>
                      <th>Nascimento</th>
                      <th>Turma</th>
                      <th>Contato</th>
                      <th className="text-end">Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtrados.map((a) => {
                      const turma = a.id_turma ? turmaPorId.get(a.id_turma) : undefined;
                      return (
                        <tr key={a.id}>
                          <td className="fw-semibold">{a.nome}</td>
                          <td>{formatarCpf(a.cpf)}</td>
                          <td>{formatarData(a.data_nascimento)}</td>
                          <td>
                            {turma ? (
                              <span className="badge text-bg-primary">
                                {turma.nome} · {turma.ano}
                              </span>
                            ) : (
                              <span className="badge text-bg-secondary">Sem turma</span>
                            )}
                          </td>
                          <td>
                            <div>{formatarTelefone(a.telefone)}</div>
                            <div className="text-secondary small">{a.email}</div>
                          </td>
                          <td className="text-end text-nowrap">
                            <div className="btn-group btn-group-sm">
                              <button type="button" className="btn btn-outline-primary" onClick={() => abrirEdicao(a)}>
                                Editar
                              </button>
                              <button type="button" className="btn btn-outline-secondary" onClick={() => abrirTurma(a)}>
                                Turma
                              </button>
                              {diretor && (
                                <button
                                  type="button"
                                  className="btn btn-outline-danger"
                                  onClick={() => {
                                    setErroModal("");
                                    setExclusao(a);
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
                  <h2 className="modal-title h5">{edicao === "novo" ? "Novo aluno" : "Editar aluno"}</h2>
                  <button type="button" className="btn-close" aria-label="Fechar" onClick={fecharModais} />
                </div>
                <div className="modal-body">
                  <form id="form-aluno" className="row g-3" onSubmit={salvar} noValidate>
                    <Campo id="nome" rotulo="Nome completo" value={form.nome} onChange={(e) => alterar("nome", e.target.value)} />
                    <Campo
                      id="cpf"
                      rotulo="CPF"
                      coluna="col-md-6"
                      value={form.cpf}
                      inputMode="numeric"
                      placeholder="Somente números"
                      onChange={(e) => alterar("cpf", soDigitos(e.target.value, 11))}
                    />
                    <Campo
                      id="telefone"
                      rotulo="Telefone"
                      coluna="col-md-6"
                      value={form.telefone}
                      inputMode="numeric"
                      placeholder="DDD + número"
                      onChange={(e) => alterar("telefone", soDigitos(e.target.value, 11))}
                    />
                    <Campo id="email" rotulo="Email" type="email" value={form.email} onChange={(e) => alterar("email", e.target.value)} />
                    <Campo
                      id="nascimento"
                      rotulo="Data de nascimento"
                      coluna="col-md-6"
                      type="date"
                      max={hoje()}
                      value={form.dataNascimento}
                      onChange={(e) => alterar("dataNascimento", e.target.value)}
                    />
                    <Campo id="rua" rotulo="Rua" value={form.rua} onChange={(e) => alterar("rua", e.target.value)} />
                    <Campo id="bairro" rotulo="Bairro" coluna="col-md-6" value={form.bairro} onChange={(e) => alterar("bairro", e.target.value)} />
                    <Campo id="cidade" rotulo="Cidade" coluna="col-md-6" value={form.cidade} onChange={(e) => alterar("cidade", e.target.value)} />
                  </form>
                  {erroModal && <div className="alert alert-danger mt-3 mb-0 py-2 small">{erroModal}</div>}
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-outline-secondary" onClick={fecharModais} disabled={enviando}>
                    Cancelar
                  </button>
                  <button type="submit" form="form-aluno" className="btn btn-primary" disabled={enviando}>
                    {enviando ? "Salvando..." : "Salvar"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {turmaDe && (
        <>
          <div className="modal-backdrop fade show" />
          <div className="modal fade show d-block" tabIndex={-1} role="dialog" aria-modal="true">
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content border-0 shadow">
                <div className="modal-header">
                  <h2 className="modal-title h5">Turma de {turmaDe.nome}</h2>
                  <button type="button" className="btn-close" aria-label="Fechar" onClick={fecharModais} />
                </div>
                <div className="modal-body">
                  <form id="form-turma-aluno" onSubmit={atribuir}>
                    <label htmlFor="turma" className="form-label small fw-semibold">
                      Turma
                    </label>
                    <select id="turma" className="form-select" value={turmaId} onChange={(e) => setTurmaId(e.target.value)}>
                      <option value="">Selecione...</option>
                      {turmas.dados.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.nome} · {t.ano}
                        </option>
                      ))}
                    </select>
                  </form>
                  {erroModal && <div className="alert alert-danger mt-3 mb-0 py-2 small">{erroModal}</div>}
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-outline-secondary" onClick={fecharModais} disabled={enviando}>
                    Cancelar
                  </button>
                  <button type="submit" form="form-turma-aluno" className="btn btn-primary" disabled={enviando}>
                    {enviando ? "Salvando..." : "Atribuir"}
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
                  <h2 className="modal-title h5">Excluir aluno</h2>
                  <button type="button" className="btn-close" aria-label="Fechar" onClick={fecharModais} />
                </div>
                <div className="modal-body">
                  <p className="mb-0">Excluir {exclusao.nome}? Essa ação não pode ser desfeita.</p>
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