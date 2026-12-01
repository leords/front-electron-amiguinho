import { useEffect, useState, useCallback } from "react";
import { listarMotoristasFrota } from "../operadores/API/frota/motoristas.js";

export function useMotoristasFrota(filtrosIniciais = {}) {
  const [motoristas, setMotoristas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);

  const carregar = useCallback(async (params = filtrosIniciais) => {
    setCarregando(true);
    setErro(null);
    try {
      const lista = await listarMotoristasFrota(params);
      setMotoristas(Array.isArray(lista) ? lista : []);
    } catch (error) {
      console.error("Erro ao carregar motoristas da frota:", error);
      setErro(error);
      setMotoristas([]);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  return {
    motoristas,
    carregando,
    erro,
    recarregarMotoristas: carregar,
  };
}
