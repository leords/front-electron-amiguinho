import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Cabecalho from "../../../componentes/Cabecalho";
import Rodape from "../../../componentes/Rodape";
import ModalAbastecimentoFrota from "../../../componentes/ModalAbastecimentoFrota";
import { ToastRadix } from "../../../componentes/ui/notificacao/notificacao";
import { usarToast } from "../../../componentes/Context/toastContext";
import { listarAbastecimentosFrota } from "../../../operadores/API/frota/abastecimentos.js";
import { useVeiculosFrota } from "../../../hooks/useVeiculosFrota.js";
import styles from "./styles.module.css";
import {
  GasPump,
  PlusCircle,
  MagnifyingGlass,
  ArrowClockwise,
  ArrowLeft,
  Drop,
  Buildings,
  CurrencyDollar,
  Gauge,
  User,
} from "@phosphor-icons/react";

function formatarDataHora(isoString) {
  if (!isoString) return "-";
  const d = new Date(isoString);
  return d.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatarMoeda(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export default function AbastecimentosFrota() {
  const navegar = useNavigate();
  const { mensagem } = usarToast();
  const { veiculos } = useVeiculosFrota();

  const [abastecimentos, setAbastecimentos] = useState([]);
  const [carregando, setCarregando] = useState(true);

  const [busca, setBusca] = useState("");
  const [filtroVeiculo, setFiltroVeiculo] = useState("");
  const [filtroCombustivel, setFiltroCombustivel] = useState("");
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");

  const [modalAberto, setModalAberto] = useState(false);

  const carregarAbastecimentos = useCallback(async () => {
    setCarregando(true);
    try {
      const params = {};
      if (filtroVeiculo) params.veiculoId = filtroVeiculo;
      if (filtroCombustivel) params.combustivel = filtroCombustivel;
      if (dataInicio) params.dataInicio = dataInicio;
      if (dataFim) params.dataFim = dataFim;

      const dados = await listarAbastecimentosFrota(params);
      setAbastecimentos(Array.isArray(dados) ? dados : []);
    } catch (error) {
      console.error("Erro ao carregar abastecimentos:", error);
      setAbastecimentos([]);
    } finally {
      setCarregando(false);
    }
  }, [filtroVeiculo, filtroCombustivel, dataInicio, dataFim]);

  useEffect(() => {
    carregarAbastecimentos();
  }, [carregarAbastecimentos]);

  const abastecimentosFiltrados = useMemo(() => {
    return abastecimentos.filter((a) => {
      if (!busca.trim()) return true;
      const b = busca.toLowerCase();
      return (
        a.posto?.toLowerCase().includes(b) ||
        a.veiculo?.placa?.toLowerCase().includes(b) ||
        a.veiculo?.modelo?.toLowerCase().includes(b) ||
        a.motorista?.nome?.toLowerCase().includes(b) ||
        a.observacao?.toLowerCase().includes(b)
      );
    });
  }, [abastecimentos, busca]);

  const contadores = useMemo(() => {
    const total = abastecimentosFiltrados.length;
    let somaLitros = 0;
    let somaValor = 0;

    abastecimentosFiltrados.forEach((a) => {
      somaLitros += Number(a.litros || 0);
      somaValor += Number(a.valorTotal || 0);
    });

    const precoMedio = somaLitros > 0 ? somaValor / somaLitros : 0;

    return {
      total,
      somaLitros,
      somaValor,
      precoMedio,
    };
  }, [abastecimentosFiltrados]);

  return (
    <div className={styles.container}>
      <ToastRadix mensagem={mensagem} />
      <Cabecalho />

      <main className={styles.principal}>
        {/* CABEÇALHO DA PÁGINA */}
        <div className={styles.cabecalhoPage}>
          <div className={styles.tituloSection}>
            <div className={styles.iconeWrapper}>
              <GasPump size={24} weight="fill" />
            </div>
            <div>
              <p className={styles.pageSubtitulo}>Gestão de Frota</p>
              <h1 className={styles.pageTitulo}>Abastecimentos de Combustível</h1>
            </div>
          </div>

          <div className={styles.acoesCabecalho}>
            <button
              type="button"
              className={styles.botaoVoltar}
              onClick={() => navegar("/frota")}
              title="Voltar ao Painel da Frota"
            >
              <ArrowLeft size={16} weight="bold" />
              Painel Frota
            </button>

            <button
              type="button"
              className={styles.botaoRecarregar}
              onClick={carregarAbastecimentos}
              title="Atualizar lista"
            >
              <ArrowClockwise size={16} weight="bold" />
            </button>

            <button
              type="button"
              className={styles.botaoNovo}
              onClick={() => setModalAberto(true)}
            >
              <PlusCircle size={18} weight="bold" />
              Novo Abastecimento
            </button>
          </div>
        </div>

        {/* CARDS RESUMO */}
        <div className={styles.gridResumo}>
          <div className={styles.cardResumo}>
            <span className={styles.cardLabel}>Abastecimentos</span>
            <strong className={styles.cardValor}>{contadores.total}</strong>
          </div>
          <div className={`${styles.cardResumo} ${styles.cardAzul}`}>
            <span className={styles.cardLabel}>Volume Total Abastecido</span>
            <strong className={styles.cardValor}>
              {contadores.somaLitros.toLocaleString("pt-BR", {
                maximumFractionDigits: 1,
              })}{" "}
              L
            </strong>
          </div>
          <div className={`${styles.cardResumo} ${styles.cardLaranja}`}>
            <span className={styles.cardLabel}>Custo Total Combustível</span>
            <strong className={styles.cardValor}>
              {formatarMoeda(contadores.somaValor)}
            </strong>
          </div>
          <div className={`${styles.cardResumo} ${styles.cardVerde}`}>
            <span className={styles.cardLabel}>Preço Médio / Litro</span>
            <strong className={styles.cardValor}>
              R$ {contadores.precoMedio.toFixed(3)}
            </strong>
          </div>
        </div>

        {/* BARRA DE FILTROS */}
        <div className={styles.barraFiltros}>
          <div className={styles.campoBuscaWrapper}>
            <MagnifyingGlass size={18} className={styles.iconeBusca} />
            <input
              type="text"
              placeholder="Buscar por posto, placa, condutor..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className={styles.inputBusca}
            />
          </div>

          <div className={styles.filtrosSelect}>
            <select
              value={filtroVeiculo}
              onChange={(e) => setFiltroVeiculo(e.target.value)}
              className={styles.selectFiltro}
            >
              <option value="">Todos os Veículos</option>
              {veiculos.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.placa} ({v.modelo})
                </option>
              ))}
            </select>

            <select
              value={filtroCombustivel}
              onChange={(e) => setFiltroCombustivel(e.target.value)}
              className={styles.selectFiltro}
            >
              <option value="">Todos os Combustíveis</option>
              <option value="DIESEL">Diesel</option>
              <option value="GASOLINA">Gasolina</option>
              <option value="ETANOL">Etanol</option>
              <option value="FLEX">Flex</option>
              <option value="GNV">GNV</option>
              <option value="ARLA">ARLA 32</option>
            </select>

            <div className={styles.datasFiltro}>
              <input
                type="date"
                value={dataInicio}
                onChange={(e) => setDataInicio(e.target.value)}
                className={styles.inputData}
                title="Data Inicial"
              />
              <span className={styles.divisorData}>até</span>
              <input
                type="date"
                value={dataFim}
                onChange={(e) => setDataFim(e.target.value)}
                className={styles.inputData}
                title="Data Final"
              />
            </div>
          </div>
        </div>

        {/* TABELA DE ABASTECIMENTOS */}
        <div className={styles.tabelaWrapper}>
          {carregando ? (
            <div className={styles.estadoVazio}>
              <ArrowClockwise size={32} className={styles.girando} />
              <p>Carregando registros de abastecimentos...</p>
            </div>
          ) : abastecimentosFiltrados.length === 0 ? (
            <div className={styles.estadoVazio}>
              <GasPump size={48} weight="duotone" />
              <p>Nenhum abastecimento encontrado para os filtros selecionados.</p>
            </div>
          ) : (
            <table className={styles.tabela}>
              <thead>
                <tr>
                  <th>Data/Hora</th>
                  <th>Veículo</th>
                  <th>Condutor</th>
                  <th>Combustível</th>
                  <th>Litros</th>
                  <th>Preço/L</th>
                  <th>Valor Total</th>
                  <th>KM Odômetro</th>
                  <th>Posto</th>
                  <th>Observação</th>
                </tr>
              </thead>
              <tbody>
                {abastecimentosFiltrados.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <span className={styles.colunaData}>
                        {formatarDataHora(a.data)}
                      </span>
                    </td>
                    <td>
                      <div className={styles.colunaVeiculo}>
                        <strong>{a.veiculo?.placa || "-"}</strong>
                        <small>{a.veiculo?.modelo}</small>
                      </div>
                    </td>
                    <td>
                      <span className={styles.colunaTexto}>
                        <User size={14} style={{ verticalAlign: "middle", marginRight: 4 }} />
                        {a.motorista?.nome || "Próprio / Não inf."}
                      </span>
                    </td>
                    <td>
                      <span className={styles.badgeCombustivel}>
                        <Drop size={13} style={{ marginRight: 4 }} />
                        {a.combustivel}
                      </span>
                    </td>
                    <td>
                      <span className={styles.colunaLitros}>
                        {Number(a.litros || 0).toFixed(2)} L
                      </span>
                    </td>
                    <td>
                      <span className={styles.colunaPrecoLitro}>
                        R$ {Number(a.precoLitro || 0).toFixed(3)}
                      </span>
                    </td>
                    <td>
                      <strong className={styles.colunaValorTotal}>
                        {formatarMoeda(a.valorTotal)}
                      </strong>
                    </td>
                    <td>
                      <span className={styles.colunaKm}>
                        {a.km ? (
                          <>
                            <Gauge size={13} style={{ verticalAlign: "middle", marginRight: 3 }} />
                            {Number(a.km).toLocaleString("pt-BR")} km
                          </>
                        ) : (
                          "-"
                        )}
                      </span>
                    </td>
                    <td>
                      <span className={styles.colunaPosto}>
                        <Buildings size={13} style={{ verticalAlign: "middle", marginRight: 4 }} />
                        {a.posto || "-"}
                      </span>
                    </td>
                    <td>
                      <span className={styles.colunaObservacao} title={a.observacao || ""}>
                        {a.observacao || "-"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>

      <ModalAbastecimentoFrota
        aberto={modalAberto}
        aoFechar={() => setModalAberto(false)}
        aoSalvarSucesso={carregarAbastecimentos}
      />

      <Rodape />
    </div>
  );
}
