import { Fragment, useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { api, ApiError, salvarUsuario } from "../utils/api";
import type { Usuario } from "../utils/api";

type Perfil = "diretor" | "professor";

const perfis: { valor: Perfil; rotulo: string }[] = [
  { valor: "diretor", rotulo: "Diretor" },
  { valor: "professor", rotulo: "Professor" },
];

export default function Login() {
  const navigate = useNavigate();
  const [perfil, setPerfil] = useState<Perfil>("diretor");
  const [cpf, setCpf] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function entrar(e: FormEvent) {
    e.preventDefault();
    setErro("");
    if (cpf.length !== 11) {
      setErro("Informe os 11 dígitos do CPF, sem pontos nem traço.");
      return;
    }
    if (senha.length < 5) {
      setErro("A senha tem no mínimo 5 caracteres.");
      return;
    }
    setCarregando(true);
    try {
      const resposta = await api.post<{ message: string; usuario: Usuario }>(
        `/auth/login/${perfil}`,
        { cpf, senha },
      );
      salvarUsuario(resposta.usuario);
      navigate("/home", { replace: true });
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : "Não foi possível entrar.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <main className="min-vh-100 bg-primary bg-gradient d-flex align-items-center py-4">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-12 col-sm-10 col-md-7 col-lg-5 col-xl-4">
            <div className="card border-0 shadow-lg rounded-4">
              <form className="card-body p-4 p-md-5" onSubmit={entrar} noValidate>
                <div className="text-center mb-4">
                  <h1 className="h3 fw-bold mb-1">Sistema Escolar</h1>
                  <p className="text-secondary small mb-0">Entre com seu CPF e senha</p>
                </div>

                <div className="btn-group w-100 mb-3" role="group" aria-label="Perfil de acesso">
                  {perfis.map((p) => (
                    <Fragment key={p.valor}>
                      <input
                        type="radio"
                        className="btn-check"
                        name="perfil"
                        id={`perfil-${p.valor}`}
                        autoComplete="off"
                        checked={perfil === p.valor}
                        onChange={() => setPerfil(p.valor)}
                      />
                      <label className="btn btn-outline-primary" htmlFor={`perfil-${p.valor}`}>
                        {p.rotulo}
                      </label>
                    </Fragment>
                  ))}
                </div>

                <div className="mb-3">
                  <label htmlFor="cpf" className="form-label fw-semibold small">CPF</label>
                  <input
                    id="cpf"
                    className="form-control"
                    value={cpf}
                    onChange={(e) => setCpf(e.target.value.replace(/\D/g, "").slice(0, 11))}
                    inputMode="numeric"
                    autoComplete="username"
                    placeholder="Somente números"
                    maxLength={11}
                  />
                </div>

                <div className="mb-3">
                  <label htmlFor="senha" className="form-label fw-semibold small">Senha</label>
                  <div className="input-group">
                    <input
                      id="senha"
                      className="form-control"
                      type={mostrarSenha ? "text" : "password"}
                      value={senha}
                      onChange={(e) => setSenha(e.target.value)}
                      autoComplete="current-password"
                      maxLength={128}
                    />
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => setMostrarSenha((v) => !v)}
                      aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                    >
                      {mostrarSenha ? "Ocultar" : "Mostrar"}
                    </button>
                  </div>
                </div>

                {erro && (
                  <div className="alert alert-danger py-2 small" role="alert">
                    {erro}
                  </div>
                )}

                <button type="submit" className="btn btn-primary w-100 py-2 fw-semibold" disabled={carregando}>
                  {carregando ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                      Entrando...
                    </>
                  ) : (
                    "Entrar"
                  )}
                </button>

                <p className="text-secondary text-center small mt-3 mb-0">
                  Conta nova? Ela só funciona depois de aprovada por um diretor.
                </p>
              </form>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}