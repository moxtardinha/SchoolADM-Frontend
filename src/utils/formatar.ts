import { ApiError } from "./api";

export function mensagemErro(e: unknown) {
  return e instanceof ApiError ? e.message : "Ocorreu um erro inesperado.";
}

export function soDigitos(valor: string, max: number) {
  return valor.replace(/\D/g, "").slice(0, max);
}

export function formatarCpf(cpf: string) {
  return cpf.length === 11 ? cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4") : cpf;
}

export function formatarTelefone(telefone: string) {
  return telefone.length === 11 ? telefone.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3") : telefone;
}

export function formatarData(iso?: string | null) {
  if (!iso) return "—";
  const [ano, mes, dia] = iso.slice(0, 10).split("-");
  return `${dia}/${mes}/${ano}`;
}

export function formatarDataHora(iso?: string | null) {
  if (!iso) return "—";
  const data = new Date(iso);
  return isNaN(data.getTime()) ? "—" : data.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

export function hoje() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}