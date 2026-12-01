import { useState, useEffect, useMemo } from "react";
import {
  X,
  GasPump,
  Truck,
  User,
  Calendar,
  Gauge,
  CurrencyDollar,
  Drop,
  Buildings,
  FloppyDisk,
  Warning,
} from "@phosphor-icons/react";
import styles from "./styles.module.css";
import { registrarAbastecimentoFrota } from "../../operadores/API/frota/abastecimentos.js";
import { useVeiculosFrota } from "../../hooks/useVeiculosFrota.js";
import { useMotoristasFrota } from "../../hooks/useMotoristasFrota.js";
import { usarToast } from "../Context/toastContext";

export default function ModalAbastecimentoFrota({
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
  const [combustivel, setCombustivel] = useState("DIESEL");
  const [litros, setLitros] = useState("");
  const [valorTotal, setValorTotal] = useState("");
  const [km, setKm] = useState("");
  const [posto, setPosto] = useState("");
  const [observacao, setObservacao] = useState("");

  const [erros, setErros] = useState({});
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!aberto) return;

    const agora = new Date();
    const tzOffset = agora.getTimezoneOffset() * 60000;
    const localISOTime = new Date(agora.getTime() - tzOffset)
      .toISOString()
      .slice(0, 16);

    setData(localISOTime);
    setVeiculoId("");
    setMotoristaId("");
    setCombustivel("DIESEL");
    setLitros("");
    setValorTotal("");
    setKm("");
    setPosto("");
    setObservacao("");
    setErros({});
    setSalvando(false);
  }, [aberto]);

  // Ao selecionar veículo, preenche combustível padrão e condutor padrão
  const tratarTrocaVeiculo = (id) => {
    setVeiculoId(id);
    const encontrado = veiculos.find((v) => String(v.id) === String(id));
    if (encontrado) {
      if (encontrado.combustivel) setCombustivel(encontrado.combustivel);
      if (encontrado.motoristaResponsavelId) {
        setMotoristaId(String(encontrado.motoristaResponsavelId));
      }
      if (encontrado.kmAtual) {
        setKm(String(encontrado.kmAtual));
      }
    }
  };

  // Cálculo do preço do litro em tempo real
  const precoLitroCalculado = useMemo(() => {
    const l = parseFloat(litros);
    const v = parseFloat(valorTotal);
    if (!isNaN(l) && !isNaN(v) && l > 0 && v > 0) {
      return (v / l).toFixed(2);
    }
    return null;
  }, [litros, valorTotal]);

  const validarFormulario = () => {
    const novosErros = {};
    if (!veiculoId) novosErros.veiculoId = "Selecione o veículo";
    if (!combustivel) novosErros.combustivel = "Selecione o tipo de combustível";
    if (!litros || isNaN(Number(litros)) || Number(litros) <= 0) {
      novosErros.litros = "Informe a quantidade de litros abastecida";
    }
    if (!valorTotal || isNaN(Number(valorTotal)) || Number(valorTotal) <= 0) {
      novosErros.valorTotal = "Informe o valor total pago";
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
        motoristaId: motoristaId ? Number(motoristaId) : undefined,
        data: data ? new Date(data).toISOString() : new Date().toISOString(),
        combustivel,
        litros: Number(litros),
        valorTotal: Number(valorTotal),
        km: km ? Number(km) : undefined,
        posto: posto.trim() || undefined,
        observacao: observacao.trim() || undefined,
      };

      const resposta = await registrarAbastecimentoFrota(payload);

      // Verificação de alerta de aumento de combustível
      if (resposta?.resultado?.alertaGerado) {
        setMensagem({
          tipo: "alerta",
          texto: `Atenção: ${resposta.resultado.alertaGerado}`,
        });
      } else {
        setMensagem({
          tipo: "sucesso",
          texto: resposta?.mensagem || "Abastecimento registrado com sucesso!",
        });
      }

      aoSalvarSucesso?.();
      aoFechar?.();
    } catch (error) {
      setMensagem({
        tipo: "erro",
        texto: error.message || "Erro ao registrar abastecimento da frota",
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
              <GasPump size={24} weight="bold" />
            </div>
            <div>
              <p className={styles.subtitulo}>Controle de Combustível</p>
              <h2 className={styles.titulo}>Registrar Abastecimento</h2>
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
                      {v.placa} - {v.marca} {v.modelo}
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
                  <User size={16} /> Condutor
                </label>
                <select
                  value={motoristaId}
                  onChange={(e) => setMotoristaId(e.target.value)}
                  className={styles.select}
                >
                  <option value="">Condutor não informado / Próprio</option>
                  {motoristas.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nome} ({m.cargo || "MOTORISTA"})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className={styles.gridDuasColunas}>
              {/* DATA */}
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

              {/* COMBUSTÍVEL */}
              <div className={styles.campoGrupo}>
                <label className={styles.rotulo}>
                  <Drop size={16} /> Tipo de Combustível <span className={styles.obrigatorio}>*</span>
                </label>
                <select
                  value={combustivel}
                  onChange={(e) => setCombustivel(e.target.value)}
                  className={`${styles.select} ${erros.combustivel ? styles.inputErro : ""}`}
                >
                  <option value="DIESEL">Diesel</option>
                  <option value="GASOLINA">Gasolina</option>
                  <option value="ETANOL">Etanol</option>
                  <option value="FLEX">Flex</option>
                  <option value="GNV">GNV</option>
                  <option value="ARLA">ARLA 32</option>
                </select>
                {erros.combustivel && (
                  <span className={styles.mensagemErro}>{erros.combustivel}</span>
                )}
              </div>
            </div>

            <div className={styles.gridTresColunas}>
              {/* LITROS */}
              <div className={styles.campoGrupo}>
                <label className={styles.rotulo}>
                  <Drop size={16} /> Litros <span className={styles.obrigatorio}>*</span>
                </label>
                <input
                  type="number"
                  step="0.001"
                  placeholder="Ex: 85.500"
                  value={litros}
                  onChange={(e) => setLitros(e.target.value)}
                  className={`${styles.input} ${erros.litros ? styles.inputErro : ""}`}
                />
                {erros.litros && (
                  <span className={styles.mensagemErro}>{erros.litros}</span>
                )}
              </div>

              {/* VALOR TOTAL */}
              <div className={styles.campoGrupo}>
                <label className={styles.rotulo}>
                  <CurrencyDollar size={16} /> Valor Total (R$) <span className={styles.obrigatorio}>*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="Ex: 513.00"
                  value={valorTotal}
                  onChange={(e) => setValorTotal(e.target.value)}
                  className={`${styles.input} ${erros.valorTotal ? styles.inputErro : ""}`}
                />
                {erros.valorTotal && (
                  <span className={styles.mensagemErro}>{erros.valorTotal}</span>
                )}
              </div>

              {/* KM DO ODÔMETRO */}
              <div className={styles.campoGrupo}>
                <label className={styles.rotulo}>
                  <Gauge size={16} /> KM Odômetro
                </label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="Ex: 145140.0"
                  value={km}
                  onChange={(e) => setKm(e.target.value)}
                  className={styles.input}
                />
              </div>
            </div>

            {/* PREÇO DO LITRO CALCULADO AUTOMATICAMENTE */}
            <div className={styles.destaquePrecoLitro}>
              <span className={styles.precoLitroLabel}>
                Preço por Litro Calculado:
              </span>
              <strong className={styles.precoLitroValor}>
                {precoLitroCalculado
                  ? `R$ ${precoLitroCalculado} / L`
                  : "Informe litros e valor total"}
              </strong>
            </div>

            {/* POSTO */}
            <div className={styles.campoGrupo}>
              <label className={styles.rotulo}>
                <Buildings size={16} /> Posto / Estabelecimento
              </label>
              <input
                type="text"
                placeholder="Ex: Posto Ipiranga Canoinhas"
                value={posto}
                onChange={(e) => setPosto(e.target.value)}
                className={styles.input}
              />
            </div>

            {/* OBSERVAÇÃO */}
            <div className={styles.campoGrupo}>
              <label className={styles.rotulo}>Observações</label>
              <textarea
                rows={2}
                placeholder="Tanque cheio, rota extra..."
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
              {salvando ? "Registrando..." : "Registrar Abastecimento"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
