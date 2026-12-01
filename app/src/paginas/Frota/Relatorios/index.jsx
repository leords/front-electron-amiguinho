import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Cabecalho from "../../../componentes/Cabecalho";
import Rodape from "../../../componentes/Rodape";
import { ToastRadix } from "../../../componentes/ui/notificacao/notificacao";
import { usarToast } from "../../../componentes/Context/toastContext";
import { obterRelatorioFrota } from "../../../operadores/API/frota/dashboard.js";
import { useVeiculosFrota } from "../../../hooks/useVeiculosFrota.js";
import styles from "./styles.module.css";
import {
  FileText,
  DownloadSimple,
  Table,
  ArrowLeft,
  ArrowClockwise,
  MagnifyingGlass,
  CheckCircle,
  WarningCircle,
  Truck,
  GasPump,
  Wrench,
  NavigationArrow,
  CalendarCheck,
  ChartBar,
} from "@phosphor-icons/react";

const RELATORIOS_DISPONIVEIS = [
  {
    tipo: "CUSTOS_POR_VEICULO",
    titulo: "1. Custos Consolidados por Veículo",
    descricao: "KM rodado, gastos com combustível, manutenções, custo total e custo/km por veículo.",
    icone: Truck,
  },
  {
    tipo: "ABASTECIMENTOS",
    titulo: "2. Histórico Analítico de Abastecimentos",
    descricao: "Postos, litros abastecidos, preços do litro, valores totais e odômetro da frota.",
    icone: GasPump,
  },
  {
    tipo: "MANUTENCOES",
    titulo: "3. Manutenções Preventivas e Corretivas",
    descricao: "Peças, mão de obra, oficinas mecânicas parceiras, tipo de serviço e valores investidos.",
    icone: Wrench,
  },
  {
    tipo: "KM_RODADOS",
    titulo: "4. Quilometragem e Desvios de Rota",
    descricao: "Controle de viagens, odômetro inicial e final, KM previsto e percentual de desvio.",
    icone: NavigationArrow,
  },
  {
    tipo: "VENCIMENTOS",
    titulo: "5. Vencimentos de Seguros e Documentos",
    descricao: "Prazos de seguros Allianz, licenciamentos, IPVA, alvarás e laudos veiculares.",
    icone: CalendarCheck,
  },
  {
    tipo: "HISTORICO_GERAL_VEICULO",
    titulo: "6. Histórico Geral do Veículo (Consolidado)",
    descricao: "Raio-X completo com somatório de rotas, combustível e manutenções do veículo selecionado.",
    icone: ChartBar,
    requerVeiculo: true,
  },
];

export default function RelatoriosFrota() {
  const navegar = useNavigate();
  const { mensagem, setMensagem } = usarToast();
  const { veiculos } = useVeiculosFrota();

  const [tipoSelecionado, setTipoSelecionado] = useState("CUSTOS_POR_VEICULO");
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");
  const [veiculoId, setVeiculoId] = useState("");

  const [carregandoVisualizacao, setCarregandoVisualizacao] = useState(false);
  const [exportandoCsv, setExportandoCsv] = useState(false);
  const [dadosTabela, setDadosTabela] = useState(null);

  const infoRelatorio = RELATORIOS_DISPONIVEIS.find((r) => r.tipo === tipoSelecionado);

  const validarFiltros = () => {
    if (infoRelatorio?.requerVeiculo && !veiculoId) {
      setMensagem({
        tipo: "erro",
        texto: "Este relatório exige a seleção de um veículo específico.",
      });
      return false;
    }
    return true;
  };

  const tratarVisualizar = async () => {
    if (!validarFiltros()) return;

    setCarregandoVisualizacao(true);
    setDadosTabela(null);
    try {
      const params = {
        tipoRelatorio: tipoSelecionado,
        formato: "json",
      };
      if (dataInicio) params.dataInicio = dataInicio;
      if (dataFim) params.dataFim = dataFim;
      if (veiculoId) params.veiculoId = veiculoId;

      const resposta = await obterRelatorioFrota(params);
      const res = resposta?.resultado;
      if (res && Array.isArray(res.dados)) {
        setDadosTabela(res.dados);
        setMensagem({
          tipo: "sucesso",
          texto: `Relatório carregado: ${res.totalRegistros} registro(s) encontrado(s).`,
        });
      } else {
        setDadosTabela([]);
        setMensagem({
          tipo: "alerta",
          texto: "Nenhum dado encontrado para os filtros selecionados.",
        });
      }
    } catch (error) {
      setMensagem({
        tipo: "erro",
        texto: error.message || "Erro ao consultar relatório",
      });
      setDadosTabela([]);
    } finally {
      setCarregandoVisualizacao(false);
    }
  };

  const tratarExportarCsv = async () => {
    if (!validarFiltros()) return;

    setExportandoCsv(true);
    try {
      const params = {
        tipoRelatorio: tipoSelecionado,
        formato: "csv",
      };
      if (dataInicio) params.dataInicio = dataInicio;
      if (dataFim) params.dataFim = dataFim;
      if (veiculoId) params.veiculoId = veiculoId;

      const blob = await obterRelatorioFrota(params);

      const url = window.URL.createObjectURL(
        new Blob([blob], { type: "text/csv;charset=utf-8;" })
      );
      const link = document.createElement("a");
      link.href = url;
      const dataStr = new Date().toISOString().slice(0, 10);
      link.setAttribute(
        "download",
        `relatorio_${tipoSelecionado.toLowerCase()}_${dataStr}.csv`
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      setMensagem({
        tipo: "sucesso",
        texto: "Planilha CSV exportada com sucesso!",
      });
    } catch (error) {
      setMensagem({
        tipo: "erro",
        texto: error.message || "Erro ao exportar planilha CSV",
      });
    } finally {
      setExportandoCsv(false);
    }
  };

  // Gerar colunas dinâmicas a partir do primeiro registro retornado
  const colunasTabela = dadosTabela && dadosTabela.length > 0
    ? Object.keys(dadosTabela[0])
    : [];

  return (
    <div className={styles.container}>
      <ToastRadix mensagem={mensagem} />
      <Cabecalho />

      <main className={styles.principal}>
        {/* CABEÇALHO */}
        <div className={styles.cabecalhoPage}>
          <div className={styles.tituloSection}>
            <div className={styles.iconeWrapper}>
              <FileText size={24} weight="fill" />
            </div>
            <div>
              <p className={styles.pageSubtitulo}>Gestão de Frota</p>
              <h1 className={styles.pageTitulo}>Relatórios Operacionais & Exportação CSV</h1>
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
          </div>
        </div>

        {/* GRID DE SELEÇÃO DOS 8 RELATÓRIOS */}
        <div className={styles.gridCardsRelatorios}>
          {RELATORIOS_DISPONIVEIS.map((r) => {
            const Icone = r.icone;
            const selecionado = r.tipo === tipoSelecionado;

            return (
              <div
                key={r.tipo}
                className={`${styles.cardRelatorio} ${selecionado ? styles.cardRelatorioAtivo : ""}`}
                onClick={() => {
                  setTipoSelecionado(r.tipo);
                  setDadosTabela(null);
                }}
                role="button"
                tabIndex={0}
              >
                <div className={styles.cardHeader}>
                  <div className={styles.cardIcone}>
                    <Icone size={20} weight="bold" />
                  </div>
                  <strong className={styles.cardTitulo}>{r.titulo}</strong>
                </div>
                <p className={styles.cardDescricao}>{r.descricao}</p>
              </div>
            );
          })}
        </div>

        {/* PAINEL DE FILTROS E AÇÕES DO RELATÓRIO SELECIONADO */}
        <div className={styles.painelFiltros}>
          <div className={styles.painelHeader}>
            <div className={styles.painelTitulo}>
              <Table size={20} weight="bold" />
              <h3>Parâmetros de Consulta: {infoRelatorio?.titulo}</h3>
            </div>
          </div>

          <div className={styles.filtrosForm}>
            <div className={styles.campo}>
              <label>Data Inicial</label>
              <input
                type="date"
                value={dataInicio}
                onChange={(e) => setDataInicio(e.target.value)}
                className={styles.input}
              />
            </div>

            <div className={styles.campo}>
              <label>Data Final</label>
              <input
                type="date"
                value={dataFim}
                onChange={(e) => setDataFim(e.target.value)}
                className={styles.input}
              />
            </div>

            <div className={styles.campo}>
              <label>
                Veículo {infoRelatorio?.requerVeiculo ? "(Obrigatório *)" : "(Opcional)"}
              </label>
              <select
                value={veiculoId}
                onChange={(e) => setVeiculoId(e.target.value)}
                className={styles.select}
              >
                <option value="">
                  {infoRelatorio?.requerVeiculo
                    ? "Selecione um veículo..."
                    : "Todos os Veículos"}
                </option>
                {veiculos.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.placa} - {v.marca} {v.modelo}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.botoesAcao}>
              <button
                type="button"
                className={styles.botaoVisualizar}
                onClick={tratarVisualizar}
                disabled={carregandoVisualizacao}
              >
                {carregandoVisualizacao ? (
                  <ArrowClockwise size={16} className={styles.girando} />
                ) : (
                  <MagnifyingGlass size={16} weight="bold" />
                )}
                {carregandoVisualizacao ? "Consultando..." : "Visualizar Dados"}
              </button>

              <button
                type="button"
                className={styles.botaoExportarCsv}
                onClick={tratarExportarCsv}
                disabled={exportandoCsv}
              >
                {exportandoCsv ? (
                  <ArrowClockwise size={16} className={styles.girando} />
                ) : (
                  <DownloadSimple size={16} weight="bold" />
                )}
                {exportandoCsv ? "Gerando..." : "Exportar Planilha CSV"}
              </button>
            </div>
          </div>
        </div>

        {/* TABELA DE PRÉ-VISUALIZAÇÃO DOS DADOS */}
        {dadosTabela !== null && (
          <div className={styles.tabelaWrapper}>
            <div className={styles.tabelaHeaderInfo}>
              <strong>Pré-Visualização ({dadosTabela.length} linha(s))</strong>
              <small>Exportação CSV recomendada para relatórios volumosos.</small>
            </div>

            {dadosTabela.length === 0 ? (
              <div className={styles.estadoVazio}>
                <WarningCircle size={40} weight="duotone" />
                <p>Nenhum registro encontrado para este filtro.</p>
              </div>
            ) : (
              <div className={styles.tabelaScroll}>
                <table className={styles.tabela}>
                  <thead>
                    <tr>
                      {colunasTabela.map((col) => (
                        <th key={col}>{col}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {dadosTabela.map((linha, idx) => (
                      <tr key={idx}>
                        {colunasTabela.map((col) => (
                          <td key={col}>
                            {typeof linha[col] === "object" && linha[col] !== null
                              ? JSON.stringify(linha[col])
                              : String(linha[col] ?? "-")}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </main>

      <Rodape />
    </div>
  );
}
