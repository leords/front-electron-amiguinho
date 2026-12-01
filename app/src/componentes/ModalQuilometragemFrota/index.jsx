import { useState, useEffect, useMemo } from "react";
import {
  X,
  Gauge,
  Truck,
  User,
  Calendar,
  NavigationArrow,
  FloppyDisk,
  Info,
} from "@phosphor-icons/react";
import styles from "./styles.module.css";
import { registrarQuilometragemFrota } from "../../operadores/API/frota/quilometragens.js";
import { useVeiculosFrota } from "../../hooks/useVeiculosFrota.js";
import { useMotoristasFrota } from "../../hooks/useMotoristasFrota.js";
import { usarToast } from "../Context/toastContext";

export default function ModalQuilometragemFrota({
  aberto,
  aoFechar,
  aoSalvarSucesso,
}) {
  const { setMensagem } = usarToast();
  const { veiculos } = useVeiculosFrota({ situacao: "ATIVO" });
  const { motoristas } = useMotoristasFrota({ status: true });

  const [veiculoId, setVeiculoId] = useState("");
  const [motoristaId, setMotoristaId] = useState("");
  const [data, setData] = useState("");
  const [rota, setRota] = useState("");
  const [kmPrevisto, setKmPrevisto] = useState("");
  const [kmFinal, setKmFinal] = useState("");
  const [observacao, setObservacao] = useState("");

  const [erros, setErros] = useState({});
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!aberto) return;

    // Data/hora atual no formato YYYY-MM-DDTHH:mm
    const agora = new Date();
    const tzOffset = agora.getTimezoneOffset() * 60000;
    const localISOTime = new Date(agora.getTime() - tzOffset)
      .toISOString()
      .slice(0, 16);

    setData(localISOTime);
    setVeiculoId("");
    setMotoristaId("");
    setRota("");
    setKmPrevisto("");
    setKmFinal("");
    setObservacao("");
    setErros({});
    setSalvando(false);
  }, [aberto]);

  // Ao selecionar um veículo, auto-seleciona o motorista responsável se houver
  const veiculoSelecionado = useMemo(() => {
    return veiculos.find((v) => String(v.id) === String(veiculoId));
  }, [veiculos, veiculoId]);

  const tratarTrocaVeiculo = (id) => {
    setVeiculoId(id);
    const encontrado = veiculos.find((v) => String(v.id) === String(id));
    if (encontrado?.motoristaResponsavelId) {
      setMotoristaId(String(encontrado.motoristaResponsavelId));
    }
  };

  const kmInicialEstimado = veiculoSelecionado?.kmAtual
    ? Number(veiculoSelecionado.kmAtual)
    : 0;

  const validarFormulario = () => {
    const novosErros = {};
    if (!veiculoId) novosErros.veiculoId = "Selecione o veículo";
    if (!motoristaId) novosErros.motoristaId = "Selecione o condutor";
    if (!rota.trim()) novosErros.rota = "Informe a rota ou destino";
    if (!kmFinal || isNaN(Number(kmFinal)) || Number(kmFinal) <= 0) {
      novosErros.kmFinal = "KM final deve ser um número válido maior que zero";
    } else if (kmInicialEstimado > 0 && Number(kmFinal) <= kmInicialEstimado) {
      novosErros.kmFinal = `KM final (${kmFinal}) deve ser maior que o KM inicial/atual (${kmInicialEstimado})`;
    }
    setErros(novosErros);
    return Object.keys(novosErros).length === 0;
  };

  const tratarSalvar = async (e) => {
    e.preventDefault();
    if (!validarFormulario()) return;

    setSalvando(true);
    try {
      const payload = {
        veiculoId: Number(veiculoId),
        motoristaId: Number(motoristaId),
        data: data ? new Date(data).toISOString() : new Date().toISOString(),
        rota: rota.trim(),
        kmFinal: Number(kmFinal),
        kmPrevisto: kmPrevisto ? Number(kmPrevisto) : undefined,
        observacao: observacao.trim() || undefined,
      };

      const resposta = await registrarQuilometragemFrota(payload);
      setMensagem({
        tipo: "sucesso",
        texto: resposta?.mensagem || "Rota registrada com sucesso!",
      });
      aoSalvarSucesso?.();
      aoFechar?.();
    } catch (error) {
      setMensagem({
        tipo: "erro",
        texto: error.message || "Erro ao registrar rota da frota",
      });
    } finally {
      setSalvando(false);
    }
  };

  if (!aberto) return null;

  return (
    <div className={styles.overlay} onClick={aoFechar}>
      <div
        className={styles.modalCard}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className={styles.modalHeader}>
          <div className={styles.headerInfo}>
            <div className={styles.headerIconWrapper}>
              <NavigationArrow size={24} weight="bold" />
            </div>
            <div>
              <p className={styles.subtitulo}>Quilometragem e Rotas</p>
              <h2 className={styles.titulo}>Lançamento de Viagem / Rota</h2>
            </div>
          </div>
          <button
            type="button"
            className={styles.botaoFechar}
            onClick={aoFechar}
            title="Fechar"
          >
            <X size={20} weight="bold" />
          </button>
        </div>

        <form onSubmit={tratarSalvar} className={styles.formulario}>
          <div className={styles.corpoFormulario}>
            {/* INFORMAÇÃO KM INICIAL AUTOMÁTICO */}
            <div className={styles.alertaInformativo}>
              <Info size={20} weight="bold" className={styles.alertaIcone} />
              <div className={styles.alertaTexto}>
                <strong>KM Inicial Automático:</strong> O sistema puxa
                automaticamente o KM final da última viagem do veículo (ou KM
                atual cadastrado:{" "}
                {veiculoSelecionado ? (
                  <span>
                    <strong>{kmInicialEstimado.toLocaleString("pt-BR")} km</strong>
                  </span>
                ) : (
                  "selecione um veículo"
                )}
                ).
              </div>
            </div>

            <div className={styles.gridDuasColunas}>
              {/* VEÍCULO */}
              <div className={styles.campoGrupo}>
                <label className={styles.rotulo}>
                  <Truck size={16} /> Veículo <span className={styles.obrigatorio}>*</span>
                </label>
                <select
                  value={veiculoId}
                  onChange={(e) => tratarTrocaVeiculo(e.target.value)}
                  className={`${styles.select} ${erros.veiculoId ? styles.inputErro : ""}`}
                >
                  <option value="">Selecione o veículo...</option>
                  {veiculos.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.placa} - {v.marca} {v.modelo} (KM: {Number(v.kmAtual || 0).toLocaleString("pt-BR")})
                    </option>
                  ))}
                </select>
                {erros.veiculoId && (
                  <span className={styles.mensagemErro}>{erros.veiculoId}</span>
                )}
              </div>

              {/* MOTORISTA */}
              <div className={styles.campoGrupo}>
                <label className={styles.rotulo}>
                  <User size={16} /> Condutor <span className={styles.obrigatorio}>*</span>
                </label>
                <select
                  value={motoristaId}
                  onChange={(e) => setMotoristaId(e.target.value)}
                  className={`${styles.select} ${erros.motoristaId ? styles.inputErro : ""}`}
                >
                  <option value="">Selecione o condutor...</option>
                  {motoristas.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nome} ({m.cargo || "MOTORISTA"})
                    </option>
                  ))}
                </select>
                {erros.motoristaId && (
                  <span className={styles.mensagemErro}>{erros.motoristaId}</span>
                )}
              </div>
            </div>

            <div className={styles.gridDuasColunas}>
              {/* DATA E HORA */}
              <div className={styles.campoGrupo}>
                <label className={styles.rotulo}>
                  <Calendar size={16} /> Data e Horário
                </label>
                <input
                  type="datetime-local"
                  value={data}
                  onChange={(e) => setData(e.target.value)}
                  className={styles.input}
                />
              </div>

              {/* ROTA */}
              <div className={styles.campoGrupo}>
                <label className={styles.rotulo}>
                  <NavigationArrow size={16} /> Rota / Destino <span className={styles.obrigatorio}>*</span>
                </label>
                <input
                  type="text"
                  placeholder="Ex: Canoinhas -> Três Barras (Rota B)"
                  value={rota}
                  onChange={(e) => setRota(e.target.value)}
                  className={`${styles.input} ${erros.rota ? styles.inputErro : ""}`}
                />
                {erros.rota && (
                  <span className={styles.mensagemErro}>{erros.rota}</span>
                )}
              </div>
            </div>

            <div className={styles.gridDuasColunas}>
              {/* KM PREVISTO */}
              <div className={styles.campoGrupo}>
                <label className={styles.rotulo}>
                  <Gauge size={16} /> KM Previsto da Rota (Estimativa)
                </label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="Ex: 130.0"
                  value={kmPrevisto}
                  onChange={(e) => setKmPrevisto(e.target.value)}
                  className={styles.input}
                />
                <span className={styles.ajudaInput}>
                  Usado para calcular desvios de rota na conferência.
                </span>
              </div>

              {/* KM FINAL */}
              <div className={styles.campoGrupo}>
                <label className={styles.rotulo}>
                  <Gauge size={16} /> KM Final do Odômetro <span className={styles.obrigatorio}>*</span>
                </label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="Ex: 145150.0"
                  value={kmFinal}
                  onChange={(e) => setKmFinal(e.target.value)}
                  className={`${styles.input} ${erros.kmFinal ? styles.inputErro : ""}`}
                />
                {erros.kmFinal && (
                  <span className={styles.mensagemErro}>{erros.kmFinal}</span>
                )}
              </div>
            </div>

            {/* OBSERVAÇÃO */}
            <div className={styles.campoGrupo}>
              <label className={styles.rotulo}>Observações da Viagem</label>
              <textarea
                rows={2}
                placeholder="Obras na pista, desvios não planejados, entregas extras..."
                value={observacao}
                onChange={(e) => setObservacao(e.target.value)}
                className={styles.textarea}
              />
            </div>
          </div>

          <div className={styles.rodapeAcoes}>
            <button
              type="button"
              className={styles.botaoCancelar}
              onClick={aoFechar}
              disabled={salvando}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className={styles.botaoSalvar}
              disabled={salvando}
            >
              <FloppyDisk size={18} weight="bold" />
              {salvando ? "Registrando..." : "Registrar Rota"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
