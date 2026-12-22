import { useMemo, useState } from "react";
import type { FormEvent, InputHTMLAttributes } from "react";
import Header from "../components/Header";
import { useCarregar } from "../hooks/useCarregar";
import { api, lerUsuario } from "../utils/api";
import { formatarCpf, formatarTelefone, mensagemErro, soDigitos } from "../utils/formatar";
import type { Pessoa } from "../types";

interface Aviso {
  tipo: "success" | "danger" | "warning";
  texto: string;
}

interface FormPessoa {
  nome: string;
  cpf: string;
  telefone: string;
  email: string;
  senha: string;
  rua: string;
  bairro: string;
  cidade: string;
}

const formVazio: FormPessoa = { nome: "", cpf: "", telefone: "", email: "", senha: "", rua: "", bairro: "", cidade: "" };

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

export default function Diretores() {
  const logado = lerUsuario();
  const lista = useCarregar<Pessoa[]>("/diretores", []);
  const [busca, setBusca] = useState("");
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [edicao, setEdicao] = useState<Pessoa | "novo" | null>(null);
  const [form, setForm] = useState<FormPessoa>(formVazio);
  const [senhaDe, setSenhaDe] = useState<Pessoa | null>(null);
  const [novaSenha, setNovaSenha] = useState("");
  const [exclusao, setExclusao] = useState<Pessoa | null>(null);
  const [alternando, setAlternando] = useState<number | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erroModal, setErroModal] = useState("");

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) return lista.dados;
    const digitos = termo.replace(/\D/g, "");
    return lista.dados.filter(
      (p) => p.nome.toLowerCase().includes(termo) || (digitos !== "" && p.cpf.includes(digitos)),
    );
  }, [lista.dados, busca]);

  function fecharModais() {
    setEdicao(null);
    setSenhaDe(null);
    setExclusao(null);
    setErroModal("");
  }

  function abrirNovo() {
    setForm(formVazio);
    setErroModal("");
    setEdicao("novo");
  }

  function abrirEdicao(p: Pessoa) {
    setForm({ nome: p.nome, cpf: p.cpf, telefone: p.telefone, email: p.email, senha: "", rua: p.rua, bairro: p.bairro, cidade: p.cidade });
    setErroModal("");
    setEdicao(p);
  }

  function alterar(campo: keyof FormPessoa, valor: string) {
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
    if (form.nome.trim().length < 5) return setErroModal("O nome precisa ter ao menos 5 caracteres.");
    if (form.cpf.length !== 11) return setErroModal("O CPF precisa ter 11 dígitos.");
    if (form.telefone.length !== 11) return setErroModal("O telefone precisa ter 11 dígitos (DDD + número).");
    const alvo = edicao;
    if (alvo === "novo" && form.senha.length < 5) return setErroModal("A senha precisa ter ao menos 5 caracteres.");
    const corpo = {
      nome: form.nome.trim(),
      cpf: form.cpf,
      telefone: form.telefone,
      email: form.email.trim(),
      endereco: { rua: form.rua.trim(), bairro: form.bairro.trim(), cidade: form.cidade.trim() },
    };
    executar(
      () =>
        alvo === "novo"
          ? api.post("/diretores", { ...corpo, senha: form.senha })
          : api.put(`/diretores/${alvo.id}`, corpo),
      alvo === "novo" ? "Diretor cadastrado. A conta fica inativa até ser ativada." : "Cadastro atualizado.",
    );
  }

  function trocarSenha(e: FormEvent) {
    e.preventDefault();
    if (!senhaDe) return;
    if (novaSenha.length < 5) return setErroModal("A senha precisa ter ao menos 5 caracteres.");
    const alvo = senhaDe;
    executar(() => api.patch(`/diretores/${alvo.id}/senha`, { senha: novaSenha }), "Senha alterada.");
  }

  function excluir() {
    if (!exclusao) return;
    const alvo = exclusao;
    executar(() => api.delete(`/diretores/${alvo.id}`), "Cadastro excluído.");
  }

  async function alternar(p: Pessoa) {
    const ativando = !p.ativo;
    setAlternando(p.id);
    try {
      await api.patch(`/auth/diretores/${ativando ? "ativar" : "inativar"}`, { cpf: p.cpf });
      lista.recarregar();
      setAviso({ tipo: "success", texto: ativando ? "Conta ativada." : "Conta inativada." });
    } catch (e) {
      setAviso({ tipo: "danger", texto: mensagemErro(e) });
    } finally {
      setAlternando(null);
    }
  }

  return (
    <div className="min-vh-100 bg-body-tertiary">
      <Header />
      <main className="container py-4">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
          <div>
            <h1 className="h3 fw-bold mb-0">Diretores</h1>
            <p className="text-secondary mb-0">Cadastro e gestão de diretores</p>
          </div>
          <button type="button" className="btn btn-primary" onClick={abrirNovo}>
            Novo diretor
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
              aria-label="Buscar diretor"
            />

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
            ) : filtrados.length === 0 ? (
              <div className="text-center text-secondary py-5">
                {busca ? "Nenhum resultado encontrado." : "Nenhum diretor cadastrado."}
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Nome</th>
                      <th>CPF</th>
                      <th>Contato</th>
                      <th>Cidade</th>
                      <th>Status</th>
                      <th className="text-end">Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtrados.map((p) => {
                      const proprio = p.id === logado?.id;
                      return (
                        <tr key={p.id}>
                          <td className="fw-semibold">{p.nome}</td>
                          <td>{formatarCpf(p.cpf)}</td>
                          <td>
                            <div>{formatarTelefone(p.telefone)}</div>
                            <div className="text-secondary small">{p.email}</div>
                          </td>
                          <td>{p.cidade}</td>
                          <td>
                            <span className={`badge ${p.ativo ? "text-bg-success" : "text-bg-secondary"}`}>
                              {p.ativo ? "Ativo" : "Inativo"}
                            </span>
                          </td>
                          <td className="text-end text-nowrap">
                            <div className="btn-group btn-group-sm">
                              <button type="button" className="btn btn-outline-primary" onClick={() => abrirEdicao(p)}>
                                Editar
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline-secondary"
                                onClick={() => {
                                  setNovaSenha("");
                                  setErroModal("");
                                  setSenhaDe(p);
                                }}
                              >
                                Senha
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline-warning"
                                disabled={alternando === p.id || (proprio && !!p.ativo)}
                                title={proprio ? "Você não pode inativar a própria conta" : undefined}
                                onClick={() => alternar(p)}
                              >
                                {p.ativo ? "Inativar" : "Ativar"}
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline-danger"
                                disabled={proprio}
                                title={proprio ? "Você não pode excluir a própria conta" : undefined}
                                onClick={() => {
                                  setErroModal("");
                                  setExclusao(p);
                                }}
                              >
                                Excluir
                              </button>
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
                  <h2 className="modal-title h5">{edicao === "novo" ? "Novo diretor" : "Editar diretor"}</h2>
                  <button type="button" className="btn-close" aria-label="Fechar" onClick={fecharModais} />
                </div>
                <div className="modal-body">
                  <form id="form-pessoa" className="row g-3" onSubmit={salvar} noValidate>
                    <Campo id="p-nome" rotulo="Nome completo" value={form.nome} onChange={(e) => alterar("nome", e.target.value)} />
                    <Campo
                      id="p-cpf"
                      rotulo="CPF"
                      coluna="col-md-6"
                      value={form.cpf}
                      inputMode="numeric"
                      placeholder="Somente números"
                      onChange={(e) => alterar("cpf", soDigitos(e.target.value, 11))}
                    />
                    <Campo
                      id="p-telefone"
                      rotulo="Telefone"
                      coluna="col-md-6"
                      value={form.telefone}
                      inputMode="numeric"
                      placeholder="DDD + número"
                      onChange={(e) => alterar("telefone", soDigitos(e.target.value, 11))}
                    />
                    <Campo id="p-email" rotulo="Email" type="email" value={form.email} onChange={(e) => alterar("email", e.target.value)} />
                    {edicao === "novo" && (
                      <Campo
                        id="p-senha"
                        rotulo="Senha inicial"
                        type="password"
                        autoComplete="new-password"
                        value={form.senha}
                        onChange={(e) => alterar("senha", e.target.value)}
                      />
                    )}
                    <Campo id="p-rua" rotulo="Rua" value={form.rua} onChange={(e) => alterar("rua", e.target.value)} />
                    <Campo id="p-bairro" rotulo="Bairro" coluna="col-md-6" value={form.bairro} onChange={(e) => alterar("bairro", e.target.value)} />
                    <Campo id="p-cidade" rotulo="Cidade" coluna="col-md-6" value={form.cidade} onChange={(e) => alterar("cidade", e.target.value)} />
                  </form>
                  {erroModal && <div className="alert alert-danger mt-3 mb-0 py-2 small">{erroModal}</div>}
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-outline-secondary" onClick={fecharModais} disabled={enviando}>
                    Cancelar
                  </button>
                  <button type="submit" form="form-pessoa" className="btn btn-primary" disabled={enviando}>
                    {enviando ? "Salvando..." : "Salvar"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {senhaDe && (
        <>
          <div className="modal-backdrop fade show" />
          <div className="modal fade show d-block" tabIndex={-1} role="dialog" aria-modal="true">
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content border-0 shadow">
                <div className="modal-header">
                  <h2 className="modal-title h5">Nova senha de {senhaDe.nome}</h2>
                  <button type="button" className="btn-close" aria-label="Fechar" onClick={fecharModais} />
                </div>
                <div className="modal-body">
                  <form id="form-senha" className="row g-3" onSubmit={trocarSenha} noValidate>
                    <Campo
                      id="nova-senha"
                      rotulo="Nova senha"
                      type="password"
                      autoComplete="new-password"
                      value={novaSenha}
                      onChange={(e) => setNovaSenha(e.target.value)}
                    />
                  </form>
                  {erroModal && <div className="alert alert-danger mt-3 mb-0 py-2 small">{erroModal}</div>}
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-outline-secondary" onClick={fecharModais} disabled={enviando}>
                    Cancelar
                  </button>
                  <button type="submit" form="form-senha" className="btn btn-primary" disabled={enviando}>
                    {enviando ? "Salvando..." : "Alterar senha"}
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
                  <h2 className="modal-title h5">Excluir diretor</h2>
                  <button type="button" className="btn-close" aria-label="Fechar" onClick={fecharModais} />
                </div>
                <div className="modal-body">
                  <p className="mb-0">
                    Excluir {exclusao.nome}? Essa ação não pode ser desfeita. Se houver registros vinculados, a exclusão
                    pode ser recusada; nesse caso, inative a conta.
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