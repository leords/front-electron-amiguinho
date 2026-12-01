import { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  BellRinging,
  Warning,
  WarningCircle,
  X,
  ArrowRight,
  ShieldWarning,
} from "@phosphor-icons/react";
import { usarAuth } from "../Context/authContext";
import { listarAlertasOperacionais } from "../../operadores/API/alerta/alertas.js";
import styles from "./styles.module.css";

// Níveis de acesso autorizados a receber alertas administrativos/operacionais
const NIVEIS_AUTORIZADOS = ["ADMIN"];

export default function NotificadorAlertasLateral() {
  const navegar = useNavigate();
  const location = useLocation();
  const { usuario } = usarAuth();

  const [alertas, setAlertas] = useState([]);
  const [visivel, setVisivel] = useState(false);
  const [dispensadoId, setDispensadoId] = useState(null);

  const nivelPermitido = Boolean(
    usuario && NIVEIS_AUTORIZADOS.includes(usuario.nivelAcesso)
  );

  // Busca alertas pendentes de forma silenciosa
  const consultarAlertas = useCallback(async () => {
    if (!nivelPermitido) return;

    try {
      const dados = await listarAlertasOperacionais({ status: "PENDENTE" });
      const pendentes = Array.isArray(dados) ? dados : [];
      setAlertas(pendentes);

      if (pendentes.length > 0) {
        // Se houver alerta e o mais recente não foi dispensado pelo usuário nesta sessão
        const maisRecenteId = pendentes[0]?.id;
        if (dispensadoId !== maisRecenteId) {
          setVisivel(true);
        }
      } else {
        setVisivel(false);
      }
    } catch {
      // Falha silenciosa para não atrapalhar o fluxo principal da aplicação
    }
  }, [nivelPermitido, dispensadoId]);

  // Checagem periódica a cada 2 minutos (120s) e na troca de rotas
  useEffect(() => {
    if (!nivelPermitido) return;

    consultarAlertas();
    const intervalo = setInterval(consultarAlertas, 120000);

    return () => clearInterval(intervalo);
  }, [consultarAlertas, nivelPermitido, location.pathname]);

  // Alerta de maior severidade em destaque
  const alertaCritico = useMemo(() => {
    if (alertas.length === 0) return null;
    return (
      alertas.find((a) => a.severidade === "ALTA") ||
      alertas.find((a) => a.severidade === "MEDIA") ||
      alertas[0]
    );
  }, [alertas]);

  const contadores = useMemo(() => {
    const total = alertas.length;
    const altas = alertas.filter((a) => a.severidade === "ALTA").length;
    const medias = alertas.filter((a) => a.severidade === "MEDIA").length;
    return { total, altas, medias };
  }, [alertas]);

  // Ocultar se o usuário estiver na própria página de Alertas, não tiver permissão ou fechar o card
  if (!nivelPermitido || !visivel || !alertaCritico || location.pathname === "/alertas") {
    return null;
  }

  const tratarFechar = (e) => {
    e.stopPropagation();
    setVisivel(false);
    if (alertaCritico?.id) {
      setDispensadoId(alertaCritico.id);
    }
  };

  const tratarIrParaAlertas = () => {
    setVisivel(false);
    navegar("/alertas");
  };

  const severidade = alertaCritico.severidade || "MEDIA";

  return (
    <div
      className={`${styles.containerNotificacao} ${
        severidade === "ALTA"
          ? styles.severidadeAlta
          : severidade === "MEDIA"
          ? styles.severidadeMedia
          : styles.severidadeBaixa
      }`}
      role="alert"
      aria-live="assertive"
    >
      <div className={styles.conteudoCard}>
        {/* TOPO COM ÍCONE, BADGE E BOTÃO FECHAR */}
        <div className={styles.topoCard}>
          <div className={styles.identificacao}>
            <div className={styles.pulsoWrapper}>
              {severidade === "ALTA" ? (
                <WarningCircle size={22} weight="fill" className={styles.iconeAlerta} />
              ) : severidade === "MEDIA" ? (
                <Warning size={22} weight="fill" className={styles.iconeAlerta} />
              ) : (
                <BellRinging size={22} weight="fill" className={styles.iconeAlerta} />
              )}
              {severidade === "ALTA" && <span className={styles.pulsoOnda} />}
            </div>

            <div className={styles.badgesWrapper}>
              <span className={styles.badgeSeveridade}>
                {severidade === "ALTA"
                  ? "Urgente"
                  : severidade === "MEDIA"
                  ? "Atenção"
                  : "Informativo"}
              </span>
              {contadores.total > 1 && (
                <span className={styles.badgeQuantidade}>
                  +{contadores.total - 1} pendente{contadores.total > 2 ? "s" : ""}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            className={styles.botaoFechar}
            onClick={tratarFechar}
            title="Dispensar aviso"
            aria-label="Dispensar aviso"
          >
            <X size={16} weight="bold" />
          </button>
        </div>

        {/* CORPO DO CARD COM MENSAGEM */}
        <div className={styles.corpoCard} onClick={tratarIrParaAlertas}>
          <h4 className={styles.tituloAlerta}>
            {severidade === "ALTA"
              ? "Ação Operacional Necessária"
              : "Alerta Operacional Pendente"}
          </h4>
          <p className={styles.mensagemAlerta}>{alertaCritico.mensagem}</p>
        </div>

        {/* RODAPÉ COM AÇÃO DE VISUALIZAÇÃO */}
        <div className={styles.rodapeCard}>
          <button
            type="button"
            className={styles.botaoAcao}
            onClick={tratarIrParaAlertas}
          >
            <span>Ver na Central de Alertas</span>
            <ArrowRight size={14} weight="bold" />
          </button>
        </div>
      </div>
    </div>
  );
}
