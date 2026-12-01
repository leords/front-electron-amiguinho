import { api } from "../../../utils/conexaoAxios";

/**
 * Consulta registros de rotas e quilometragem
 */
export const listarQuilometragensFrota = async (params = {}) => {
  const token = localStorage.getItem("token");
  try {
    const resposta = await api.get("/frota/quilometragens", {
      params,
      headers: { Authorization: `Bearer ${token}` },
    });
    return resposta.data?.resultado || [];
  } catch (error) {
    if (error.request && !error.response) {
      throw new Error("Servidor não respondeu, tente novamente");
    }
    if (error.response) {
      const mensagem =
        error.response.data?.erro?.mensagem ||
        error.response.data?.mensagem ||
        "Erro ao consultar quilometragens";
      throw new Error(mensagem);
    }
    throw new Error("Erro inesperado na requisição");
  }
};

/**
 * Registra lançamento de rota/viagem (kmInicial é obtido automaticamente pelo backend)
 */
export const registrarQuilometragemFrota = async (dados) => {
  const token = localStorage.getItem("token");
  try {
    const resposta = await api.post("/frota/quilometragens", dados, {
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
        "Erro ao registrar quilometragem";
      throw new Error(mensagem);
    }
    throw new Error("Erro inesperado na requisição");
  }
};
