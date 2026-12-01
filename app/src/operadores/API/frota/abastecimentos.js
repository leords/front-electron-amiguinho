import { api } from "../../../utils/conexaoAxios";

/**
 * Consulta histórico de abastecimentos
 */
export const listarAbastecimentosFrota = async (params = {}) => {
  const token = localStorage.getItem("token");
  try {
    const resposta = await api.get("/frota/abastecimentos", {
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
        "Erro ao consultar abastecimentos";
      throw new Error(mensagem);
    }
    throw new Error("Erro inesperado na requisição");
  }
};

/**
 * Registra novo abastecimento (retorna alertaGerado se o preço estiver >= 5% acima da média)
 */
export const registrarAbastecimentoFrota = async (dados) => {
  const token = localStorage.getItem("token");
  try {
    const resposta = await api.post("/frota/abastecimentos", dados, {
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
        "Erro ao registrar abastecimento";
      throw new Error(mensagem);
    }
    throw new Error("Erro inesperado na requisição");
  }
};
