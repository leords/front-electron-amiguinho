import { api } from "../../../utils/conexaoAxios";

export const finalizarPedidoDelivery = async (
  uuid,
  {
    lat = -26.1775,
    long = -50.39,
    precisao = 10.0,
    formaPagamentoId,
  } = {}
) => {
  const token = localStorage.getItem("token");

  const payload = {
    status: "entregue",
    lat: Number(lat),
    long: Number(long),
    precisao: Number(precisao),
  };

  if (formaPagamentoId) {
    payload.formaPagamentoId = Number(formaPagamentoId);
  }

  try {
    const resposta = await api.patch(
      `/finalizar-pedido-delivery/${uuid}`,
      payload,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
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
        "Erro ao finalizar entrega do pedido delivery";
      throw new Error(mensagem);
    }

    throw new Error("Erro inesperado na requisição");
  }
};
