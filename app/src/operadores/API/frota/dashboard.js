import { api, apiLong } from "../../../utils/conexaoAxios";

/**
 * Consulta dados analíticos consolidados do Dashboard da Frota
 */
export const obterDashboardFrota = async (params = {}) => {
  const token = localStorage.getItem("token");
  try {
    const resposta = await api.get("/frota/dashboard", {
      params,
      headers: { Authorization: `Bearer ${token}` },
    });
    return resposta.data?.resultado || null;
  } catch (error) {
    if (error.request && !error.response) {
      throw new Error("Servidor não respondeu, tente novamente");
    }
    if (error.response) {
      const mensagem =
        error.response.data?.erro?.mensagem ||
        error.response.data?.mensagem ||
        "Erro ao carregar métricas da frota";
      throw new Error(mensagem);
    }
    throw new Error("Erro inesperado na requisição");
  }
};

/**
 * Consulta relatórios operacionais da frota (formato 'json' ou 'csv')
 */
export const obterRelatorioFrota = async (params = {}) => {
  const token = localStorage.getItem("token");
  const ehCsv = params.formato === "csv";

  try {
    const resposta = await apiLong.get("/frota/relatorios", {
      params,
      responseType: ehCsv ? "blob" : "json",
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
        "Erro ao consultar relatório da frota";
      throw new Error(mensagem);
    }
    throw new Error("Erro inesperado na requisição");
  }
};
