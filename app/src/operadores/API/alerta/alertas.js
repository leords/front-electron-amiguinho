import { api } from "../../../utils/conexaoAxios";

/**
 * Consulta alertas operacionais (manutenções, vencimentos, aumento combustível)
 */
export const listarAlertasOperacionais = async (params = {}) => {
  const token = localStorage.getItem("token");
  try {
    const resposta = await api.get("/alertas", {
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
        "Erro ao consultar alertas operacionais";
      throw new Error(mensagem);
    }
    throw new Error("Erro inesperado na requisição");
  }
};

/**
 * Resolve ou ignora um alerta operacional
 */
export const resolverAlertaOperacional = async (id, status = "RESOLVIDO") => {
  const token = localStorage.getItem("token");
  try {
    const resposta = await api.patch(
      `/alertas/${id}/resolver`,
      { status },
      {
        headers: { Authorization: `Bearer ${token}` },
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
        "Erro ao resolver alerta operacional";
      throw new Error(mensagem);
    }
    throw new Error("Erro inesperado na requisição");
  }
};
