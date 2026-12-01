import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Cabecalho from "../../../componentes/Cabecalho";
import Rodape from "../../../componentes/Rodape";
import { ToastRadix } from "../../../componentes/ui/notificacao/notificacao";
import { usarToast } from "../../../componentes/Context/toastContext";
import { obterDashboardFrota } from "../../../operadores/API/frota/dashboard.js";
import { useVeiculosFrota } from "../../../hooks/useVeiculosFrota.js";
import styles from "./styles.module.css";
import {
  Truck,
  Users,
  NavigationArrow,
  GasPump,
  Wrench,
  CalendarCheck,
  FileText,
  Warning,
  ArrowClockwise,
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Gauge,
  CurrencyDollar,
  TrendUp,
  ChartPie,
} from "@phosphor-icons/react";

function formatarMoeda(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function formatarNumero(valor, decimais = 1) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    minimumFractionDigits: decimais,
    maximumFractionDigits: decimais,
  });
}

export default function DashboardFrota() {
  const navegar = useNavigate();
  const { mensagem } = usarToast();
  const { veiculos } = useVeiculosFrota();

  const [dados, setDados] = useState(null);
  const [carregando, setCarregando] = useState(true);

  const [filtroVeiculo, setFiltroVeiculo] = useState("");
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");

  const carregarDashboard = useCallback(async () => {
    setCarregando(true);
    try {
      const params = {};
      if (filtroVeiculo) params.veiculoId = filtroVeiculo;
      if (dataInicio) params.dataInicio = dataInicio;
      if (dataFim) params.dataFim = dataFim;

      const resultado = await obterDashboardFrota(params);
      setDados(resultado);
    } catch (error) {
      console.error("Erro ao carregar dashboard da frota:", error);
      setDados(null);
    } finally {
      setCarregando(false);
    }
  }, [filtroVeiculo, dataInicio, dataFim]);

  useEffect(() => {
    carregarDashboard();
  }, [carregarDashboard]);

  const aplicarPredefinicao = (dias) => {
    const hoje = new Date();
    const tzOffset = hoje.getTimezoneOffset() * 60000;
    const fimStr = new Date(hoje.getTime() - tzOffset).toISOString().slice(0, 10);

    const inicio = new Date(hoje.getTime() - dias * 24 * 60 * 60 * 1000);
    const inicioStr = new Date(inicio.getTime() - tzOffset)
      .toISOString()
      .slice(0, 10);

    setDataInicio(inicioStr);
    setDataFim(fimStr);
  };

  const metricas = dados?.metricas || {};
  const variacoes = dados?.variacoes || {};
  const alertas = dados?.alertas || { ALTA: 0, MEDIA: 0, BAIXA: 0, TOTAL: 0 };

  const renderIndicadorVariacao = (variacao, ehCusto = false) => {
    if (variacao === undefined || variacao === null) return null;
    const v = Number(variacao);
    if (isNaN(v) || v === 0) {
      return <span className={styles.variacaoEstavel}>- 0.0%</span>;
    }

    // Se for custo, subida é desfavorável (vermelho), descida é favorável (verde)
    const subiu = v > 0;
    const positivo = ehCusto ? !subiu : subiu;

    return (
      <span
        className={`${styles.variacao} ${
          positivo ? styles.variacaoFavoravel : styles.variacaoDesfavoravel
        }`}
        title={`Comparado com o período anterior equivalente`}
      >
        {subiu ? <ArrowUp size={12} weight="bold" /> : <ArrowDown size={12} weight="bold" />}
        {Math.abs(v).toFixed(1)}% vs anterior
      </span>
    );
  };

  return (
    <div className={styles.container}>
      <ToastRadix mensagem={mensagem} />
      <Cabecalho />

      <main className={styles.principal}>
        {/* CABEÇALHO */}
        <div className={styles.cabecalhoPage}>
          <div className={styles.tituloSection}>
            <div className={styles.iconeWrapper}>
              <Truck size={24} weight="fill" />
            </div>
            <div>
              <p className={styles.pageSubtitulo}>Controle Operacional & Logística</p>
              <h1 className={styles.pageTitulo}>Painel Geral de Frota</h1>
            </div>
          </div>

          <div className={styles.acoesCabecalho}>
            <button
              type="button"
              className={styles.botaoVoltar}
              onClick={() => navegar("/menu")}
              title="Voltar ao Menu Principal"
            >
              <ArrowLeft size={16} weight="bold" />
              Menu Principal
            </button>

            <button
              type="button"
              className={styles.botaoRecarregar}
              onClick={carregarDashboard}
              title="Atualizar métricas"
            >
              <ArrowClockwise size={16} weight="bold" />
            </button>
          </div>
        </div>

        {/* ALERTA CRÍTICO SE HOUVER ALERTAS PENDENTES */}
        {alertas.TOTAL > 0 && (
          <div
            className={styles.bannerAlerta}
            onClick={() => navegar("/alertas")}
            role="button"
            tabIndex={0}
          >
            <div className={styles.bannerAlertaInfo}>
              <Warning size={24} weight="bold" className={styles.bannerAlertaIcone} />
              <div>
                <strong>
                  Existem {alertas.TOTAL} alerta(s) operacional(is) pendente(s) de atenção!
                </strong>
                <p>
                  {alertas.ALTA > 0 && (
                    <span className={styles.alertaBadgeAlta}>
                      {alertas.ALTA} Urgente(s)
                    </span>
                  )}
                  {alertas.MEDIA > 0 && (
                    <span className={styles.alertaBadgeMedia}>
                      {alertas.MEDIA} Médio(s)
                    </span>
                  )}
                  {alertas.BAIXA > 0 && (
                    <span className={styles.alertaBadgeBaixa}>
                      {alertas.BAIXA} Informativo(s)
                    </span>
                  )}
                  Clique para conferir e resolver na Central de Alertas.
                </p>
              </div>
            </div>
            <button type="button" className={styles.bannerAlertaBotao}>
              Ver Alertas →
            </button>
          </div>
        )}

        {/* BARRA DE FILTROS DO PERÍODO E VEÍCULO */}
        <div className={styles.barraFiltros}>
          <div className={styles.filtrosEsquerda}>
            <select
              value={filtroVeiculo}
              onChange={(e) => setFiltroVeiculo(e.target.value)}
              className={styles.selectVeiculo}
            >
              <option value="">Toda a Frota (Todos os Veículos)</option>
              {veiculos.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.placa} - {v.marca} {v.modelo}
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

          <div className={styles.predefinicoes}>
            <button
              type="button"
              className={styles.botaoPredef}
              onClick={() => aplicarPredefinicao(7)}
            >
              Últimos 7 dias
            </button>
            <button
              type="button"
              className={styles.botaoPredef}
              onClick={() => aplicarPredefinicao(30)}
            >
              Últimos 30 dias
            </button>
            <button
              type="button"
              className={styles.botaoPredef}
              onClick={() => {
                setDataInicio("");
                setDataFim("");
              }}
            >
              Mês Atual
            </button>
          </div>
        </div>

        {/* GRID DE KPIS OPERACIONAIS */}
        <div className={styles.secaoTitulo}>
          <TrendUp size={20} weight="bold" />
          <h2>Indicadores Chave de Desempenho (KPIs)</h2>
        </div>

        <div className={styles.gridKpis}>
          {/* KM RODADOS */}
          <div className={styles.cardKpi}>
            <div className={styles.kpiCabecalho}>
              <span className={styles.kpiLabel}>KM Rodados</span>
              <div className={`${styles.kpiIcone} ${styles.iconeAzul}`}>
                <Gauge size={20} weight="bold" />
              </div>
            </div>
            <strong className={styles.kpiValor}>
              {formatarNumero(metricas.kmRodados, 1)} km
            </strong>
            <div className={styles.kpiRodape}>
              {renderIndicadorVariacao(variacoes.kmRodados, false)}
              <span className={styles.kpiSubinfo}>
                {metricas.quantidadeRotas || 0} rotas finalizadas
              </span>
            </div>
          </div>

          {/* CUSTO COMBUSTÍVEL */}
          <div className={styles.cardKpi}>
            <div className={styles.kpiCabecalho}>
              <span className={styles.kpiLabel}>Combustível</span>
              <div className={`${styles.kpiIcone} ${styles.iconeLaranja}`}>
                <GasPump size={20} weight="bold" />
              </div>
            </div>
            <strong className={styles.kpiValor}>
              {formatarMoeda(metricas.custoCombustivel)}
            </strong>
            <div className={styles.kpiRodape}>
              {renderIndicadorVariacao(variacoes.custoCombustivel, true)}
              <span className={styles.kpiSubinfo}>
                {formatarNumero(metricas.litrosCombustivel, 1)} litros abastecidos
              </span>
            </div>
          </div>

          {/* MÉDIA KM/L */}
          <div className={styles.cardKpi}>
            <div className={styles.kpiCabecalho}>
              <span className={styles.kpiLabel}>Consumo Médio</span>
              <div className={`${styles.kpiIcone} ${styles.iconeVerde}`}>
                <Drop size={20} weight="bold" />
              </div>
            </div>
            <strong className={styles.kpiValor}>
              {formatarNumero(metricas.mediaConsumoKmL, 2)} km/L
            </strong>
            <div className={styles.kpiRodape}>
              <span className={styles.kpiSubinfo}>
                Eficiência da frota no período
              </span>
            </div>
          </div>

          {/* CUSTO MANUTENÇÕES */}
          <div className={styles.cardKpi}>
            <div className={styles.kpiCabecalho}>
              <span className={styles.kpiLabel}>Manutenções</span>
              <div className={`${styles.kpiIcone} ${styles.iconeRoxo}`}>
                <Wrench size={20} weight="bold" />
              </div>
            </div>
            <strong className={styles.kpiValor}>
              {formatarMoeda(metricas.custoManutencaoTotal)}
            </strong>
            <div className={styles.kpiRodape}>
              {renderIndicadorVariacao(variacoes.custoManutencao, true)}
              <span className={styles.kpiSubinfo}>
                Prev: {formatarMoeda(metricas.custoManutencaoPeriodica)} | Corr: {formatarMoeda(metricas.custoManutencaoCorretiva)}
              </span>
            </div>
          </div>

          {/* CUSTO TOTAL DA FROTA */}
          <div className={styles.cardKpi}>
            <div className={styles.kpiCabecalho}>
              <span className={styles.kpiLabel}>Custo Total da Frota</span>
              <div className={`${styles.kpiIcone} ${styles.iconeVermelho}`}>
                <CurrencyDollar size={20} weight="bold" />
              </div>
            </div>
            <strong className={styles.kpiValor}>
              {formatarMoeda(metricas.custoTotalFrota)}
            </strong>
            <div className={styles.kpiRodape}>
              {renderIndicadorVariacao(variacoes.custoTotalFrota, true)}
              <span className={styles.kpiSubinfo}>
                Combustível + Manutenções
              </span>
            </div>
          </div>

          {/* CUSTO POR KM RODADO */}
          <div className={styles.cardKpi}>
            <div className={styles.kpiCabecalho}>
              <span className={styles.kpiLabel}>Custo por KM</span>
              <div className={`${styles.kpiIcone} ${styles.iconeAmarelo}`}>
                <ChartPie size={20} weight="bold" />
              </div>
            </div>
            <strong className={styles.kpiValor}>
              R$ {Number(metricas.custoPorKm || 0).toFixed(2)} / km
            </strong>
            <div className={styles.kpiRodape}>
              {renderIndicadorVariacao(variacoes.custoPorKm, true)}
              <span className={styles.kpiSubinfo}>
                Custo operacional direto por quilômetro
              </span>
            </div>
          </div>
        </div>

        {/* ATALHOS RÁPIDOS PARA OS SUBSISTEMAS */}
        <div className={styles.secaoTitulo} style={{ marginTop: 32 }}>
          <NavigationArrow size={20} weight="bold" />
          <h2>Módulos Operacionais & Subsistemas</h2>
        </div>

        <div className={styles.gridAtalhos}>
          <div
            className={styles.cardAtalho}
            onClick={() => navegar("/frota/veiculos")}
            role="button"
            tabIndex={0}
          >
            <div className={`${styles.atalhoIconeWrapper} ${styles.atalhoAzul}`}>
              <Truck size={28} weight="duotone" />
            </div>
            <div className={styles.atalhoConteudo}>
              <h3>Veículos da Frota</h3>
              <p>Cadastro, odômetro atual, motorista responsável e status operacional.</p>
            </div>
          </div>

          <div
            className={styles.cardAtalho}
            onClick={() => navegar("/frota/motoristas")}
            role="button"
            tabIndex={0}
          >
            <div className={`${styles.atalhoIconeWrapper} ${styles.atalhoVerde}`}>
              <Users size={28} weight="duotone" />
            </div>
            <div className={styles.atalhoConteudo}>
              <h3>Condutores & Motoristas</h3>
              <p>Controle de motoristas, ajudantes, contatos e documentos de condutores.</p>
            </div>
          </div>

          <div
            className={styles.cardAtalho}
            onClick={() => navegar("/frota/quilometragem")}
            role="button"
            tabIndex={0}
          >
            <div className={`${styles.atalhoIconeWrapper} ${styles.atalhoCiano}`}>
              <NavigationArrow size={28} weight="duotone" />
            </div>
            <div className={styles.atalhoConteudo}>
              <h3>Quilometragem & Rotas</h3>
              <p>Lançamento de viagens, KM inicial automático e detecção de desvios.</p>
            </div>
          </div>

          <div
            className={styles.cardAtalho}
            onClick={() => navegar("/frota/abastecimentos")}
            role="button"
            tabIndex={0}
          >
            <div className={`${styles.atalhoIconeWrapper} ${styles.atalhoLaranja}`}>
              <GasPump size={28} weight="duotone" />
            </div>
            <div className={styles.atalhoConteudo}>
              <h3>Abastecimentos</h3>
              <p>Registro de abastecimentos com cálculo de preço por litro e alertas de aumento.</p>
            </div>
          </div>

          <div
            className={styles.cardAtalho}
            onClick={() => navegar("/frota/manutencoes")}
            role="button"
            tabIndex={0}
          >
            <div className={`${styles.atalhoIconeWrapper} ${styles.atalhoRoxo}`}>
              <Wrench size={28} weight="duotone" />
            </div>
            <div className={styles.atalhoConteudo}>
              <h3>Manutenções & Oficinas</h3>
              <p>Preventivas programadas com contagem regressiva, corretivas e oficinas parceiras.</p>
            </div>
          </div>

          <div
            className={styles.cardAtalho}
            onClick={() => navegar("/frota/vencimentos")}
            role="button"
            tabIndex={0}
          >
            <div className={`${styles.atalhoIconeWrapper} ${styles.atalhoAmarelo}`}>
              <CalendarCheck size={28} weight="duotone" />
            </div>
            <div className={styles.atalhoConteudo}>
              <h3>Vencimentos & Seguros</h3>
              <p>Cronograma de vencimento de seguros, apólices, alvarás e documentos.</p>
            </div>
          </div>

          <div
            className={styles.cardAtalho}
            onClick={() => navegar("/frota/relatorios")}
            role="button"
            tabIndex={0}
          >
            <div className={`${styles.atalhoIconeWrapper} ${styles.atalhoCinza}`}>
              <FileText size={28} weight="duotone" />
            </div>
            <div className={styles.atalhoConteudo}>
              <h3>Relatórios & Exportação CSV</h3>
              <p>6 relatórios operacionais da frota com filtros e exportação direta em planilha.</p>
            </div>
          </div>

          <div
            className={styles.cardAtalho}
            onClick={() => navegar("/alertas")}
            role="button"
            tabIndex={0}
          >
            <div className={`${styles.atalhoIconeWrapper} ${styles.atalhoVermelho}`}>
              <Warning size={28} weight="duotone" />
            </div>
            <div className={styles.atalhoConteudo}>
              <h3>Central de Alertas</h3>
              <p>Notificações automáticas de manutenção vencida, seguros e aumento abusivo de preço.</p>
            </div>
          </div>
        </div>
      </main>

      <Rodape />
    </div>
  );
}

function Drop(props) {
  return (
    <svg width={props.size || 16} height={props.size || 16} viewBox="0 0 256 256" fill="currentColor">
      <path d="M174.5,74.75,133.66,27.52a8,8,0,0,0-11.32,0L81.5,74.75A96,96,0,1,0,174.5,74.75ZM128,208a80,80,0,0,1-80-80c0-26.68,14.61-55.8,40.1-82.08L128,40.82l39.9,45.1C193.39,112.2,208,141.32,208,128A80,80,0,0,1,128,208Z" />
    </svg>
  );
}
