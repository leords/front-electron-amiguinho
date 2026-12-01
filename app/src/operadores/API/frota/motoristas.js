import { api } from "../../../utils/conexaoAxios";

/**
 * Consulta motoristas da frota
 */
export const listarMotoristasFrota = async (params = {}) => {
  const token = localStorage.getItem("token");
  try {
    const resposta = await api.get("/frota/motoristas", {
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
        "Erro ao consultar motoristas da frota";
      throw new Error(mensagem);
    }
    throw new Error("Erro inesperado na requisição");
  }
};

/**
 * Cadastra motorista da frota
 */
export const cadastrarMotoristaFrota = async (dados) => {
  const token = localStorage.getItem("token");
  try {
    const resposta = await api.post("/frota/motoristas", dados, {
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
        "Erro ao cadastrar motorista";
      throw new Error(mensagem);
    }
    throw new Error("Erro inesperado na requisição");
  }
};

/**
 * Atualiza motorista da frota
 */
export const atualizarMotoristaFrota = async (id, dados) => {
  const token = localStorage.getItem("token");
  try {
    const resposta = await api.put(`/frota/motoristas/${id}`, dados, {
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
        "Erro ao atualizar motorista";
      throw new Error(mensagem);
    }
    throw new Error("Erro inesperado na requisição");
  }
};
