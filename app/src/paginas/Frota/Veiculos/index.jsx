import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import Cabecalho from "../../../componentes/Cabecalho";
import Rodape from "../../../componentes/Rodape";
import ModalVeiculoFrota from "../../../componentes/ModalVeiculoFrota";
import { ToastRadix } from "../../../componentes/ui/notificacao/notificacao";
import { usarToast } from "../../../componentes/Context/toastContext";
import { useVeiculosFrota } from "../../../hooks/useVeiculosFrota.js";
import styles from "./styles.module.css";
import {
  Truck,
  PlusCircle,
  MagnifyingGlass,
  ArrowClockwise,
  ArrowLeft,
  PencilSimple,
  CheckCircle,
  Wrench,
  XCircle,
  GasPump,
  Gauge,
  User,
} from "@phosphor-icons/react";

export default function VeiculosFrota() {
  const navegar = useNavigate();
  const { mensagem } = usarToast();
  const { veiculos, carregando, recarregarVeiculos } = useVeiculosFrota();

  const [busca, setBusca] = useState("");
  const [filtroSituacao, setFiltroSituacao] = useState("TODOS");
  const [filtroTipo, setFiltroTipo] = useState("TODOS");

  const [modalAberto, setModalAberto] = useState(false);
  const [veiculoEmEdicao, setVeiculoEmEdicao] = useState(null);

  const veiculosFiltrados = useMemo(() => {
    return veiculos.filter((v) => {
      const matchBusca =
        !busca.trim() ||
        v.placa?.toLowerCase().includes(busca.toLowerCase()) ||
        v.modelo?.toLowerCase().includes(busca.toLowerCase()) ||
        v.marca?.toLowerCase().includes(busca.toLowerCase()) ||
        v.motoristaResponsavel?.nome?.toLowerCase().includes(busca.toLowerCase());

      const matchSituacao =
        filtroSituacao === "TODOS" || v.situacao === filtroSituacao;

      const matchTipo = filtroTipo === "TODOS" || v.tipo === filtroTipo;

      return matchBusca && matchSituacao && matchTipo;
    });
  }, [veiculos, busca, filtroSituacao, filtroTipo]);

  const contadores = useMemo(() => {
    const total = veiculos.length;
    const ativos = veiculos.filter((v) => v.situacao === "ATIVO").length;
    const manutencao = veiculos.filter((v) => v.situacao === "MANUTENCAO").length;
    return { total, ativos, manutencao };
  }, [veiculos]);

  const tratarAbrirModalNovo = () => {
    setVeiculoEmEdicao(null);
    setModalAberto(true);
  };

  const tratarAbrirModalEditar = (veiculo) => {
    setVeiculoEmEdicao(veiculo);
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
              <Truck size={24} weight="bold" />
            </div>
            <div>
              <p className={styles.pageSubtitulo}>Gestão de Frota</p>
              <h1 className={styles.pageTitulo}>Veículos da Frota</h1>
            </div>
          </div>

          <div className={styles.acoesCabecalho}>
            <button
              className={styles.botaoVoltar}
              onClick={() => navegar("/frota")}
              title="Voltar ao Painel da Frota"
            >
              <ArrowLeft size={16} weight="bold" />
              Painel Frota
            </button>
            <button className={styles.botaoNovo} onClick={tratarAbrirModalNovo}>
              <PlusCircle size={18} weight="bold" />
              Novo Veículo
            </button>
          </div>
        </div>

        {/* RESUMO RÁPIDO */}
        <div className={styles.resumoBadges}>
          <span className={styles.badgeContador}>
            <Truck size={15} weight="bold" />
            {contadores.total} veículos cadastrados
          </span>
          <span className={`${styles.badgeContador} ${styles.badgeAtivos}`}>
            <CheckCircle size={14} weight="fill" />
            {contadores.ativos} ativos
          </span>
          {contadores.manutencao > 0 && (
            <span className={`${styles.badgeContador} ${styles.badgeManutencao}`}>
              <Wrench size={14} weight="fill" />
              {contadores.manutencao} em manutenção
            </span>
          )}
        </div>

        {/* BARRA DE FILTROS */}
        <div className={styles.painelFiltros}>
          <div className={styles.filtrosEsquerda}>
            <div className={styles.inputBuscaWrapper}>
              <MagnifyingGlass size={16} weight="bold" className={styles.iconeBusca} />
              <input
                type="text"
                className={styles.inputBusca}
                placeholder="Buscar por placa, modelo, marca ou motorista..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
              />
            </div>

            <select
              className={styles.selectFiltro}
              value={filtroSituacao}
              onChange={(e) => setFiltroSituacao(e.target.value)}
            >
              <option value="TODOS">Todas as Situações</option>
              <option value="ATIVO">Ativos</option>
              <option value="MANUTENCAO">Em Manutenção</option>
              <option value="INATIVO">Inativos</option>
              <option value="VENDIDO">Vendidos</option>
            </select>

            <select
              className={styles.selectFiltro}
              value={filtroTipo}
              onChange={(e) => setFiltroTipo(e.target.value)}
            >
              <option value="TODOS">Todos os Tipos</option>
              <option value="CAMINHAO">Caminhões</option>
              <option value="CARRO">Carros / Utilitários</option>
              <option value="MOTO">Motos</option>
            </select>
          </div>

          <button
            className={styles.botaoRecarregar}
            onClick={() => recarregarVeiculos()}
            title="Recarregar lista"
          >
            <ArrowClockwise size={16} weight="bold" />
            Recarregar
          </button>
        </div>

        {/* TABELA DE VEÍCULOS */}
        <div className={styles.cardTabela}>
          {carregando ? (
            <div className={styles.estadoVazio}>
              <p>Carregando veículos da frota...</p>
            </div>
          ) : veiculosFiltrados.length === 0 ? (
            <div className={styles.estadoVazio}>
              <Truck size={48} weight="duotone" className={styles.iconeVazio} />
              <h3>Nenhum veículo encontrado</h3>
              <p>Tente ajustar os termos de busca ou filtros aplicados.</p>
            </div>
          ) : (
            <div className={styles.tabelaWrapper}>
              <table className={styles.tabela}>
                <thead>
                  <tr>
                    <th>Placa</th>
                    <th>Veículo</th>
                    <th>Tipo</th>
                    <th>Combustível</th>
                    <th>KM Atual</th>
                    <th>Capacidade</th>
                    <th>Motorista Fixo</th>
                    <th>Operações</th>
                    <th>Situação</th>
                    <th style={{ textAlign: "center" }}>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {veiculosFiltrados.map((v) => {
                    const isAtivo = v.situacao === "ATIVO";
                    const isManut = v.situacao === "MANUTENCAO";

                    return (
                      <tr key={v.id}>
                        <td>
                          <span className={styles.placaBadge}>{v.placa}</span>
                        </td>
                        <td>
                          <div className={styles.tagModelo}>
                            {v.modelo} {v.ano ? `(${v.ano})` : ""}
                          </div>
                          <div className={styles.tagSub}>{v.marca}</div>
                        </td>
                        <td>
                          <span className={styles.tagTipo}>{v.tipo}</span>
                        </td>
                        <td>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                            <GasPump size={13} weight="bold" color="var(--gray-500)" />
                            {v.combustivel}
                          </span>
                        </td>
                        <td>
                          <strong style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                            <Gauge size={14} weight="bold" color="var(--blue)" />
                            {Number(v.kmAtual || 0).toLocaleString("pt-BR")} km
                          </strong>
                        </td>
                        <td>
                          {v.pesoMaximo ? `${Number(v.pesoMaximo).toLocaleString("pt-BR")} kg` : "—"}
                        </td>
                        <td>
                          {v.motoristaResponsavel ? (
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                              <User size={14} weight="bold" color="var(--green)" />
                              {v.motoristaResponsavel.nome}
                            </span>
                          ) : (
                            <span style={{ color: "var(--gray-500)" }}>Não vinculado</span>
                          )}
                        </td>
                        <td>
                          <span style={{ fontSize: "11px", color: "var(--gray-700)" }}>
                            {v._count?.quilometragens || 0} rotas • {v._count?.abastecimentos || 0} abastec.
                          </span>
                        </td>
                        <td>
                          <span
                            className={`${styles.badgeSituacao} ${
                              isAtivo
                                ? styles.situacaoAtivo
                                : isManut
                                ? styles.situacaoManutencao
                                : styles.situacaoInativo
                            }`}
                          >
                            {v.situacao}
                          </span>
                        </td>
                        <td>
                          <div className={styles.acoesColuna}>
                            <button
                              className={styles.btnAcao}
                              onClick={() => tratarAbrirModalEditar(v)}
                              title={`Editar veículo ${v.placa}`}
                            >
                              <PencilSimple size={15} weight="bold" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      <ModalVeiculoFrota
        aberto={modalAberto}
        aoFechar={() => {
          setModalAberto(false);
          setVeiculoEmEdicao(null);
        }}
        veiculo={veiculoEmEdicao}
        aoSalvarSucesso={recarregarVeiculos}
      />

      <Rodape />
    </div>
  );
}
