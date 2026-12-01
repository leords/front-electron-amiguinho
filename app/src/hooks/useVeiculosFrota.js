import { useEffect, useState, useCallback } from "react";
import { listarVeiculosFrota } from "../operadores/API/frota/veiculos.js";

export function useVeiculosFrota(filtrosIniciais = {}) {
  const [veiculos, setVeiculos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);

  const carregar = useCallback(async (params = filtrosIniciais) => {
    setCarregando(true);
    setErro(null);
    try {
      const lista = await listarVeiculosFrota(params);
      setVeiculos(Array.isArray(lista) ? lista : []);
    } catch (error) {
      console.error("Erro ao carregar veículos da frota:", error);
      setErro(error);
      setVeiculos([]);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  return {
    veiculos,
    carregando,
    erro,
    recarregarVeiculos: carregar,
  };
}
