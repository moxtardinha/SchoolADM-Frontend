import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { api, lerUsuario, limparUsuario } from "../utils/api";

interface Item {
  rotulo: string;
  caminho: string;
}

const principais: Item[] = [
  { rotulo: "Início", caminho: "/home" },
  { rotulo: "Alunos", caminho: "/alunos" },
  { rotulo: "Turmas", caminho: "/turmas" },
  { rotulo: "Frequências", caminho: "/frequencias" },
  { rotulo: "Ocorrências", caminho: "/ocorrencias" },
];

const administracao: Item[] = [
  { rotulo: "Professores", caminho: "/professores" },
  { rotulo: "Diretores", caminho: "/diretores" },
  { rotulo: "Professores e turmas", caminho: "/professores-turmas" },
  { rotulo: "Aprovações", caminho: "/pendentes" },
];

export default function Header() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [usuario] = useState(lerUsuario);
  const [menuAberto, setMenuAberto] = useState(false);
  const [adminAberto, setAdminAberto] = useState(false);
  const adminRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    function cliqueFora(e: MouseEvent) {
      if (adminRef.current && !adminRef.current.contains(e.target as Node)) {
        setAdminAberto(false);
      }
    }
    document.addEventListener("mousedown", cliqueFora);
    return () => document.removeEventListener("mousedown", cliqueFora);
  }, []);

  if (!usuario) return null;

  const diretor = usuario.perfil === "diretor";
  const adminAtivo = administracao.some((i) => pathname.startsWith(i.caminho));

  function fecharMenus() {
    setMenuAberto(false);
    setAdminAberto(false);
  }

  async function sair() {
    try {
      await api.post("/auth/logout");
    } catch {
    } finally {
      limparUsuario();
      navigate("/", { replace: true });
    }
  }

  return (
    <header className="sticky-top">
      <nav
        className="navbar navbar-expand-lg navbar-dark shadow-sm"
        style={{ backgroundColor: "#1e3a8a" }}
        aria-label="Navegação principal"
      >
        <div className="container">
          <NavLink to="/home" className="navbar-brand d-flex align-items-center gap-2 fw-bold" onClick={fecharMenus}>
            <span
              className="d-inline-flex align-items-center justify-content-center rounded-2 bg-white text-primary fw-bold"
              style={{ width: 32, height: 32, fontSize: 14 }}
              aria-hidden="true"
            >
              SE
            </span>
            Sistema Escolar
          </NavLink>

          <button
            type="button"
            className="navbar-toggler border-0"
            onClick={() => setMenuAberto((v) => !v)}
            aria-controls="menu-principal"
            aria-expanded={menuAberto}
            aria-label="Abrir menu"
          >
            <span className="navbar-toggler-icon" />
          </button>

          <div id="menu-principal" className={`collapse navbar-collapse${menuAberto ? " show" : ""}`}>
            <ul className="navbar-nav me-auto mb-2 mb-lg-0 ms-lg-3">
              {principais.map((item) => (
                <li key={item.caminho} className="nav-item">
                  <NavLink
                    to={item.caminho}
                    onClick={fecharMenus}
                    className={({ isActive }) => `nav-link${isActive ? " active fw-semibold" : ""}`}
                  >
                    {item.rotulo}
                  </NavLink>
                </li>
              ))}

              {diretor && (
                <li className="nav-item dropdown" ref={adminRef}>
                  <button
                    type="button"
                    className={`nav-link dropdown-toggle btn btn-link${adminAtivo ? " active fw-semibold" : ""}`}
                    onClick={() => setAdminAberto((v) => !v)}
                    aria-expanded={adminAberto}
                  >
                    Administração
                  </button>
                  <ul className={`dropdown-menu shadow border-0${adminAberto ? " show" : ""}`}>
                    {administracao.map((item) => (
                      <li key={item.caminho}>
                        <NavLink
                          to={item.caminho}
                          onClick={fecharMenus}
                          className={({ isActive }) => `dropdown-item${isActive ? " active" : ""}`}
                        >
                          {item.rotulo}
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                </li>
              )}
            </ul>

            <div className="d-flex align-items-center gap-2 mt-3 mt-lg-0">
              <span className="badge rounded-pill text-bg-light px-3 py-2">
                {diretor ? "Diretor" : "Professor"}
              </span>
              <button type="button" className="btn btn-outline-light btn-sm" onClick={sair}>
                Sair
              </button>
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
}