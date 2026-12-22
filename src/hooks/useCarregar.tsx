import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../utils/api";
import { mensagemErro } from "../utils/formatar";

export function useCarregar<T>(caminho: string | null, inicial: T) {
  const valorInicial = useRef(inicial);
  const [dados, setDados] = useState<T>(inicial);
  const [carregando, setCarregando] = useState(caminho !== null);
  const [erro, setErro] = useState("");
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    if (caminho === null) {
      setDados(valorInicial.current);
      setCarregando(false);
      setErro("");
      return;
    }
    let ativo = true;
    setCarregando(true);
    setErro("");
    api
      .get<T>(caminho)
      .then((resposta) => {
        if (ativo) setDados(resposta);
      })
      .catch((e) => {
        if (ativo) setErro(mensagemErro(e));
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [caminho, versao]);

  const recarregar = useCallback(() => setVersao((v) => v + 1), []);
  return { dados, carregando, erro, recarregar };
}