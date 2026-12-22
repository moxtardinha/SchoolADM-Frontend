
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  api,
  ApiError,
  lerUsuario,
  limparUsuario
} from "../utils/api";


interface Modulo {
  titulo: string;
  descricao: string;
  caminho: string;
  somenteDiretor?: boolean;
  categoria: string;
}

interface Resumo {
  alunos: number | null;
  turmas: number | null;
  pendentes: number | null;
}

const modulos: Modulo[] = [
  {
    titulo: "Alunos",
    descricao: "Cadastro, consulta e gerenciamento de alunos.",
    caminho: "/alunos",
    categoria: "Acadêmico"
  },
  {
    titulo: "Turmas",
    descricao: "Organização de turmas e anos letivos.",
    caminho: "/turmas",
    categoria: "Acadêmico"
  },
  {
    titulo: "Frequências",
    descricao: "Controle de presença e faltas dos alunos.",
    caminho: "/frequencias",
    categoria: "Acadêmico"
  },
  {
    titulo: "Ocorrências",
    descricao: "Acompanhamento de registros escolares.",
    caminho: "/ocorrencias",
    categoria: "Administrativo"
  },
  {
    titulo: "Professores",
    descricao: "Cadastro e gerenciamento de professores.",
    caminho: "/professores",
    somenteDiretor: true,
    categoria: "Gestão"
  },
  {
    titulo: "Diretores",
    descricao: "Gerenciamento de diretores da instituição.",
    caminho: "/diretores",
    somenteDiretor: true,
    categoria: "Gestão"
  },
  {
    titulo: "Professores e turmas",
    descricao: "Gerenciamento dos vínculos entre professores e turmas.",
    caminho: "/professores-turmas",
    somenteDiretor: true,
    categoria: "Gestão"
  },
  {
    titulo: "Aprovações",
    descricao: "Controle de ativação e aprovação de contas.",
    caminho: "/aprovacoes",
    somenteDiretor: true,
    categoria: "Gestão"
  }
];

async function contar(caminho: string): Promise<number | null> {
  try {
    const dados = await api.get<unknown>(caminho);
    return Array.isArray(dados) ? dados.length : null;
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) throw e;
    return null;
  }
}

function CartaoResumo({
  titulo,
  valor,
  descricao,
  destaque = false
}: {
  titulo: string;
  valor: number | null | undefined;
  descricao: string;
  destaque?: boolean;
}) {
  return (
    <div className="col-12 col-sm-6 col-xl-4">
      <div className={`card border-0 shadow-sm h-100 ${destaque ? "bg-warning-subtle" : ""}`}>
        <div className="card-body p-4">
          <div className="d-flex justify-content-between align-items-start">
            <span className="text-secondary fw-semibold small">
              {titulo}
            </span>

            <span className="badge text-bg-light border">
              Indicador
            </span>
          </div>

          <div className="display-5 fw-bold mt-3 mb-1">
            {valor === undefined ? (
              <span
                className="spinner-border spinner-border-sm text-secondary"
                aria-label="Carregando"
              />
            ) : (
              valor ?? "—"
            )}
          </div>

          <p className="text-secondary small mb-0">
            {descricao}
          </p>
        </div>
      </div>
    </div>
  );
}

function CartaoModulo({ modulo }: { modulo: Modulo }) {
  return (
    <div className="col-12 col-md-6 col-xl-4">
      <Link
        to={modulo.caminho}
        className="card border-0 shadow-sm h-100 text-decoration-none"
      >
        <div className="card-body p-4">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <span className="badge bg-primary-subtle text-primary">
              {modulo.categoria}
            </span>

            <span className="text-primary fs-5">→</span>
          </div>

          <h2 className="h5 fw-bold text-dark mb-2">
            {modulo.titulo}
          </h2>

          <p className="text-secondary small mb-0">
            {modulo.descricao}
          </p>
        </div>
      </Link>
    </div>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const [usuario] = useState(lerUsuario);
  const [resumo, setResumo] = useState<Resumo | null>(null);

  const diretor = usuario?.perfil === "diretor";

  useEffect(() => {
    if (!usuario) {
      navigate("/login", { replace: true });
      return;
    }

    let ativo = true;

    async function carregar() {
      try {
        const [
          alunos,
          turmas,
          pendProfessores,
          pendDiretores
        ] = await Promise.all([
          contar("/alunos"),
          contar("/turmas"),
          diretor
            ? contar("/auth/pendentes/professores")
            : Promise.resolve(null),
          diretor
            ? contar("/auth/pendentes/diretores")
            : Promise.resolve(null)
        ]);

        const pendencias = [
          pendProfessores,
          pendDiretores
        ].filter((v): v is number => v !== null);

        if (ativo) {
          setResumo({
            alunos,
            turmas,
            pendentes: diretor && pendencias.length
              ? pendencias.reduce((a, b) => a + b, 0)
              : null
          });
        }
      } catch (e) {
        // A API já trata a sessão expirada (401).
      }
    }

    carregar();

    return () => {
      ativo = false;
    };
  }, [usuario, diretor, navigate]);

  async function sair() {
    try {
      await api.post("/auth/logout");
    } catch {
      // Encerra a sessão local mesmo se a API estiver indisponível.
    } finally {
      limparUsuario();
      navigate("/login", { replace: true });
    }
  }

  if (!usuario) return null;

  const visiveis = modulos.filter(
    (m) => !m.somenteDiretor || diretor
  );

  const academicos = visiveis.filter(
    (m) => m.categoria === "Acadêmico"
  );

  const administrativos = visiveis.filter(
    (m) => m.categoria !== "Acadêmico"
  );

  return (
    <>

      <div className="min-vh-100 bg-body-tertiary">

        {/* Barra superior */}
        <nav className="navbar bg-white border-bottom">
          <div className="container">
            <Link
              to="/home"
              className="navbar-brand fw-bold text-dark"
            >
              Sistema Escolar
            </Link>

            <div className="d-flex align-items-center gap-3">
              <span className="badge rounded-pill text-bg-primary px-3 py-2">
                {diretor ? "Diretor" : "Professor"}
              </span>

              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={sair}
              >
                Sair
              </button>
            </div>
          </div>
        </nav>

        <main className="container py-4 py-lg-5">

          {/* Boas-vindas */}
          <section className="mb-5">
            <div className="card border-0 shadow-sm bg-primary text-white">
              <div className="card-body p-4 p-lg-5">
                <div className="row align-items-center">
                  <div className="col-lg-8">
                    <span className="badge bg-white text-primary mb-3">
                      PAINEL ADMINISTRATIVO
                    </span>

                    <h1 className="display-6 fw-bold mb-2">
                      Bem-vindo ao Sistema Escolar
                    </h1>

                    <p className="mb-0 opacity-75">
                      {diretor
                        ? "Acompanhe a instituição, gerencie equipes e controle as atividades escolares."
                        : "Acesse suas ferramentas e acompanhe as atividades acadêmicas."
                      }
                    </p>
                  </div>

                  <div className="col-lg-4 text-lg-end mt-4 mt-lg-0">
                    <span className="display-1 opacity-50">
                      ▦
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Indicadores */}
          <section className="mb-5">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div>
                <h2 className="h4 fw-bold mb-1">
                  Visão geral
                </h2>
                <p className="text-secondary small mb-0">
                  Indicadores gerais da instituição.
                </p>
              </div>
            </div>

            <div className="row g-3">
              <CartaoResumo
                titulo="Alunos cadastrados"
                valor={resumo === null ? undefined : resumo.alunos}
                descricao="Total de registros de alunos."
              />

              <CartaoResumo
                titulo="Turmas cadastradas"
                valor={resumo === null ? undefined : resumo.turmas}
                descricao="Total de turmas registradas."
              />

              {diretor && (
                <CartaoResumo
                  titulo="Aprovações pendentes"
                  valor={resumo === null ? undefined : resumo.pendentes}
                  descricao="Contas aguardando aprovação."
                  destaque={!!resumo?.pendentes}
                />
              )}
            </div>
          </section>

          {/* Atalhos */}
          <section className="mb-5">
            <h2 className="h4 fw-bold mb-3">
              Acesso rápido
            </h2>

            <div className="row g-3">
              <div className="col-12 col-md-6 col-lg-4">
                <Link
                  to="/frequencias"
                  className="card border-0 shadow-sm text-decoration-none h-100"
                >
                  <div className="card-body p-4">
                    <span className="badge bg-success-subtle text-success mb-3">
                      Acadêmico
                    </span>
                    <h3 className="h5 fw-bold text-dark">
                      Registrar frequência
                    </h3>
                    <p className="text-secondary small mb-0">
                      Acesse o controle de presença dos alunos.
                    </p>
                  </div>
                </Link>
              </div>

              <div className="col-12 col-md-6 col-lg-4">
                <Link
                  to="/ocorrencias"
                  className="card border-0 shadow-sm text-decoration-none h-100"
                >
                  <div className="card-body p-4">
                    <span className="badge bg-warning-subtle text-warning-emphasis mb-3">
                      Administrativo
                    </span>
                    <h3 className="h5 fw-bold text-dark">
                      Registrar ocorrência
                    </h3>
                    <p className="text-secondary small mb-0">
                      Consulte e registre ocorrências escolares.
                    </p>
                  </div>
                </Link>
              </div>

              {diretor && (
                <div className="col-12 col-md-6 col-lg-4">
                  <Link
                    to="/aprovacoes"
                    className="card border-0 shadow-sm text-decoration-none h-100"
                  >
                    <div className="card-body p-4">
                      <span className="badge bg-danger-subtle text-danger mb-3">
                        Gestão
                      </span>
                      <h3 className="h5 fw-bold text-dark">
                        Aprovar contas
                      </h3>
                      <p className="text-secondary small mb-0">
                        Gerencie as solicitações de acesso ao sistema.
                      </p>
                    </div>
                  </Link>
                </div>
              )}
            </div>
          </section>

          {/* Módulos acadêmicos */}
          <section className="mb-5">
            <div className="mb-3">
              <h2 className="h4 fw-bold mb-1">
                Área acadêmica
              </h2>
              <p className="text-secondary small mb-0">
                Ferramentas relacionadas à rotina escolar.
              </p>
            </div>

            <div className="row g-3">
              {academicos.map((m) => (
                <CartaoModulo key={m.caminho} modulo={m} />
              ))}
            </div>
          </section>

          {/* Módulos administrativos */}
          {administrativos.length > 0 && (
            <section className="mb-4">
              <div className="mb-3">
                <h2 className="h4 fw-bold mb-1">
                  Administração e gestão
                </h2>
                <p className="text-secondary small mb-0">
                  Gerenciamento de usuários e estrutura institucional.
                </p>
              </div>

              <div className="row g-3">
                {administrativos.map((m) => (
                  <CartaoModulo key={m.caminho} modulo={m} />
                ))}
              </div>
            </section>
          )}

          <footer className="border-top mt-5 pt-3 text-center">
            <p className="text-secondary small mb-0">
              Sistema Escolar · Painel de gerenciamento
            </p>
          </footer>

        </main>
      </div>
    </>
  );
}
