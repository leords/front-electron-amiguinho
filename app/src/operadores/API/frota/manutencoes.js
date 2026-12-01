import { api } from "../../../utils/conexaoAxios";

/**
 * Manutenções Programadas (Preventivas)
 */
export const listarManutencoesProgramadas = async (params = {}) => {
  const token = localStorage.getItem("token");
  try {
    const resposta = await api.get("/frota/manutencoes-programadas", {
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
        "Erro ao consultar manutenções programadas";
      throw new Error(mensagem);
    }
    throw new Error("Erro inesperado na requisição");
  }
};

export const criarManutencaoProgramada = async (dados) => {
  const token = localStorage.getItem("token");
  try {
    const resposta = await api.post("/frota/manutencoes-programadas", dados, {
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
        "Erro ao criar manutenção programada";
      throw new Error(mensagem);
    }
    throw new Error("Erro inesperado na requisição");
  }
};

export const realizarManutencaoProgramada = async (id, dados) => {
  const token = localStorage.getItem("token");
  try {
    const resposta = await api.patch(
      `/frota/manutencoes-programadas/${id}/realizar`,
      dados,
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
        "Erro ao registrar realização de manutenção";
      throw new Error(mensagem);
    }
    throw new Error("Erro inesperado na requisição");
  }
};

/**
 * Manutenções Corretivas e Gerais
 */
export const listarManutencoesGerais = async (params = {}) => {
  const token = localStorage.getItem("token");
  try {
    const resposta = await api.get("/frota/manutencoes", {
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
        "Erro ao consultar manutenções";
      throw new Error(mensagem);
    }
    throw new Error("Erro inesperado na requisição");
  }
};

export const registrarManutencaoGeral = async (dados) => {
  const token = localStorage.getItem("token");
  try {
    const resposta = await api.post("/frota/manutencoes", dados, {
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
        "Erro ao registrar manutenção";
      throw new Error(mensagem);
    }
    throw new Error("Erro inesperado na requisição");
  }
};

/**
 * Empresas de Manutenção / Oficinas Parceiras
 */
export const listarEmpresasManutencao = async () => {
  const token = localStorage.getItem("token");
  try {
    const resposta = await api.get("/frota/empresas-manutencao", {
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
        "Erro ao consultar oficinas parceiras";
      throw new Error(mensagem);
    }
    throw new Error("Erro inesperado na requisição");
  }
};

export const criarEmpresaManutencao = async (dados) => {
  const token = localStorage.getItem("token");
  try {
    const resposta = await api.post("/frota/empresas-manutencao", dados, {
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
        "Erro ao cadastrar oficina parceira";
      throw new Error(mensagem);
    }
    throw new Error("Erro inesperado na requisição");
  }
};
