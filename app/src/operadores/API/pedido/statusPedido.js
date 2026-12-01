import { api } from "../../../utils/conexaoAxios";

export const buscarStatusPedido = async (setor, uuid) => {
  const token = localStorage.getItem("token");

  try {
    const resposta = await api.get(`/status-pedido/${setor}/${uuid}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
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
        error.response.data?.erro ||
        "Erro ao consultar status em tempo real do pedido";
      throw new Error(mensagem);
    }

    throw new Error("Erro inesperado na requisição");
  }
};
