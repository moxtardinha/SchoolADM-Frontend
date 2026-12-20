import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, ApiError, lerUsuario, limparUsuario } from "../utils/api";
import Header from "./Header";
interface Modulo {
  titulo: string;
  descricao: string;
  caminho: string;
  somenteDiretor?: boolean;
}

interface Resumo {
  alunos: number | null;
  turmas: number | null;
  pendentes: number | null;
}

const modulos: Modulo[] = [
  { titulo: "Alunos", descricao: "Cadastro, turma e consulta de alunos", caminho: "/alunos" },
  { titulo: "Turmas", descricao: "Turmas e anos letivos", caminho: "/turmas" },
  { titulo: "Frequências", descricao: "Lançamento e correção de presença", caminho: "/frequencias" },
  { titulo: "Ocorrências", descricao: "Registro de ocorrências escolares", caminho: "/ocorrencias" },
  { titulo: "Professores", descricao: "Cadastro e gestão de professores", caminho: "/professores", somenteDiretor: true },
  { titulo: "Diretores", descricao: "Cadastro e gestão de diretores", caminho: "/diretores", somenteDiretor: true },
  { titulo: "Professores e turmas", descricao: "Vínculo de professores com turmas", caminho: "/professores-turmas", somenteDiretor: true },
  { titulo: "Aprovações", descricao: "Ativar ou inativar contas", caminho: "/pendentes", somenteDiretor: true },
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
  destaque,
}: {
  titulo: string;
  valor: number | null | undefined;
  destaque?: boolean;
}) {
  return (
    <div className="col-12 col-sm-6 col-lg-4">
      <div className={`card h-100 shadow-sm ${destaque ? "border-warning bg-warning-subtle" : ""}`}>
        <div className="card-body">
          <div className="display-6 fw-bold">
            {valor === undefined ? (
              <span className="spinner-border spinner-border-sm text-secondary" aria-label="Carregando" />
            ) : (
              (valor ?? "—")
            )}
          </div>
          <div className="text-secondary small">{titulo}</div>
        </div>
      </div>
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
      navigate("/", { replace: true });
      return;
    }
    let ativo = true;
    async function carregar() {
      try {
        const [alunos, turmas, pendProfessores, pendDiretores] = await Promise.all([
          contar("/alunos"),
          contar("/turmas"),
          diretor ? contar("/auth/pendentes/professores") : Promise.resolve(null),
          diretor ? contar("/auth/pendentes/diretores") : Promise.resolve(null),
        ]);
        const pendencias = [pendProfessores, pendDiretores].filter((v): v is number => v !== null);
        if (ativo) {
          setResumo({
            alunos,
            turmas,
            pendentes: diretor && pendencias.length ? pendencias.reduce((a, b) => a + b, 0) : null,
          });
        }
      } catch {
        // 401: o utils/api.ts já limpou a sessão e redirecionou para o login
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
      // mesmo com falha de rede, encerra a sessão local
    } finally {
      limparUsuario();
      navigate("/", { replace: true });
    }
  }

  if (!usuario) return null;

  const visiveis = modulos.filter((m) => !m.somenteDiretor || diretor);

  return (
    <>
    <Header />
    <div className="min-vh-100 bg-body-tertiary">
      <nav className="navbar bg-white border-bottom">
        <div className="container">
          <span className="navbar-brand fw-bold mb-0">Sistema Escolar</span>
          <div className="d-flex align-items-center gap-3">
            <span className="badge rounded-pill text-bg-primary">
              {diretor ? "Diretor" : "Professor"}
            </span>
            <button type="button" className="btn btn-outline-secondary btn-sm" onClick={sair}>
              Sair
            </button>
          </div>
        </div>
      </nav>

      <main className="container py-4">
        <h1 className="h3 fw-bold mb-1">{diretor ? "Painel do diretor" : "Painel do professor"}</h1>
        <p className="text-secondary mb-4">Escolha uma área para começar.</p>

        <section className="row g-3 mb-4" aria-label="Resumo">
          <CartaoResumo titulo="Alunos cadastrados" valor={resumo ? resumo.alunos : undefined} />
          <CartaoResumo titulo="Turmas" valor={resumo ? resumo.turmas : undefined} />
          {diretor && (
            <CartaoResumo
              titulo="Contas aguardando aprovação"
              valor={resumo ? resumo.pendentes : undefined}
              destaque={!!resumo?.pendentes}
            />
          )}
        </section>

        <section className="row g-3" aria-label="Áreas do sistema">
          {visiveis.map((m) => (
            <div key={m.caminho} className="col-12 col-md-6 col-lg-4">
              <Link to={m.caminho} className="card h-100 shadow-sm text-decoration-none">
                <div className="card-body">
                  <h2 className="h5 text-primary mb-1">{m.titulo}</h2>
                  <p className="text-secondary small mb-0">{m.descricao}</p>
                </div>
              </Link>
            </div>
          ))}
        </section>
      </main>
    </div>
    </>
  );
}