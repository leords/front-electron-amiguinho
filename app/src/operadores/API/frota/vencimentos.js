import { api } from "../../../utils/conexaoAxios";

/**
 * Consulta vencimentos de seguros, alvarás, certificados e documentos veiculares
 */
export const listarVencimentosFrota = async (params = {}) => {
  const token = localStorage.getItem("token");
  try {
    const resposta = await api.get("/frota/vencimentos", {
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
        "Erro ao consultar vencimentos";
      throw new Error(mensagem);
    }
    throw new Error("Erro inesperado na requisição");
  }
};

/**
 * Cadastra novo vencimento programado
 */
export const criarVencimentoFrota = async (dados) => {
  const token = localStorage.getItem("token");
  try {
    const resposta = await api.post("/frota/vencimentos", dados, {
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
        "Erro ao cadastrar vencimento";
      throw new Error(mensagem);
    }
    throw new Error("Erro inesperado na requisição");
  }
};
