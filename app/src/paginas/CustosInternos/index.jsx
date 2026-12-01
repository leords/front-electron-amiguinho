import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Cabecalho from "../../componentes/Cabecalho";
import Rodape from "../../componentes/Rodape";
import { ToastRadix } from "../../componentes/ui/notificacao/notificacao";
import { usarToast } from "../../componentes/Context/toastContext";
import {
  listarCustosInternos,
  registrarCustoInterno,
} from "../../operadores/API/custoInterno/custosInternos.js";
import { obterRelatorioFrota } from "../../operadores/API/frota/dashboard.js";
import styles from "./styles.module.css";
import {
  Receipt,
  PlusCircle,
  MagnifyingGlass,
  ArrowClockwise,
  ArrowLeft,
  Calendar,
  CurrencyDollar,
  Tag,
  User,
  Buildings,
  Pen,
  X,
  FloppyDisk,
  DownloadSimple,
  ChartBar,
  ChartPie,
  CalendarBlank,
} from "@phosphor-icons/react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

function formatarMoeda(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function formatarData(dataIso) {
  if (!dataIso) return "-";
  const [ano, mes, dia] = dataIso.slice(0, 10).split("-");
  return `${dia}/${mes}/${ano}`;
}

const CATEGORIAS_CONFIG = {
  MANUTENCAO: { nome: "Manutenção Predial / Estrutural", cor: "azul", hex: "#1971c2" },
  LIMPEZA: { nome: "Limpeza & Copa", cor: "ciano", hex: "#0c8599" },
  MATERIAIS_DE_SERVICO: { nome: "Materiais de Serviço e Escritório", cor: "verde", hex: "#2f9e44" },
  ALIMENTACAO: { nome: "Alimentação & Refeições", cor: "laranja", hex: "#e8590c" },
  AJUDA_DE_CUSTO: { nome: "Ajuda de Custo", cor: "azul", hex: "#4263eb" },
  BONIFICACAO: { nome: "Bonificação & Prêmios", cor: "verde", hex: "#37b24d" },
  CAMPANHAS_DE_VENDA: { nome: "Campanhas de Venda", cor: "laranja", hex: "#f76707" },
  SORTEIO: { nome: "Sorteios", cor: "ciano", hex: "#15aabf" },
  DOACAO: { nome: "Doações", cor: "cinza", hex: "#7048e8" },
  OUTROS: { nome: "Outras Despesas", cor: "cinza", hex: "#868e96" },
};

const NOMES_MESES = [
  "Jan", "Fev", "Mar", "Abr", "Mai", "Jun",
  "Jul", "Ago", "Set", "Out", "Nov", "Dez",
];

const PALETA_CORES = [
  "#1971c2", "#2f9e44", "#e8590c", "#7048e8",
  "#0c8599", "#f76707", "#37b24d", "#d6336c",
  "#4263eb", "#868e96",
];

function TooltipCustosMensais({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const dado = payload[0]?.payload;
  return (
    <div className={styles.tooltip}>
      <p className={styles.tooltipLabel}>Mês {dado?.mes || label}</p>
      <p className={styles.tooltipValor}>
        {formatarMoeda(payload[0]?.value ?? 0)}
      </p>
      <p className={styles.tooltipSub}>
        {payload[1]?.value ?? 0} lançamento{payload[1]?.value > 1 ? "s" : ""}
      </p>
    </div>
  );
}

function CustomTooltipCategoria({ active, payload }) {
  if (active && payload && payload.length) {
    const dado = payload[0].payload;
    return (
      <div className={styles.tooltipCustom}>
        <p className={styles.tooltipTitulo}>{dado.nome}</p>
        <p className={styles.tooltipValor}>{formatarMoeda(dado.valor)}</p>
        <p className={styles.tooltipPercentualBadge}>
          {dado.percentual}% do total
        </p>
      </div>
    );
  }
  return null;
}

export default function CustosInternos() {
  const navegar = useNavigate();
  const { mensagem, setMensagem } = usarToast();

  const [custos, setCustos] = useState([]);
  const [totalGeral, setTotalGeral] = useState(0);
  const [carregando, setCarregando] = useState(true);

  const [filtroCategoria, setFiltroCategoria] = useState("TODAS");
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");
  const [busca, setBusca] = useState("");

  const [modalNovo, setModalNovo] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [exportandoCsv, setExportandoCsv] = useState(false);

  const tratarExportarCsv = async () => {
    setExportandoCsv(true);
    try {
      const params = {
        tipoRelatorio: "CUSTOS_INTERNOS",
        formato: "csv",
      };
      if (dataInicio) params.dataInicio = dataInicio;
      if (dataFim) params.dataFim = dataFim;

      const blob = await obterRelatorioFrota(params);

      const url = window.URL.createObjectURL(
        new Blob([blob], { type: "text/csv;charset=utf-8;" })
      );
      const link = document.createElement("a");
      link.href = url;
      const dataStr = new Date().toISOString().slice(0, 10);
      link.setAttribute("download", `relatorio_custos_internos_${dataStr}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      setMensagem({
        tipo: "sucesso",
        texto: "Planilha de custos internos exportada com sucesso!",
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

  const [form, setForm] = useState({
    categoria: "MANUTENCAO",
    valor: "",
    data: new Date().toISOString().slice(0, 10),
    descricao: "",
    observacao: "",
  });

  const carregarCustos = useCallback(async () => {
    setCarregando(true);
    try {
      const params = {};
      if (filtroCategoria !== "TODAS") params.categoria = filtroCategoria;
      if (dataInicio) params.dataInicio = dataInicio;
      if (dataFim) params.dataFim = dataFim;

      const resposta = await listarCustosInternos(params);
      const lista = resposta?.custos || resposta?.resultado?.custos || [];
      const total = resposta?.totalGeral || resposta?.resultado?.totalGeral || 0;

      setCustos(Array.isArray(lista) ? lista : []);
      setTotalGeral(Number(total || 0));
    } catch (error) {
      console.error("Erro ao carregar custos internos:", error);
      setCustos([]);
      setTotalGeral(0);
    } finally {
      setCarregando(false);
    }
  }, [filtroCategoria, dataInicio, dataFim]);

  useEffect(() => {
    carregarCustos();
  }, [carregarCustos]);

  const custosFiltrados = useMemo(() => {
    return custos.filter((c) => {
      if (!busca.trim()) return true;
      const b = busca.toLowerCase();
      return (
        c.descricao?.toLowerCase().includes(b) ||
        c.observacao?.toLowerCase().includes(b) ||
        c.usuario?.nome?.toLowerCase().includes(b)
      );
    });
  }, [custos, busca]);

  // Totalizadores por categoria calculados a partir dos dados filtrados
  const totaisPorCategoria = useMemo(() => {
    const mapa = {
      MANUTENCAO: 0,
      LIMPEZA: 0,
      MATERIAIS_DE_SERVICO: 0,
      ALIMENTACAO: 0,
      OUTROS: 0,
    };

    let soma = 0;
    custosFiltrados.forEach((c) => {
      const v = Number(c.valor || 0);
      soma += v;
      if (mapa[c.categoria] !== undefined) {
        mapa[c.categoria] += v;
      } else {
        mapa.OUTROS += v;
      }
    });

    return { mapa, soma };
  }, [custosFiltrados]);

  // Agrupamento mês a mês para o Gráfico Mensal (BarChart)
  const dadosMensais = useMemo(() => {
    const mapa = {};
    custosFiltrados.forEach((c) => {
      if (!c.data) return;
      const chave = String(c.data).slice(0, 7); // Formato YYYY-MM
      if (!chave || chave.length < 7) return;

      if (!mapa[chave]) {
        const [ano, mes] = chave.split("-");
        const mesNum = parseInt(mes, 10);
        const rotulo = `${NOMES_MESES[mesNum - 1] || mes}/${ano.slice(2)}`;
        mapa[chave] = { chave, mes: rotulo, total: 0, quantidade: 0 };
      }
      mapa[chave].total += Number(c.valor || 0);
      mapa[chave].quantidade += 1;
    });

    return Object.values(mapa)
      .sort((a, b) => a.chave.localeCompare(b.chave))
      .map((item) => ({
        ...item,
        totalGasto: Number(item.total.toFixed(2)),
        quantidadeLancamentos: item.quantidade,
      }));
  }, [custosFiltrados]);

  // Distribuição por categoria (% e Total R$) para o Gráfico de Pizza/Rosca
  const dadosCategorias = useMemo(() => {
    const somaTotal = custosFiltrados.reduce((acc, c) => acc + Number(c.valor || 0), 0);
    if (somaTotal <= 0) return [];

    const mapa = {};
    custosFiltrados.forEach((c) => {
      const cat = c.categoria || "OUTROS";
      if (!mapa[cat]) {
        const cfg = CATEGORIAS_CONFIG[cat] || {
          nome: cat,
          hex: "#868e96",
        };
        mapa[cat] = {
          categoria: cat,
          nome: cfg.nome,
          valor: 0,
          cor: cfg.hex || "#868e96",
        };
      }
      mapa[cat].valor += Number(c.valor || 0);
    });

    return Object.values(mapa)
      .map((item) => ({
        ...item,
        valor: Number(item.valor.toFixed(2)),
        percentual: Number(((item.valor / somaTotal) * 100).toFixed(1)),
      }))
      .sort((a, b) => b.valor - a.valor);
  }, [custosFiltrados]);

  const tratarSalvar = async (e) => {
    e.preventDefault();
    if (!form.descricao || !form.valor || Number(form.valor) <= 0) {
      setMensagem({ tipo: "erro", texto: "Preencha a descrição e um valor maior que zero" });
      return;
    }

    setSalvando(true);
    try {
      await registrarCustoInterno({
        categoria: form.categoria,
        valor: Number(form.valor),
        data: form.data,
        descricao: form.descricao.trim(),
        observacao: form.observacao.trim() || undefined,
      });

      setMensagem({ tipo: "sucesso", texto: "Custo interno registrado com sucesso!" });
      setModalNovo(false);
      setForm({
        categoria: "MANUTENCAO_PREDIAL",
        valor: "",
        data: new Date().toISOString().slice(0, 10),
        descricao: "",
        observacao: "",
      });
      carregarCustos();
    } catch (err) {
      setMensagem({ tipo: "erro", texto: err.message });
    } finally {
      setSalvando(false);
    }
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
              <Receipt size={24} weight="fill" />
            </div>
            <div>
              <p className={styles.pageSubtitulo}>Controle Operacional</p>
              <h1 className={styles.pageTitulo}>Custos Internos & Administrativos</h1>
            </div>
          </div>

          <div className={styles.acoesCabecalho}>
            <button
              type="button"
              className={styles.botaoVoltar}
              onClick={() => navegar("/gestao")}
              title="Voltar ao menu de Gestão"
            >
              <ArrowLeft size={16} weight="bold" />
              Gestão
            </button>

            <button
              type="button"
              className={styles.botaoRecarregar}
              onClick={carregarCustos}
              title="Atualizar lista"
            >
              <ArrowClockwise size={16} weight="bold" />
            </button>

            <button
              type="button"
              className={styles.botaoExportar}
              onClick={tratarExportarCsv}
              disabled={exportandoCsv}
              title="Exportar custos do período em planilha CSV"
            >
              {exportandoCsv ? (
                <ArrowClockwise size={18} className={styles.girando} />
              ) : (
                <DownloadSimple size={18} weight="bold" />
              )}
              {exportandoCsv ? "Exportando..." : "Exportar CSV"}
            </button>

            <button
              type="button"
              className={styles.botaoNovo}
              onClick={() => setModalNovo(true)}
            >
              <PlusCircle size={18} weight="bold" />
              Lançar Custo
            </button>
          </div>
        </div>

        {/* CARDS RESUMO POR CATEGORIA */}
        <div className={styles.gridResumo}>
          <div className={`${styles.cardResumo} ${styles.cardTotalGeral}`}>
            <span className={styles.cardLabel}>Total de Despesas</span>
            <strong className={styles.cardValor}>
              {formatarMoeda(totaisPorCategoria.soma)}
            </strong>
          </div>
          <div className={styles.cardResumo}>
            <span className={styles.cardLabel}>Manutenção</span>
            <strong className={styles.cardValor}>
              {formatarMoeda(totaisPorCategoria.mapa.MANUTENCAO)}
            </strong>
          </div>
          <div className={styles.cardResumo}>
            <span className={styles.cardLabel}>Limpeza & Copa</span>
            <strong className={styles.cardValor}>
              {formatarMoeda(totaisPorCategoria.mapa.LIMPEZA)}
            </strong>
          </div>
          <div className={styles.cardResumo}>
            <span className={styles.cardLabel}>Materiais & Escritório</span>
            <strong className={styles.cardValor}>
              {formatarMoeda(totaisPorCategoria.mapa.MATERIAIS_DE_SERVICO)}
            </strong>
          </div>
          <div className={styles.cardResumo}>
            <span className={styles.cardLabel}>Alimentação</span>
            <strong className={styles.cardValor}>
              {formatarMoeda(totaisPorCategoria.mapa.ALIMENTACAO)}
            </strong>
          </div>
        </div>

        {/* BARRA DE FILTROS */}
        <div className={styles.barraFiltros}>
          <div className={styles.campoBuscaWrapper}>
            <MagnifyingGlass size={18} className={styles.iconeBusca} />
            <input
              type="text"
              placeholder="Buscar por descrição, lançamento ou responsável..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className={styles.inputBusca}
            />
          </div>

          <div className={styles.filtrosSelect}>
            <select
              value={filtroCategoria}
              onChange={(e) => setFiltroCategoria(e.target.value)}
              className={styles.selectFiltro}
            >
              <option value="TODAS">Todas as Categorias</option>
              <option value="MANUTENCAO">Manutenção Predial / Estrutural</option>
              <option value="LIMPEZA">Limpeza & Copa</option>
              <option value="MATERIAIS_DE_SERVICO">Materiais de Serviço e Escritório</option>
              <option value="ALIMENTACAO">Alimentação & Refeições</option>
              <option value="AJUDA_DE_CUSTO">Ajuda de Custo</option>
              <option value="BONIFICACAO">Bonificação & Prêmios</option>
              <option value="CAMPANHAS_DE_VENDA">Campanhas de Venda</option>
              <option value="SORTEIO">Sorteios</option>
              <option value="DOACAO">Doações</option>
              <option value="OUTROS">Outras Despesas</option>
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

        {/* SEÇÃO DE GRÁFICOS: EVOLUÇÃO MENSAL E DISTRIBUIÇÃO POR CATEGORIA */}
        <div className={styles.secaoGraficos}>
          {/* GRÁFICO 1: EVOLUÇÃO MENSAL DE CUSTOS (ESTILO DASHBOARD: ÁREA GRADIENTE + LANÇAMENTOS) */}
          <div className={styles.cardGrafico}>
            <div className={styles.cardHeader}>
              <div className={styles.cardHeaderTitle}>
                <CalendarBlank
                  size={18}
                  weight="bold"
                  className={styles.cardHeaderIcon}
                />
                <h2>Evolução mensal de custos</h2>
              </div>
              <span className={styles.cardBadge}>
                {dadosMensais.length} {dadosMensais.length === 1 ? "mês com custos" : "meses com custos"}
              </span>
            </div>

            <div className={styles.corpoGrafico}>
              {dadosMensais.length === 0 ? (
                <div className={styles.vazioGrafico}>Sem custos registrados no período</div>
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <AreaChart
                    data={dadosMensais}
                    margin={{ top: 6, right: 16, left: 0, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="gradCustosMensais" x1="0" y1="0" x2="0" y2="1">
                        <stop
                          offset="5%"
                          stopColor="#1971c2"
                          stopOpacity={0.25}
                        />
                        <stop offset="95%" stopColor="#1971c2" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#f1f3f5"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="mes"
                      tick={{ fontSize: 11, fill: "#868e96" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={(v) => `R$${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`}
                      tick={{ fontSize: 11, fill: "#868e96" }}
                      axisLine={false}
                      tickLine={false}
                      width={52}
                    />
                    <Tooltip content={<TooltipCustosMensais />} />
                    <Area
                      type="monotone"
                      dataKey="totalGasto"
                      stroke="#1971c2"
                      strokeWidth={2.5}
                      fill="url(#gradCustosMensais)"
                    />
                    <Area
                      type="monotone"
                      dataKey="quantidadeLancamentos"
                      stroke="#adb5bd"
                      strokeWidth={1.5}
                      fill="none"
                      strokeDasharray="4 3"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className={styles.legendaGrafico}>
              <span className={styles.legendaItem} style={{ color: "#1971c2" }}>
                — Total Gasto
              </span>
              <span className={styles.legendaItem} data-cor="gray">
                - - Lançamentos
              </span>
            </div>
          </div>

          {/* GRÁFICO 2: TOTAL R$ E % GASTO POR CATEGORIA */}
          <div className={styles.cardGrafico}>
            <div className={styles.cardHeader}>
              <div className={styles.cardHeaderTitle}>
                <ChartPie
                  size={18}
                  weight="bold"
                  className={styles.cardHeaderIcon}
                  style={{ color: "#e8590c" }}
                />
                <h2>Distribuição por categoria</h2>
              </div>
              <span
                className={styles.cardBadge}
                style={{
                  background: "#fff4e6",
                  color: "#e8590c",
                  borderColor: "#ffd8a8",
                }}
              >
                {dadosCategorias.length}{" "}
                {dadosCategorias.length === 1 ? "categoria" : "categorias"}
              </span>
            </div>

            <div className={styles.corpoGrafico}>
              {dadosCategorias.length === 0 ? (
                <div className={styles.graficoVazio}>
                  <p>Sem dados suficientes para exibir o gráfico por categoria.</p>
                </div>
              ) : (
                <div className={styles.conteudoPizza}>
                  <div className={styles.pizzaWrapper}>
                    <ResponsiveContainer width="100%" height={240}>
                      <PieChart>
                        <Pie
                          data={dadosCategorias}
                          dataKey="valor"
                          nameKey="nome"
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={85}
                          paddingAngle={3}
                        >
                          {dadosCategorias.map((entry, index) => (
                            <Cell
                              key={`cell-${index}`}
                              fill={entry.cor || PALETA_CORES[index % PALETA_CORES.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip content={<CustomTooltipCategoria />} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className={styles.legendaCategorias}>
                    {dadosCategorias.map((cat, idx) => (
                      <div key={cat.categoria} className={styles.itemLegenda}>
                        <div className={styles.legendaInfo}>
                          <span
                            className={styles.pontoCor}
                            style={{
                              backgroundColor:
                                cat.cor || PALETA_CORES[idx % PALETA_CORES.length],
                            }}
                          />
                          <span className={styles.legendaNome} title={cat.nome}>
                            {cat.nome}
                          </span>
                        </div>
                        <div className={styles.legendaValores}>
                          <strong className={styles.legendaValor}>
                            {formatarMoeda(cat.valor)}
                          </strong>
                          <span className={styles.legendaPercentual}>
                            {cat.percentual}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* TABELA DE CUSTOS */}
        <div className={styles.tabelaWrapper}>
          {carregando ? (
            <div className={styles.estadoVazio}>
              <ArrowClockwise size={32} className={styles.girando} />
              <p>Carregando custos internos...</p>
            </div>
          ) : custosFiltrados.length === 0 ? (
            <div className={styles.estadoVazio}>
              <Receipt size={48} weight="duotone" />
              <p>Nenhum custo interno encontrado para os filtros selecionados.</p>
            </div>
          ) : (
            <table className={styles.tabela}>
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Categoria</th>
                  <th>Descrição</th>
                  <th>Valor Total</th>
                  <th>Lançado Por</th>
                  <th>Observação</th>
                </tr>
              </thead>
              <tbody>
                {custosFiltrados.map((c) => {
                  const cfg = CATEGORIAS_CONFIG[c.categoria] || {
                    nome: c.categoria,
                    cor: "cinza",
                  };

                  return (
                    <tr key={c.id}>
                      <td>
                        <span className={styles.colunaData}>{formatarData(c.data)}</span>
                      </td>
                      <td>
                        <span className={`${styles.badgeCategoria} ${styles[`cor_${cfg.cor}`]}`}>
                          <Tag size={13} style={{ marginRight: 4 }} />
                          {cfg.nome}
                        </span>
                      </td>
                      <td>
                        <strong className={styles.colunaDescricao}>{c.descricao}</strong>
                      </td>
                      <td>
                        <strong className={styles.colunaValor}>{formatarMoeda(c.valor)}</strong>
                      </td>
                      <td>
                        <span className={styles.colunaTexto}>
                          <User size={14} style={{ verticalAlign: "middle", marginRight: 4 }} />
                          {c.usuario?.nome || "Sistema / Admin"}
                        </span>
                      </td>
                      <td>
                        <span className={styles.colunaObservacao} title={c.observacao || ""}>
                          {c.observacao || "-"}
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

      {/* MODAL: NOVO CUSTO INTERNO */}
      {modalNovo && (
        <div className={styles.modalOverlay} onClick={() => setModalNovo(false)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>Lançar Novo Custo / Despesa Interna</h3>
              <button
                type="button"
                className={styles.botaoFechar}
                onClick={() => setModalNovo(false)}
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={tratarSalvar} className={styles.modalForm}>
              <div className={styles.gridDois}>
                <div className={styles.formGrupo}>
                  <label>Categoria de Despesa *</label>
                  <select
                    value={form.categoria}
                    onChange={(e) => setForm({ ...form, categoria: e.target.value })}
                    className={styles.modalSelect}
                    required
                  >
                    <option value="MANUTENCAO">Manutenção Predial / Estrutural</option>
                    <option value="LIMPEZA">Limpeza & Copa</option>
                    <option value="MATERIAIS_DE_SERVICO">Materiais de Serviço e Escritório</option>
                    <option value="ALIMENTACAO">Alimentação & Refeições</option>
                    <option value="AJUDA_DE_CUSTO">Ajuda de Custo</option>
                    <option value="BONIFICACAO">Bonificação & Prêmios</option>
                    <option value="CAMPANHAS_DE_VENDA">Campanhas de Venda</option>
                    <option value="SORTEIO">Sorteios</option>
                    <option value="DOACAO">Doações</option>
                    <option value="OUTROS">Outras Despesas</option>
                  </select>
                </div>
                <div className={styles.formGrupo}>
                  <label>Data *</label>
                  <input
                    type="date"
                    value={form.data}
                    onChange={(e) => setForm({ ...form, data: e.target.value })}
                    className={styles.modalInput}
                    required
                  />
                </div>
              </div>

              <div className={styles.formGrupo}>
                <label>Valor da Despesa (R$) *</label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="Ex: 180.50"
                  value={form.valor}
                  onChange={(e) => setForm({ ...form, valor: e.target.value })}
                  className={styles.modalInput}
                  required
                />
              </div>

              <div className={styles.formGrupo}>
                <label>Descrição do Item / Serviço *</label>
                <input
                  type="text"
                  placeholder="Ex: Compra de bobinas térmicas para o balcão"
                  value={form.descricao}
                  onChange={(e) => setForm({ ...form, descricao: e.target.value })}
                  className={styles.modalInput}
                  required
                />
              </div>

              <div className={styles.formGrupo}>
                <label>Observação / Fornecedor</label>
                <textarea
                  rows={2}
                  placeholder="Nota fiscal nº, fornecedor local..."
                  value={form.observacao}
                  onChange={(e) => setForm({ ...form, observacao: e.target.value })}
                  className={styles.modalTextarea}
                />
              </div>

              <div className={styles.modalRodape}>
                <button
                  type="button"
                  className={styles.botaoCancelar}
                  onClick={() => setModalNovo(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className={styles.botaoSalvar} disabled={salvando}>
                  <FloppyDisk size={18} /> {salvando ? "Salvando..." : "Salvar Custo"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Rodape />
    </div>
  );
}
