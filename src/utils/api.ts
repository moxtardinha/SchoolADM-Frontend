import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5000";

export interface Usuario {
  id: number;
  perfil: "diretor" | "professor";
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const http = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  timeout: 15000,
});

http.interceptors.response.use(
  (resposta) => resposta,
  (erro: unknown) => {
    if (!axios.isAxiosError(erro) || !erro.response) {
      return Promise.reject(new ApiError("Não foi possível conectar ao servidor.", 0));
    }

    const { status, data } = erro.response;
    const caminho = erro.config?.url ?? "";

    if (status === 401 && !caminho.startsWith("/auth/login")) {
      limparUsuario();
      window.location.assign("/");
    }

    let mensagem =
      typeof data?.message === "string" ? data.message : "Ocorreu um erro. Tente novamente.";
    if (status === 429) {
      mensagem = "Muitas tentativas. Aguarde alguns minutos e tente de novo.";
    }
    return Promise.reject(new ApiError(mensagem, status));
  },
);

export const api = {
  get: async <T>(caminho: string) => (await http.get<T>(caminho)).data,
  post: async <T>(caminho: string, corpo?: unknown) => (await http.post<T>(caminho, corpo)).data,
  put: async <T>(caminho: string, corpo?: unknown) => (await http.put<T>(caminho, corpo)).data,
  patch: async <T>(caminho: string, corpo?: unknown) => (await http.patch<T>(caminho, corpo)).data,
  delete: async <T>(caminho: string) => (await http.delete<T>(caminho)).data,
};

export function lerUsuario(): Usuario | null {
  try {
    const bruto = sessionStorage.getItem("usuario");
    return bruto ? (JSON.parse(bruto) as Usuario) : null;
  } catch {
    return null;
  }
}

export function salvarUsuario(usuario: Usuario) {
  sessionStorage.setItem("usuario", JSON.stringify(usuario));
}

export function limparUsuario() {
  sessionStorage.removeItem("usuario");
}