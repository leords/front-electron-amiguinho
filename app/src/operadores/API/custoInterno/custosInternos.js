import { api } from "../../../utils/conexaoAxios";

/**
 * Consulta custos internos lançados
 */
export const listarCustosInternos = async (params = {}) => {
  const token = localStorage.getItem("token");
  try {
    const resposta = await api.get("/custos-internos", {
      params,
      headers: { Authorization: `Bearer ${token}` },
    });
    return resposta.data || { custos: [], totalGeral: 0, quantidade: 0 };
  } catch (error) {
    if (error.request && !error.response) {
      throw new Error("Servidor não respondeu, tente novamente");
    }
    if (error.response) {
      const mensagem =
        error.response.data?.erro?.mensagem ||
        error.response.data?.mensagem ||
        "Erro ao consultar custos internos";
      throw new Error(mensagem);
    }
    throw new Error("Erro inesperado na requisição");
  }
};

/**
 * Registra novo custo interno
 */
export const registrarCustoInterno = async (dados) => {
  const token = localStorage.getItem("token");
  try {
    const resposta = await api.post("/custos-internos", dados, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return resposta.data;
  } catch (error) {
    if (error.request && !error.response) {
      throw new Error("Servidor não respondeu, tente novamente");
    }
    if (error.response) {
      const mensagem =
        error.response.data?.erro?.mensagem ||
        error.response.data?.mensagem ||
        "Erro ao registrar custo interno";
      throw new Error(mensagem);
    }
    throw new Error("Erro inesperado na requisição");
  }
};
