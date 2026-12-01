import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Cabecalho from "../../../componentes/Cabecalho";
import Rodape from "../../../componentes/Rodape";
import ModalQuilometragemFrota from "../../../componentes/ModalQuilometragemFrota";
import { ToastRadix } from "../../../componentes/ui/notificacao/notificacao";
import { usarToast } from "../../../componentes/Context/toastContext";
import { listarQuilometragensFrota } from "../../../operadores/API/frota/quilometragens.js";
import { useVeiculosFrota } from "../../../hooks/useVeiculosFrota.js";
import { useMotoristasFrota } from "../../../hooks/useMotoristasFrota.js";
import styles from "./styles.module.css";
import {
  NavigationArrow,
  PlusCircle,
  MagnifyingGlass,
  ArrowClockwise,
  ArrowLeft,
  Truck,
  User,
  Calendar,
  Gauge,
  Warning,
  CheckCircle,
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

export default function QuilometragemFrota() {
  const navegar = useNavigate();
  const { mensagem } = usarToast();
  const { veiculos } = useVeiculosFrota();
  const { motoristas } = useMotoristasFrota();

  const [registros, setRegistros] = useState([]);
  const [carregando, setCarregando] = useState(true);

  const [busca, setBusca] = useState("");
  const [filtroVeiculo, setFiltroVeiculo] = useState("");
  const [filtroMotorista, setFiltroMotorista] = useState("");
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");

  const [modalAberto, setModalAberto] = useState(false);

  const carregarRegistros = useCallback(async () => {
    setCarregando(true);
    try {
      const params = {};
      if (filtroVeiculo) params.veiculoId = filtroVeiculo;
      if (filtroMotorista) params.motoristaId = filtroMotorista;
      if (dataInicio) params.dataInicio = dataInicio;
      if (dataFim) params.dataFim = dataFim;

      const dados = await listarQuilometragensFrota(params);
      setRegistros(Array.isArray(dados) ? dados : []);
    } catch (error) {
      console.error("Erro ao carregar quilometragens:", error);
      setRegistros([]);
    } finally {
      setCarregando(false);
    }
  }, [filtroVeiculo, filtroMotorista, dataInicio, dataFim]);

  useEffect(() => {
    carregarRegistros();
  }, [carregarRegistros]);

  const registrosFiltrados = useMemo(() => {
    return registros.filter((r) => {
      if (!busca.trim()) return true;
      const b = busca.toLowerCase();
      return (
        r.rota?.toLowerCase().includes(b) ||
        r.veiculo?.placa?.toLowerCase().includes(b) ||
        r.veiculo?.modelo?.toLowerCase().includes(b) ||
        r.motorista?.nome?.toLowerCase().includes(b) ||
        r.observacao?.toLowerCase().includes(b)
      );
    });
  }, [registros, busca]);

  const contadores = useMemo(() => {
    const totalViagens = registrosFiltrados.length;
    let kmTotalRealizado = 0;
    let kmTotalForaRota = 0;

    registrosFiltrados.forEach((r) => {
      kmTotalRealizado += Number(r.kmRealizado || 0);
      if (Number(r.kmForaRota || 0) > 0) {
        kmTotalForaRota += Number(r.kmForaRota);
      }
    });

    return {
      totalViagens,
      kmTotalRealizado,
      kmTotalForaRota,
    };
  }, [registrosFiltrados]);

  return (
    <div className={styles.container}>
      <ToastRadix mensagem={mensagem} />
      <Cabecalho />

      <main className={styles.principal}>
        {/* CABEÇALHO DA PÁGINA */}
        <div className={styles.cabecalhoPage}>
          <div className={styles.tituloSection}>
            <div className={styles.iconeWrapper}>
              <NavigationArrow size={24} weight="fill" />
            </div>
            <div>
              <p className={styles.pageSubtitulo}>Gestão de Frota</p>
              <h1 className={styles.pageTitulo}>Quilometragem & Rotas</h1>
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
              onClick={carregarRegistros}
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
              Lançar Viagem
            </button>
          </div>
        </div>

        {/* CARDS RESUMO */}
        <div className={styles.gridResumo}>
          <div className={styles.cardResumo}>
            <span className={styles.cardLabel}>Total de Viagens</span>
            <strong className={styles.cardValor}>{contadores.totalViagens}</strong>
          </div>
          <div className={`${styles.cardResumo} ${styles.cardAzul}`}>
            <span className={styles.cardLabel}>KM Rodado Total</span>
            <strong className={styles.cardValor}>
              {contadores.kmTotalRealizado.toLocaleString("pt-BR", {
                maximumFractionDigits: 1,
              })}{" "}
              km
            </strong>
          </div>
          <div className={`${styles.cardResumo} ${styles.cardLaranja}`}>
            <span className={styles.cardLabel}>KM Fora de Rota (Excesso)</span>
            <strong className={styles.cardValor}>
              {contadores.kmTotalForaRota.toLocaleString("pt-BR", {
                maximumFractionDigits: 1,
              })}{" "}
              km
            </strong>
          </div>
        </div>

        {/* BARRA DE FILTROS */}
        <div className={styles.barraFiltros}>
          <div className={styles.campoBuscaWrapper}>
            <MagnifyingGlass size={18} className={styles.iconeBusca} />
            <input
              type="text"
              placeholder="Buscar por rota, placa, condutor ou observação..."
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
              value={filtroMotorista}
              onChange={(e) => setFiltroMotorista(e.target.value)}
              className={styles.selectFiltro}
            >
              <option value="">Todos os Condutores</option>
              {motoristas.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nome}
                </option>
              ))}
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

        {/* TABELA DE VIAGENS */}
        <div className={styles.tabelaWrapper}>
          {carregando ? (
            <div className={styles.estadoVazio}>
              <ArrowClockwise size={32} className={styles.girando} />
              <p>Carregando histórico de rotas...</p>
            </div>
          ) : registrosFiltrados.length === 0 ? (
            <div className={styles.estadoVazio}>
              <NavigationArrow size={48} weight="duotone" />
              <p>Nenhuma viagem encontrada para os filtros selecionados.</p>
            </div>
          ) : (
            <table className={styles.tabela}>
              <thead>
                <tr>
                  <th>Data/Hora</th>
                  <th>Veículo</th>
                  <th>Condutor</th>
                  <th>Rota / Destino</th>
                  <th>KM Inicial / Final</th>
                  <th>KM Rodado</th>
                  <th>KM Previsto</th>
                  <th>Desvio de Rota</th>
                  <th>Observação</th>
                </tr>
              </thead>
              <tbody>
                {registrosFiltrados.map((r) => {
                  const desvio = Number(r.desvioPercentual || 0);
                  const kmFora = Number(r.kmForaRota || 0);
                  const temDesvio = kmFora > 0;

                  return (
                    <tr key={r.id}>
                      <td>
                        <span className={styles.colunaData}>
                          {formatarDataHora(r.data)}
                        </span>
                      </td>
                      <td>
                        <div className={styles.colunaVeiculo}>
                          <strong>{r.veiculo?.placa || "-"}</strong>
                          <small>{r.veiculo?.modelo}</small>
                        </div>
                      </td>
                      <td>
                        <span className={styles.colunaTexto}>
                          <User size={14} style={{ verticalAlign: "middle", marginRight: 4 }} />
                          {r.motorista?.nome || "-"}
                        </span>
                      </td>
                      <td>
                        <strong className={styles.colunaRota}>{r.rota}</strong>
                      </td>
                      <td>
                        <div className={styles.colunaKmRange}>
                          <span>{Number(r.kmInicial || 0).toLocaleString("pt-BR")} km</span>
                          <span className={styles.setaKm}>→</span>
                          <strong>{Number(r.kmFinal || 0).toLocaleString("pt-BR")} km</strong>
                        </div>
                      </td>
                      <td>
                        <strong className={styles.colunaKmRodado}>
                          {Number(r.kmRealizado || 0).toLocaleString("pt-BR", {
                            maximumFractionDigits: 1,
                          })}{" "}
                          km
                        </strong>
                      </td>
                      <td>
                        <span className={styles.colunaTexto}>
                          {r.kmPrevisto ? `${Number(r.kmPrevisto).toLocaleString("pt-BR")} km` : "-"}
                        </span>
                      </td>
                      <td>
                        {temDesvio ? (
                          <div
                            className={`${styles.badgeDesvio} ${
                              desvio > 10 ? styles.badgeDesvioAlto : styles.badgeDesvioModerado
                            }`}
                            title={`Excesso: +${kmFora.toFixed(1)} km`}
                          >
                            <Warning size={14} weight="bold" />
                            +{desvio.toFixed(1)}% (+{kmFora.toFixed(1)} km)
                          </div>
                        ) : (
                          <div className={styles.badgeDesvioOk}>
                            <CheckCircle size={14} weight="bold" />
                            Na Rota
                          </div>
                        )}
                      </td>
                      <td>
                        <span className={styles.colunaObservacao} title={r.observacao || ""}>
                          {r.observacao || "-"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </main>

      <ModalQuilometragemFrota
        aberto={modalAberto}
        aoFechar={() => setModalAberto(false)}
        aoSalvarSucesso={carregarRegistros}
      />

      <Rodape />
    </div>
  );
}
