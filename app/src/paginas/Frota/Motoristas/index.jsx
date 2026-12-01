import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import Cabecalho from "../../../componentes/Cabecalho";
import Rodape from "../../../componentes/Rodape";
import ModalMotoristaFrota from "../../../componentes/ModalMotoristaFrota";
import { ToastRadix } from "../../../componentes/ui/notificacao/notificacao";
import { usarToast } from "../../../componentes/Context/toastContext";
import { useMotoristasFrota } from "../../../hooks/useMotoristasFrota.js";
import styles from "./styles.module.css";
import {
  Users,
  PlusCircle,
  MagnifyingGlass,
  ArrowClockwise,
  ArrowLeft,
  PencilSimple,
  CheckCircle,
  XCircle,
  IdentificationCard,
  Phone,
  Briefcase,
  ChatText,
} from "@phosphor-icons/react";

function formatarCpf(cpf) {
  if (!cpf) return "-";
  const limpo = cpf.replace(/\D/g, "");
  if (limpo.length !== 11) return cpf;
  return limpo.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
}

function formatarTelefone(tel) {
  if (!tel) return "-";
  const limpo = tel.replace(/\D/g, "");
  if (limpo.length === 11) {
    return limpo.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3");
  }
  if (limpo.length === 10) {
    return limpo.replace(/(\d{2})(\d{4})(\d{4})/, "($1) $2-$3");
  }
  return tel;
}

export default function MotoristasFrota() {
  const navegar = useNavigate();
  const { mensagem } = usarToast();
  const { motoristas, carregando, recarregarMotoristas } = useMotoristasFrota();

  const [busca, setBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState("TODOS");
  const [filtroCargo, setFiltroCargo] = useState("TODOS");

  const [modalAberto, setModalAberto] = useState(false);
  const [motoristaEmEdicao, setMotoristaEmEdicao] = useState(null);

  const motoristasFiltrados = useMemo(() => {
    return motoristas.filter((m) => {
      const matchBusca =
        !busca.trim() ||
        m.nome?.toLowerCase().includes(busca.toLowerCase()) ||
        m.cpf?.includes(busca) ||
        m.telefone?.includes(busca) ||
        m.observacoes?.toLowerCase().includes(busca.toLowerCase());

      const matchStatus =
        filtroStatus === "TODOS" ||
        (filtroStatus === "ATIVO" && m.status === true) ||
        (filtroStatus === "INATIVO" && m.status === false);

      const matchCargo = filtroCargo === "TODOS" || m.cargo === filtroCargo;

      return matchBusca && matchStatus && matchCargo;
    });
  }, [motoristas, busca, filtroStatus, filtroCargo]);

  const contadores = useMemo(() => {
    const total = motoristas.length;
    const ativos = motoristas.filter((m) => m.status === true).length;
    const inativos = motoristas.filter((m) => m.status === false).length;
    return { total, ativos, inativos };
  }, [motoristas]);

  const tratarAbrirModalNovo = () => {
    setMotoristaEmEdicao(null);
    setModalAberto(true);
  };

  const tratarAbrirModalEditar = (motorista) => {
    setMotoristaEmEdicao(motorista);
    setModalAberto(true);
  };

  return (
    <div className={styles.container}>
      <ToastRadix mensagem={mensagem} />
      <Cabecalho />

      <main className={styles.principal}>
        {/* CABEÇALHO DA PÁGINA */}
        <div className={styles.cabecalhoPage}>
          <div className={styles.tituloSection}>
            <div className={styles.iconeWrapper}>
              <Users size={24} weight="fill" />
            </div>
            <div>
              <p className={styles.pageSubtitulo}>Gestão de Frota</p>
              <h1 className={styles.pageTitulo}>Motoristas & Condutores</h1>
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
              onClick={() => recarregarMotoristas()}
              title="Atualizar lista de motoristas"
            >
              <ArrowClockwise size={16} weight="bold" />
            </button>

            <button
              type="button"
              className={styles.botaoNovo}
              onClick={tratarAbrirModalNovo}
            >
              <PlusCircle size={18} weight="bold" />
              Novo Condutor
            </button>
          </div>
        </div>

        {/* CARDS RESUMO */}
        <div className={styles.gridResumo}>
          <div className={styles.cardResumo}>
            <span className={styles.cardLabel}>Total de Condutores</span>
            <strong className={styles.cardValor}>{contadores.total}</strong>
          </div>
          <div className={`${styles.cardResumo} ${styles.cardAtivo}`}>
            <span className={styles.cardLabel}>Ativos</span>
            <strong className={styles.cardValor}>{contadores.ativos}</strong>
          </div>
          <div className={`${styles.cardResumo} ${styles.cardInativo}`}>
            <span className={styles.cardLabel}>Inativos</span>
            <strong className={styles.cardValor}>{contadores.inativos}</strong>
          </div>
        </div>

        {/* BARRA DE FILTROS E BUSCA */}
        <div className={styles.barraFiltros}>
          <div className={styles.campoBuscaWrapper}>
            <MagnifyingGlass size={18} className={styles.iconeBusca} />
            <input
              type="text"
              placeholder="Buscar por nome, CPF, telefone ou observação..."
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
              <option value="TODOS">Todos os Status</option>
              <option value="ATIVO">Apenas Ativos</option>
              <option value="INATIVO">Apenas Inativos</option>
            </select>

            <select
              value={filtroCargo}
              onChange={(e) => setFiltroCargo(e.target.value)}
              className={styles.selectFiltro}
            >
              <option value="TODOS">Todos os Cargos</option>
              <option value="MOTORISTA">Motorista</option>
              <option value="VENDEDOR">Vendedor</option>
              <option value="OUTRO">Outro</option>
            </select>
          </div>
        </div>

        {/* LISTAGEM DE MOTORISTAS */}
        <div className={styles.tabelaWrapper}>
          {carregando ? (
            <div className={styles.estadoVazio}>
              <ArrowClockwise size={32} className={styles.girando} />
              <p>Carregando condutores da frota...</p>
            </div>
          ) : motoristasFiltrados.length === 0 ? (
            <div className={styles.estadoVazio}>
              <Users size={48} weight="duotone" />
              <p>Nenhum condutor encontrado para os filtros selecionados.</p>
            </div>
          ) : (
            <table className={styles.tabela}>
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>CPF</th>
                  <th>Telefone</th>
                  <th>Cargo</th>
                  <th>Status</th>
                  <th>Observações</th>
                  <th style={{ textAlign: "right" }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {motoristasFiltrados.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <div className={styles.colunaNome}>
                        <strong>{m.nome}</strong>
                      </div>
                    </td>
                    <td>
                      <span className={styles.colunaTexto}>
                        <IdentificationCard size={15} style={{ verticalAlign: "middle", marginRight: 4 }} />
                        {formatarCpf(m.cpf)}
                      </span>
                    </td>
                    <td>
                      <span className={styles.colunaTexto}>
                        <Phone size={15} style={{ verticalAlign: "middle", marginRight: 4 }} />
                        {formatarTelefone(m.telefone)}
                      </span>
                    </td>
                    <td>
                      <span className={styles.badgeCargo}>
                        <Briefcase size={13} style={{ marginRight: 4 }} />
                        {m.cargo || "MOTORISTA"}
                      </span>
                    </td>
                    <td>
                      {m.status ? (
                        <span className={styles.badgeAtivo}>
                          <CheckCircle size={14} weight="bold" /> Ativo
                        </span>
                      ) : (
                        <span className={styles.badgeInativo}>
                          <XCircle size={14} weight="bold" /> Inativo
                        </span>
                      )}
                    </td>
                    <td>
                      <span className={styles.colunaObservacao} title={m.observacoes || ""}>
                        {m.observacoes ? (
                          <>
                            <ChatText size={14} style={{ verticalAlign: "middle", marginRight: 4 }} />
                            {m.observacoes}
                          </>
                        ) : (
                          <span style={{ color: "var(--gray-500)" }}>-</span>
                        )}
                      </span>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <button
                        type="button"
                        className={styles.botaoAcao}
                        onClick={() => tratarAbrirModalEditar(m)}
                        title="Editar condutor"
                      >
                        <PencilSimple size={16} weight="bold" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>

      <ModalMotoristaFrota
        aberto={modalAberto}
        aoFechar={() => setModalAberto(false)}
        motorista={motoristaEmEdicao}
        aoSalvarSucesso={() => recarregarMotoristas()}
      />

      <Rodape />
    </div>
  );
}
