import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Cabecalho from "../../componentes/Cabecalho";
import Rodape from "../../componentes/Rodape";
import { ToastRadix } from "../../componentes/ui/notificacao/notificacao";
import { usarToast } from "../../componentes/Context/toastContext";
import {
  listarAlertasOperacionais,
  resolverAlertaOperacional,
} from "../../operadores/API/alerta/alertas.js";
import styles from "./styles.module.css";
import {
  Warning,
  CheckCircle,
  XCircle,
  ArrowClockwise,
  ArrowLeft,
  MagnifyingGlass,
  Check,
  Prohibit,
  Clock,
  GasPump,
  Wrench,
  ShieldCheck,
  BellSimple,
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

export default function CentralAlertas() {
  const navegar = useNavigate();
  const { mensagem, setMensagem } = usarToast();

  const [alertas, setAlertas] = useState([]);
  const [carregando, setCarregando] = useState(true);

  const [filtroStatus, setFiltroStatus] = useState("PENDENTE");
  const [filtroSeveridade, setFiltroSeveridade] = useState("TODAS");
  const [busca, setBusca] = useState("");

  const [processandoId, setProcessandoId] = useState(null);

  const carregarAlertas = useCallback(async () => {
    setCarregando(true);
    try {
      const params = {};
      if (filtroStatus !== "TODOS") params.status = filtroStatus;
      if (filtroSeveridade !== "TODAS") params.severidade = filtroSeveridade;

      const dados = await listarAlertasOperacionais(params);
      setAlertas(Array.isArray(dados) ? dados : []);
    } catch (error) {
      console.error("Erro ao carregar alertas:", error);
      setAlertas([]);
    } finally {
      setCarregando(false);
    }
  }, [filtroStatus, filtroSeveridade]);

  useEffect(() => {
    carregarAlertas();
  }, [carregarAlertas]);

  const alertasFiltrados = useMemo(() => {
    return alertas.filter((a) => {
      if (!busca.trim()) return true;
      const b = busca.toLowerCase();
      return (
        a.mensagem?.toLowerCase().includes(b) ||
        a.tipo?.toLowerCase().includes(b) ||
        a.entidade?.toLowerCase().includes(b)
      );
    });
  }, [alertas, busca]);

  const contadores = useMemo(() => {
    const total = alertas.length;
    const altas = alertas.filter((a) => a.severidade === "ALTA").length;
    const medias = alertas.filter((a) => a.severidade === "MEDIA").length;
    const baixas = alertas.filter((a) => a.severidade === "BAIXA").length;
    return { total, altas, medias, baixas };
  }, [alertas]);

  const tratarResolver = async (id, status = "RESOLVIDO") => {
    setProcessandoId(id);
    try {
      await resolverAlertaOperacional(id, status);
      setMensagem({
        tipo: "sucesso",
        texto:
          status === "RESOLVIDO"
            ? "Alerta marcado como RESOLVIDO!"
            : "Alerta marcado como IGNORADO.",
      });
      carregarAlertas();
    } catch (err) {
      setMensagem({ tipo: "erro", texto: err.message });
    } finally {
      setProcessandoId(null);
    }
  };

  const obterIconeTipo = (tipo) => {
    if (tipo?.includes("COMBUSTIVEL")) return <GasPump size={20} weight="bold" />;
    if (tipo?.includes("MANUTENCAO")) return <Wrench size={20} weight="bold" />;
    if (tipo?.includes("SEGURO") || tipo?.includes("VENCIMENTO"))
      return <ShieldCheck size={20} weight="bold" />;
    return <Warning size={20} weight="bold" />;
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
              <BellSimple size={24} weight="fill" />
            </div>
            <div>
              <p className={styles.pageSubtitulo}>Gestão de Frota</p>
              <h1 className={styles.pageTitulo}>Central de Alertas & Notificações</h1>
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
              onClick={carregarAlertas}
              title="Atualizar lista"
            >
              <ArrowClockwise size={16} weight="bold" />
            </button>
          </div>
        </div>

        {/* CARDS RESUMO POR SEVERIDADE */}
        <div className={styles.gridResumo}>
          <div className={styles.cardResumo}>
            <span className={styles.cardLabel}>Total de Notificações</span>
            <strong className={styles.cardValor}>{contadores.total}</strong>
          </div>
          <div className={`${styles.cardResumo} ${styles.cardAlta}`}>
            <span className={styles.cardLabel}>Severidade Alta (Urgente)</span>
            <strong className={styles.cardValor}>{contadores.altas}</strong>
          </div>
          <div className={`${styles.cardResumo} ${styles.cardMedia}`}>
            <span className={styles.cardLabel}>Severidade Média</span>
            <strong className={styles.cardValor}>{contadores.medias}</strong>
          </div>
          <div className={`${styles.cardResumo} ${styles.cardBaixa}`}>
            <span className={styles.cardLabel}>Severidade Baixa / Informativo</span>
            <strong className={styles.cardValor}>{contadores.baixas}</strong>
          </div>
        </div>

        {/* BARRA DE FILTROS */}
        <div className={styles.barraFiltros}>
          <div className={styles.campoBuscaWrapper}>
            <MagnifyingGlass size={18} className={styles.iconeBusca} />
            <input
              type="text"
              placeholder="Buscar por descrição do alerta, combustível, placa..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className={styles.inputBusca}
            />
          </div>

          <div className={styles.filtrosSelect}>
            <select
              value={filtroStatus}
              onChange={(e) => setFiltroStatus(e.target.value)}
              className={styles.selectFiltro}
            >
              <option value="PENDENTE">Apenas Pendentes (Atenção)</option>
              <option value="RESOLVIDO">Apenas Resolvidos</option>
              <option value="IGNORADO">Apenas Ignorados</option>
              <option value="TODOS">Todos os Status</option>
            </select>

            <select
              value={filtroSeveridade}
              onChange={(e) => setFiltroSeveridade(e.target.value)}
              className={styles.selectFiltro}
            >
              <option value="TODAS">Todas as Severidades</option>
              <option value="ALTA">Alta Severidade (Vermelho)</option>
              <option value="MEDIA">Média Severidade (Laranja)</option>
              <option value="BAIXA">Baixa Severidade (Azul)</option>
            </select>
          </div>
        </div>

        {/* LISTA DE ALERTAS */}
        <div className={styles.listaAlertasWrapper}>
          {carregando ? (
            <div className={styles.estadoVazio}>
              <ArrowClockwise size={32} className={styles.girando} />
              <p>Carregando alertas operacionais...</p>
            </div>
          ) : alertasFiltrados.length === 0 ? (
            <div className={styles.estadoVazio}>
              <CheckCircle size={48} weight="duotone" style={{ color: "var(--green)" }} />
              <p>Nenhum alerta operacional pendente de resolução.</p>
            </div>
          ) : (
            alertasFiltrados.map((alerta) => {
              const severidadeClass =
                alerta.severidade === "ALTA"
                  ? styles.bordaAlta
                  : alerta.severidade === "MEDIA"
                  ? styles.bordaMedia
                  : styles.bordaBaixa;

              const badgeSeveridadeClass =
                alerta.severidade === "ALTA"
                  ? styles.badgeAlta
                  : alerta.severidade === "MEDIA"
                  ? styles.badgeMedia
                  : styles.badgeBaixa;

              const estaProcessando = processandoId === alerta.id;

              return (
                <div key={alerta.id} className={`${styles.cardAlerta} ${severidadeClass}`}>
                  <div className={styles.alertaIconeWrapper}>
                    {obterIconeTipo(alerta.tipo)}
                  </div>

                  <div className={styles.alertaConteudo}>
                    <div className={styles.alertaHeader}>
                      <span className={badgeSeveridadeClass}>
                        {alerta.severidade}
                      </span>
                      <span className={styles.alertaTipo}>
                        {alerta.tipo?.replace(/_/g, " ")}
                      </span>
                      <span className={styles.alertaData}>
                        <Clock size={13} style={{ marginRight: 3, verticalAlign: "middle" }} />
                        {formatarDataHora(alerta.createdAt)}
                      </span>
                      {alerta.status !== "PENDENTE" && (
                        <span className={alerta.status === "RESOLVIDO" ? styles.badgeResolvido : styles.badgeIgnorado}>
                          {alerta.status}
                        </span>
                      )}
                    </div>

                    <p className={styles.alertaMensagem}>{alerta.mensagem}</p>
                  </div>

                  {alerta.status === "PENDENTE" && (
                    <div className={styles.alertaAcoes}>
                      <button
                        type="button"
                        className={styles.botaoResolver}
                        onClick={() => tratarResolver(alerta.id, "RESOLVIDO")}
                        disabled={estaProcessando}
                        title="Marcar como resolvido"
                      >
                        <Check size={16} weight="bold" />
                        Resolver
                      </button>

                      <button
                        type="button"
                        className={styles.botaoIgnorar}
                        onClick={() => tratarResolver(alerta.id, "IGNORADO")}
                        disabled={estaProcessando}
                        title="Ignorar este alerta"
                      >
                        <Prohibit size={16} weight="bold" />
                        Ignorar
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </main>

      <Rodape />
    </div>
  );
}
