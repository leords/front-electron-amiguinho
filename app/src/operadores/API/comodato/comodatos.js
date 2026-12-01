import { api } from "../../../utils/conexaoAxios";

/**
 * Equipamentos cadastrados para comodato
 */
export const listarEquipamentosComodato = async () => {
  const token = localStorage.getItem("token");
  try {
    const resposta = await api.get("/comodatos/equipamentos", {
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
        "Erro ao consultar equipamentos de comodato";
      throw new Error(mensagem);
    }
    throw new Error("Erro inesperado na requisição");
  }
};

export const cadastrarEquipamentoComodato = async (dados) => {
  const token = localStorage.getItem("token");
  try {
    const resposta = await api.post("/comodatos/equipamentos", dados, {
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
        "Erro ao cadastrar equipamento de comodato";
      throw new Error(mensagem);
    }
    throw new Error("Erro inesperado na requisição");
  }
};

/**
 * Contratos de Comodato
 */
export const listarComodatos = async (params = {}) => {
  const token = localStorage.getItem("token");
  try {
    const resposta = await api.get("/comodatos", {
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
        "Erro ao consultar comodatos";
      throw new Error(mensagem);
    }
    throw new Error("Erro inesperado na requisição");
  }
};

export const criarComodato = async (dados) => {
  const token = localStorage.getItem("token");
  try {
    const resposta = await api.post("/comodatos", dados, {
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
        "Erro ao criar contrato de comodato";
      throw new Error(mensagem);
    }
    throw new Error("Erro inesperado na requisição");
  }
};

export const adicionarMovimentoComodato = async (id, dados) => {
  const token = localStorage.getItem("token");
  try {
    const resposta = await api.post(`/comodatos/${id}/movimentos`, dados, {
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
        "Erro ao registrar movimentação de comodato";
      throw new Error(mensagem);
    }
    throw new Error("Erro inesperado na requisição");
  }
};

export const fecharComodato = async (id) => {
  const token = localStorage.getItem("token");
  try {
    const resposta = await api.patch(`/comodatos/${id}/fechar`, {}, {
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
        "Erro ao encerrar contrato de comodato";
      throw new Error(mensagem);
    }
    throw new Error("Erro inesperado na requisição");
  }
};

export const obterTermoComodato = async (id) => {
  const token = localStorage.getItem("token");
  try {
    const resposta = await api.get(`/comodatos/${id}/termo`, {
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
        "Erro ao emitir termo de comodato";
      throw new Error(mensagem);
    }
    throw new Error("Erro inesperado na requisição");
  }
};
