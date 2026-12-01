import { api } from "../../../utils/conexaoAxios";

/**
 * Consulta lista de veículos da frota com filtros opcionais
 */
export const listarVeiculosFrota = async (params = {}) => {
  const token = localStorage.getItem("token");
  try {
    const resposta = await api.get("/frota/veiculos", {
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
        "Erro ao consultar veículos da frota";
      throw new Error(mensagem);
    }
    throw new Error("Erro inesperado na requisição");
  }
};

/**
 * Cadastra um novo veículo na frota
 */
export const cadastrarVeiculoFrota = async (dados) => {
  const token = localStorage.getItem("token");
  try {
    const resposta = await api.post("/frota/veiculos", dados, {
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
        "Erro ao cadastrar veículo";
      throw new Error(mensagem);
    }
    throw new Error("Erro inesperado na requisição");
  }
};

/**
 * Atualiza dados cadastrais ou operacionais do veículo
 */
export const atualizarVeiculoFrota = async (id, dados) => {
  const token = localStorage.getItem("token");
  try {
    const resposta = await api.put(`/frota/veiculos/${id}`, dados, {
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
        "Erro ao atualizar veículo";
      throw new Error(mensagem);
    }
    throw new Error("Erro inesperado na requisição");
  }
};
