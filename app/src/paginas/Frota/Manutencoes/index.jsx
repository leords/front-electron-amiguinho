import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Cabecalho from "../../../componentes/Cabecalho";
import Rodape from "../../../componentes/Rodape";
import { ToastRadix } from "../../../componentes/ui/notificacao/notificacao";
import { usarToast } from "../../../componentes/Context/toastContext";
import {
  listarManutencoesProgramadas,
  criarManutencaoProgramada,
  realizarManutencaoProgramada,
  listarManutencoesGerais,
  registrarManutencaoGeral,
  listarEmpresasManutencao,
  criarEmpresaManutencao,
} from "../../../operadores/API/frota/manutencoes.js";
import { useVeiculosFrota } from "../../../hooks/useVeiculosFrota.js";
import { useMotoristasFrota } from "../../../hooks/useMotoristasFrota.js";
import styles from "./styles.module.css";
import {
  Wrench,
  ClockCountdown,
  Buildings,
  PlusCircle,
  MagnifyingGlass,
  ArrowClockwise,
  ArrowLeft,
  CheckCircle,
  Warning,
  XCircle,
  Calendar,
  Gauge,
  CurrencyDollar,
  X,
  FloppyDisk,
  Check,
} from "@phosphor-icons/react";

function formatarData(dataIso) {
  if (!dataIso) return "-";
  const [ano, mes, dia] = dataIso.slice(0, 10).split("-");
  return `${dia}/${mes}/${ano}`;
}

function formatarMoeda(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export default function ManutencoesFrota() {
  const navegar = useNavigate();
  const { mensagem, setMensagem } = usarToast();
  const { veiculos } = useVeiculosFrota();
  const { motoristas } = useMotoristasFrota();

  const [abaAtiva, setAbaAtiva] = useState("HISTORICO"); // HISTORICO | PROGRAMADAS | OFICINAS
  const [carregando, setCarregando] = useState(true);

  // Estados dos Dados
  const [programadas, setProgramadas] = useState([]);
  const [historico, setHistorico] = useState([]);
  const [oficinas, setOficinas] = useState([]);

  // Filtros
  const [filtroVeiculo, setFiltroVeiculo] = useState("");
  const [busca, setBusca] = useState("");

  // Modais
  const [modalNovaProgramada, setModalNovaProgramada] = useState(false);
  const [modalRealizar, setModalRealizar] = useState(false);
  const [programadaSelecionada, setProgramadaSelecionada] = useState(null);
  const [modalNovaAvulsa, setModalNovaAvulsa] = useState(false);
  const [modalNovaOficina, setModalNovaOficina] = useState(false);

  // Formulário: Nova Manutenção Programada
  const [formProg, setFormProg] = useState({
    veiculoId: "",
    nome: "",
    intervaloKm: "",
    intervaloDias: "",
    ultimaKm: "",
    ultimaData: "",
  });

  // Formulário: Realizar Manutenção Programada
  const [formRealizar, setFormRealizar] = useState({
    data: new Date().toISOString().slice(0, 10),
    km: "",
    valor: "",
    empresaId: "",
    motoristaId: "",
    descricao: "",
    motivo: "Revisão periódica programada",
    observacao: "",
  });

  // Formulário: Nova Manutenção Avulsa
  const [formAvulsa, setFormAvulsa] = useState({
    veiculoId: "",
    data: new Date().toISOString().slice(0, 10),
    tipo: "CORRETIVA",
    valor: "",
    km: "",
    empresaId: "",
    motoristaId: "",
    descricao: "",
    motivo: "",
    observacao: "",
  });

  // Formulário: Nova Oficina
  const [formOficina, setFormOficina] = useState({
    nome: "",
    telefone: "",
    responsavel: "",
    cnpj: "",
    endereco: "",
  });

  const [salvando, setSalvando] = useState(false);

  // Carregar Dados Conforme Aba Ativa
  const carregarDados = useCallback(async () => {
    setCarregando(true);
    try {
      if (abaAtiva === "PROGRAMADAS") {
        const dados = await listarManutencoesProgramadas(
          filtroVeiculo ? { veiculoId: filtroVeiculo } : {}
        );
        setProgramadas(Array.isArray(dados) ? dados : []);
      } else if (abaAtiva === "HISTORICO") {
        const dados = await listarManutencoesGerais(
          filtroVeiculo ? { veiculoId: filtroVeiculo } : {}
        );
        setHistorico(Array.isArray(dados) ? dados : []);
      } else if (abaAtiva === "OFICINAS") {
        const dados = await listarEmpresasManutencao();
        setOficinas(Array.isArray(dados) ? dados : []);
      }
    } catch (error) {
      console.error("Erro ao carregar dados de manutenção:", error);
    } finally {
      setCarregando(false);
    }
  }, [abaAtiva, filtroVeiculo]);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  // Carregar lista de oficinas para uso em selects de modais
  useEffect(() => {
    listarEmpresasManutencao().then((res) => {
      setOficinas(Array.isArray(res) ? res : []);
    });
  }, []);

  // FILTRAGEM
  const programadasFiltradas = useMemo(() => {
    return programadas.filter((p) => {
      if (!busca.trim()) return true;
      const b = busca.toLowerCase();
      return (
        p.nome?.toLowerCase().includes(b) ||
        p.veiculo?.placa?.toLowerCase().includes(b) ||
        p.veiculo?.modelo?.toLowerCase().includes(b)
      );
    });
  }, [programadas, busca]);

  const historicoFiltrado = useMemo(() => {
    return historico.filter((h) => {
      if (!busca.trim()) return true;
      const b = busca.toLowerCase();
      return (
        h.descricao?.toLowerCase().includes(b) ||
        h.motivo?.toLowerCase().includes(b) ||
        h.veiculo?.placa?.toLowerCase().includes(b) ||
        h.empresa?.nome?.toLowerCase().includes(b)
      );
    });
  }, [historico, busca]);

  const oficinasFiltradas = useMemo(() => {
    return oficinas.filter((o) => {
      if (!busca.trim()) return true;
      const b = busca.toLowerCase();
      return (
        o.nome?.toLowerCase().includes(b) ||
        o.responsavel?.toLowerCase().includes(b) ||
        o.telefone?.includes(b) ||
        o.endereco?.toLowerCase().includes(b)
      );
    });
  }, [oficinas, busca]);

  // DISPARO DE AÇÕES
  const tratarAbrirRealizar = (prog) => {
    setProgramadaSelecionada(prog);
    setFormRealizar({
      data: new Date().toISOString().slice(0, 10),
      km: prog.veiculo?.kmAtual ? String(prog.veiculo.kmAtual) : "",
      valor: "",
      empresaId: "",
      motoristaId: prog.veiculo?.motoristaResponsavelId
        ? String(prog.veiculo.motoristaResponsavelId)
        : "",
      descricao: `Realização de ${prog.nome}`,
      motivo: "Revisão periódica preventiva",
      observacao: "",
    });
    setModalRealizar(true);
  };

  const tratarSalvarNovaProgramada = async (e) => {
    e.preventDefault();
    if (!formProg.veiculoId || !formProg.nome) {
      setMensagem({ tipo: "erro", texto: "Preencha o veículo e o nome do item" });
      return;
    }
    setSalvando(true);
    try {
      const payload = {
        veiculoId: Number(formProg.veiculoId),
        nome: formProg.nome.trim(),
        intervaloKm: formProg.intervaloKm ? Number(formProg.intervaloKm) : undefined,
        intervaloDias: formProg.intervaloDias ? Number(formProg.intervaloDias) : undefined,
        ultimaKm: formProg.ultimaKm ? Number(formProg.ultimaKm) : undefined,
        ultimaData: formProg.ultimaData || undefined,
      };
      await criarManutencaoProgramada(payload);
      setMensagem({ tipo: "sucesso", texto: "Manutenção programada cadastrada!" });
      setModalNovaProgramada(false);
      carregarDados();
    } catch (err) {
      setMensagem({ tipo: "erro", texto: err.message });
    } finally {
      setSalvando(false);
    }
  };

  const tratarSalvarRealizacao = async (e) => {
    e.preventDefault();
    if (!formRealizar.data || !formRealizar.km || !formRealizar.valor) {
      setMensagem({ tipo: "erro", texto: "Informe data, KM e valor da manutenção" });
      return;
    }
    setSalvando(true);
    try {
      const payload = {
        data: formRealizar.data,
        km: Number(formRealizar.km),
        valor: Number(formRealizar.valor),
        empresaId: formRealizar.empresaId ? Number(formRealizar.empresaId) : undefined,
        motoristaId: formRealizar.motoristaId ? Number(formRealizar.motoristaId) : undefined,
        descricao: formRealizar.descricao.trim(),
        motivo: formRealizar.motivo.trim(),
        observacao: formRealizar.observacao.trim() || undefined,
      };
      await realizarManutencaoProgramada(programadaSelecionada.id, payload);
      setMensagem({ tipo: "sucesso", texto: "Manutenção periódica realizada e registrada!" });
      setModalRealizar(false);
      carregarDados();
    } catch (err) {
      setMensagem({ tipo: "erro", texto: err.message });
    } finally {
      setSalvando(false);
    }
  };

  const tratarSalvarAvulsa = async (e) => {
    e.preventDefault();
    if (!formAvulsa.veiculoId || !formAvulsa.descricao || !formAvulsa.valor) {
      setMensagem({ tipo: "erro", texto: "Preencha veículo, descrição e valor" });
      return;
    }
    setSalvando(true);
    try {
      const payload = {
        veiculoId: Number(formAvulsa.veiculoId),
        data: formAvulsa.data,
        tipo: formAvulsa.tipo,
        valor: Number(formAvulsa.valor),
        km: formAvulsa.km ? Number(formAvulsa.km) : undefined,
        empresaId: formAvulsa.empresaId ? Number(formAvulsa.empresaId) : undefined,
        motoristaId: formAvulsa.motoristaId ? Number(formAvulsa.motoristaId) : undefined,
        descricao: formAvulsa.descricao.trim(),
        motivo: formAvulsa.motivo.trim() || undefined,
        observacao: formAvulsa.observacao.trim() || undefined,
      };
      await registrarManutencaoGeral(payload);
      setMensagem({ tipo: "sucesso", texto: "Manutenção avulsa registrada com sucesso!" });
      setModalNovaAvulsa(false);
      carregarDados();
    } catch (err) {
      setMensagem({ tipo: "erro", texto: err.message });
    } finally {
      setSalvando(false);
    }
  };

  const tratarSalvarOficina = async (e) => {
    e.preventDefault();
    if (!formOficina.nome) {
      setMensagem({ tipo: "erro", texto: "Informe o nome da oficina parceira" });
      return;
    }
    setSalvando(true);
    try {
      await criarEmpresaManutencao(formOficina);
      setMensagem({ tipo: "sucesso", texto: "Oficina cadastrada com sucesso!" });
      setModalNovaOficina(false);
      setFormOficina({ nome: "", telefone: "", responsavel: "", cnpj: "", endereco: "" });
      carregarDados();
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
              <Wrench size={24} weight="fill" />
            </div>
            <div>
              <p className={styles.pageSubtitulo}>Gestão de Frota</p>
              <h1 className={styles.pageTitulo}>Manutenções & Oficinas Parceiras</h1>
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
              onClick={carregarDados}
              title="Atualizar lista"
            >
              <ArrowClockwise size={16} weight="bold" />
            </button>

            {abaAtiva === "HISTORICO" && (
              <button
                type="button"
                className={styles.botaoNovo}
                onClick={() => setModalNovaAvulsa(true)}
              >
                <PlusCircle size={18} weight="bold" />
                Lançar Manutenção
              </button>
            )}

            {abaAtiva === "PROGRAMADAS" && (
              <button
                type="button"
                className={styles.botaoNovo}
                onClick={() => setModalNovaProgramada(true)}
              >
                <PlusCircle size={18} weight="bold" />
                Nova Preventiva
              </button>
            )}

            {abaAtiva === "OFICINAS" && (
              <button
                type="button"
                className={styles.botaoNovo}
                onClick={() => setModalNovaOficina(true)}
              >
                <PlusCircle size={18} weight="bold" />
                Nova Oficina
              </button>
            )}
          </div>
        </div>

        {/* NAVEGAÇÃO ENTRE ABAS */}
        <div className={styles.navegacaoAbas}>
          <button
            type="button"
            className={`${styles.abaItem} ${abaAtiva === "HISTORICO" ? styles.abaAtiva : ""}`}
            onClick={() => setAbaAtiva("HISTORICO")}
          >
            <Wrench size={18} weight="bold" />
            Histórico de Manutenções
          </button>
          <button
            type="button"
            className={`${styles.abaItem} ${abaAtiva === "PROGRAMADAS" ? styles.abaAtiva : ""}`}
            onClick={() => setAbaAtiva("PROGRAMADAS")}
          >
            <ClockCountdown size={18} weight="bold" />
            Preventivas Programadas
          </button>
          <button
            type="button"
            className={`${styles.abaItem} ${abaAtiva === "OFICINAS" ? styles.abaAtiva : ""}`}
            onClick={() => setAbaAtiva("OFICINAS")}
          >
            <Buildings size={18} weight="bold" />
            Oficinas Parceiras
          </button>
        </div>

        {/* BARRA DE FILTROS */}
        <div className={styles.barraFiltros}>
          <div className={styles.campoBuscaWrapper}>
            <MagnifyingGlass size={18} className={styles.iconeBusca} />
            <input
              type="text"
              placeholder={
                abaAtiva === "OFICINAS"
                  ? "Buscar por oficina, responsável, telefone..."
                  : "Buscar por descrição, veículo, placa..."
              }
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className={styles.inputBusca}
            />
          </div>

          {abaAtiva !== "OFICINAS" && (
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
          )}
        </div>

        {/* CONTEÚDO DA ABA 1: PROGRAMADAS */}
        {abaAtiva === "PROGRAMADAS" && (
          <div className={styles.tabelaWrapper}>
            {carregando ? (
              <div className={styles.estadoVazio}>
                <ArrowClockwise size={32} className={styles.girando} />
                <p>Carregando manutenções preventivas...</p>
              </div>
            ) : programadasFiltradas.length === 0 ? (
              <div className={styles.estadoVazio}>
                <ClockCountdown size={48} weight="duotone" />
                <p>Nenhuma manutenção preventiva programada encontrada.</p>
              </div>
            ) : (
              <table className={styles.tabela}>
                <thead>
                  <tr>
                    <th>Veículo</th>
                    <th>Item de Revisão</th>
                    <th>Intervalos</th>
                    <th>Última Execução</th>
                    <th>Próximo Alvo</th>
                    <th>Contagem Regressiva</th>
                    <th>Status</th>
                    <th style={{ textAlign: "right" }}>Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {programadasFiltradas.map((p) => {
                    const statusClass =
                      p.status === "VENCIDA"
                        ? styles.badgeVencida
                        : p.status === "PROXIMA"
                        ? styles.badgeProxima
                        : styles.badgePendente;

                    return (
                      <tr key={p.id}>
                        <td>
                          <div className={styles.colunaVeiculo}>
                            <strong>{p.veiculo?.placa || "-"}</strong>
                            <small>{p.veiculo?.modelo}</small>
                          </div>
                        </td>
                        <td>
                          <strong className={styles.colunaNome}>{p.nome}</strong>
                        </td>
                        <td>
                          <div className={styles.colunaTexto}>
                            {p.intervaloKm && <span>{p.intervaloKm.toLocaleString("pt-BR")} km</span>}
                            {p.intervaloKm && p.intervaloDias && <span> / </span>}
                            {p.intervaloDias && <span>{p.intervaloDias} dias</span>}
                          </div>
                        </td>
                        <td>
                          <div className={styles.colunaTexto}>
                            <span>{p.ultimaData ? formatarData(p.ultimaData) : "Nunca"}</span>
                            {p.ultimaKm && (
                              <small style={{ display: "block", color: "var(--gray-500)" }}>
                                {Number(p.ultimaKm).toLocaleString("pt-BR")} km
                              </small>
                            )}
                          </div>
                        </td>
                        <td>
                          <div className={styles.colunaTexto}>
                            {p.proximaData && <strong>{formatarData(p.proximaData)}</strong>}
                            {p.proximaKm && (
                              <span style={{ display: "block" }}>
                                {Number(p.proximaKm).toLocaleString("pt-BR")} km
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          <div className={styles.colunaRegressiva}>
                            {p.restamKm !== undefined && (
                              <span className={p.restamKm <= 0 ? styles.textoVencido : ""}>
                                <Gauge size={13} style={{ marginRight: 3, verticalAlign: "middle" }} />
                                {p.restamKm <= 0
                                  ? `${Math.abs(p.restamKm).toLocaleString("pt-BR")} km atrás`
                                  : `Faltam ${p.restamKm.toLocaleString("pt-BR")} km`}
                              </span>
                            )}
                            {p.restamDias !== undefined && (
                              <span className={p.restamDias <= 0 ? styles.textoVencido : ""}>
                                <Calendar size={13} style={{ marginRight: 3, verticalAlign: "middle" }} />
                                {p.restamDias <= 0
                                  ? `Venceu há ${Math.abs(p.restamDias)} dias`
                                  : `Faltam ${p.restamDias} dias`}
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          <span className={statusClass}>
                            {p.status === "VENCIDA" && <XCircle size={14} weight="bold" />}
                            {p.status === "PROXIMA" && <Warning size={14} weight="bold" />}
                            {p.status === "PENDENTE" && <CheckCircle size={14} weight="bold" />}
                            {p.status}
                          </span>
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <button
                            type="button"
                            className={styles.botaoRealizar}
                            onClick={() => tratarAbrirRealizar(p)}
                            title="Registrar execução desta manutenção"
                          >
                            <Check size={14} weight="bold" /> Realizar
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* CONTEÚDO DA ABA 2: HISTÓRICO GERAL */}
        {abaAtiva === "HISTORICO" && (
          <div className={styles.tabelaWrapper}>
            {carregando ? (
              <div className={styles.estadoVazio}>
                <ArrowClockwise size={32} className={styles.girando} />
                <p>Carregando histórico de manutenções...</p>
              </div>
            ) : historicoFiltrado.length === 0 ? (
              <div className={styles.estadoVazio}>
                <Wrench size={48} weight="duotone" />
                <p>Nenhuma manutenção registrada no histórico.</p>
              </div>
            ) : (
              <table className={styles.tabela}>
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Veículo</th>
                    <th>Tipo</th>
                    <th>Descrição do Serviço</th>
                    <th>Oficina / Empresa</th>
                    <th>KM</th>
                    <th>Valor Total</th>
                    <th>Observação</th>
                  </tr>
                </thead>
                <tbody>
                  {historicoFiltrado.map((h) => (
                    <tr key={h.id}>
                      <td>
                        <span className={styles.colunaData}>{formatarData(h.data)}</span>
                      </td>
                      <td>
                        <div className={styles.colunaVeiculo}>
                          <strong>{h.veiculo?.placa || "-"}</strong>
                          <small>{h.veiculo?.modelo}</small>
                        </div>
                      </td>
                      <td>
                        <span
                          className={
                            h.tipo === "PREVENTIVA"
                              ? styles.badgePreventiva
                              : styles.badgeCorretiva
                          }
                        >
                          {h.tipo}
                        </span>
                      </td>
                      <td>
                        <strong className={styles.colunaDescricao}>{h.descricao}</strong>
                        {h.motivo && <small style={{ display: "block", color: "var(--gray-500)" }}>{h.motivo}</small>}
                      </td>
                      <td>
                        <span className={styles.colunaTexto}>
                          {h.empresa?.nome || "Oficina interna / Própria"}
                        </span>
                      </td>
                      <td>
                        <span className={styles.colunaTexto}>
                          {h.km ? `${Number(h.km).toLocaleString("pt-BR")} km` : "-"}
                        </span>
                      </td>
                      <td>
                        <strong className={styles.colunaValor}>{formatarMoeda(h.valor)}</strong>
                      </td>
                      <td>
                        <span className={styles.colunaObservacao} title={h.observacao || ""}>
                          {h.observacao || "-"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* CONTEÚDO DA ABA 3: OFICINAS PARCEIRAS */}
        {abaAtiva === "OFICINAS" && (
          <div className={styles.gridOficinas}>
            {carregando ? (
              <div className={styles.estadoVazio} style={{ gridColumn: "1 / -1" }}>
                <ArrowClockwise size={32} className={styles.girando} />
                <p>Carregando oficinas parceiras...</p>
              </div>
            ) : oficinasFiltradas.length === 0 ? (
              <div className={styles.estadoVazio} style={{ gridColumn: "1 / -1" }}>
                <Buildings size={48} weight="duotone" />
                <p>Nenhuma oficina cadastrada.</p>
              </div>
            ) : (
              oficinasFiltradas.map((ofic) => (
                <div key={ofic.id} className={styles.cardOficina}>
                  <div className={styles.cardOficinaHeader}>
                    <div className={styles.oficinaIcone}>
                      <Buildings size={22} weight="bold" />
                    </div>
                    <div>
                      <h3 className={styles.oficinaNome}>{ofic.nome}</h3>
                      <span className={styles.oficinaResponsavel}>
                        Contato: {ofic.responsavel || "Não informado"}
                      </span>
                    </div>
                  </div>
                  <div className={styles.oficinaCorpo}>
                    <p>
                      <strong>Telefone:</strong> {ofic.telefone || "-"}
                    </p>
                    <p>
                      <strong>CNPJ:</strong> {ofic.cnpj || "-"}
                    </p>
                    <p>
                      <strong>Endereço:</strong> {ofic.endereco || "-"}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </main>

      {/* MODAL: NOVA MANUTENÇÃO PROGRAMADA */}
      {modalNovaProgramada && (
        <div className={styles.modalOverlay} onClick={() => setModalNovaProgramada(false)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>Nova Manutenção Preventiva Programada</h3>
              <button
                type="button"
                className={styles.botaoFechar}
                onClick={() => setModalNovaProgramada(false)}
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={tratarSalvarNovaProgramada} className={styles.modalForm}>
              <div className={styles.formGrupo}>
                <label>Veículo *</label>
                <select
                  value={formProg.veiculoId}
                  onChange={(e) => setFormProg({ ...formProg, veiculoId: e.target.value })}
                  className={styles.modalSelect}
                  required
                >
                  <option value="">Selecione o veículo...</option>
                  {veiculos.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.placa} - {v.marca} {v.modelo} (KM: {Number(v.kmAtual || 0).toLocaleString("pt-BR")})
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.formGrupo}>
                <label>Nome do Item / Serviço *</label>
                <input
                  type="text"
                  placeholder="Ex: Troca de Óleo Lubrificante e Filtro"
                  value={formProg.nome}
                  onChange={(e) => setFormProg({ ...formProg, nome: e.target.value })}
                  className={styles.modalInput}
                  required
                />
              </div>

              <div className={styles.gridDois}>
                <div className={styles.formGrupo}>
                  <label>Intervalo em KM</label>
                  <input
                    type="number"
                    placeholder="Ex: 10000"
                    value={formProg.intervaloKm}
                    onChange={(e) => setFormProg({ ...formProg, intervaloKm: e.target.value })}
                    className={styles.modalInput}
                  />
                </div>
                <div className={styles.formGrupo}>
                  <label>Intervalo em Dias</label>
                  <input
                    type="number"
                    placeholder="Ex: 90"
                    value={formProg.intervaloDias}
                    onChange={(e) => setFormProg({ ...formProg, intervaloDias: e.target.value })}
                    className={styles.modalInput}
                  />
                </div>
              </div>

              <div className={styles.gridDois}>
                <div className={styles.formGrupo}>
                  <label>Última KM Executada</label>
                  <input
                    type="number"
                    placeholder="Ex: 140000"
                    value={formProg.ultimaKm}
                    onChange={(e) => setFormProg({ ...formProg, ultimaKm: e.target.value })}
                    className={styles.modalInput}
                  />
                </div>
                <div className={styles.formGrupo}>
                  <label>Última Data Realizada</label>
                  <input
                    type="date"
                    value={formProg.ultimaData}
                    onChange={(e) => setFormProg({ ...formProg, ultimaData: e.target.value })}
                    className={styles.modalInput}
                  />
                </div>
              </div>

              <div className={styles.modalRodape}>
                <button
                  type="button"
                  className={styles.botaoCancelar}
                  onClick={() => setModalNovaProgramada(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className={styles.botaoSalvar} disabled={salvando}>
                  <FloppyDisk size={18} /> {salvando ? "Salvando..." : "Salvar Programada"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: REALIZAR MANUTENÇÃO PROGRAMADA */}
      {modalRealizar && programadaSelecionada && (
        <div className={styles.modalOverlay} onClick={() => setModalRealizar(false)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <div>
                <p className={styles.subtituloModal}>Registro de Execução</p>
                <h3>Realizar: {programadaSelecionada.nome}</h3>
              </div>
              <button
                type="button"
                className={styles.botaoFechar}
                onClick={() => setModalRealizar(false)}
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={tratarSalvarRealizacao} className={styles.modalForm}>
              <div className={styles.gridDois}>
                <div className={styles.formGrupo}>
                  <label>Data da Execução *</label>
                  <input
                    type="date"
                    value={formRealizar.data}
                    onChange={(e) => setFormRealizar({ ...formRealizar, data: e.target.value })}
                    className={styles.modalInput}
                    required
                  />
                </div>
                <div className={styles.formGrupo}>
                  <label>KM Odômetro no Momento *</label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="Ex: 145150"
                    value={formRealizar.km}
                    onChange={(e) => setFormRealizar({ ...formRealizar, km: e.target.value })}
                    className={styles.modalInput}
                    required
                  />
                </div>
              </div>

              <div className={styles.gridDois}>
                <div className={styles.formGrupo}>
                  <label>Valor Total do Serviço (R$) *</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="Ex: 450.00"
                    value={formRealizar.valor}
                    onChange={(e) => setFormRealizar({ ...formRealizar, valor: e.target.value })}
                    className={styles.modalInput}
                    required
                  />
                </div>
                <div className={styles.formGrupo}>
                  <label>Oficina Parceira</label>
                  <select
                    value={formRealizar.empresaId}
                    onChange={(e) => setFormRealizar({ ...formRealizar, empresaId: e.target.value })}
                    className={styles.modalSelect}
                  >
                    <option value="">Oficina Interna / Própria</option>
                    {oficinas.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.nome}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className={styles.formGrupo}>
                <label>Condutor / Motorista</label>
                <select
                  value={formRealizar.motoristaId}
                  onChange={(e) => setFormRealizar({ ...formRealizar, motoristaId: e.target.value })}
                  className={styles.modalSelect}
                >
                  <option value="">Não informado</option>
                  {motoristas.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.formGrupo}>
                <label>Descrição do que foi feito</label>
                <input
                  type="text"
                  value={formRealizar.descricao}
                  onChange={(e) => setFormRealizar({ ...formRealizar, descricao: e.target.value })}
                  className={styles.modalInput}
                />
              </div>

              <div className={styles.formGrupo}>
                <label>Observações</label>
                <textarea
                  rows={2}
                  value={formRealizar.observacao}
                  onChange={(e) => setFormRealizar({ ...formRealizar, observacao: e.target.value })}
                  className={styles.modalTextarea}
                />
              </div>

              <div className={styles.modalRodape}>
                <button
                  type="button"
                  className={styles.botaoCancelar}
                  onClick={() => setModalRealizar(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className={styles.botaoSalvar} disabled={salvando}>
                  <Check size={18} weight="bold" /> {salvando ? "Registrando..." : "Confirmar Execução"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: LANÇAR MANUTENÇÃO AVULSA */}
      {modalNovaAvulsa && (
        <div className={styles.modalOverlay} onClick={() => setModalNovaAvulsa(false)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>Lançar Manutenção Geral / Corretiva</h3>
              <button
                type="button"
                className={styles.botaoFechar}
                onClick={() => setModalNovaAvulsa(false)}
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={tratarSalvarAvulsa} className={styles.modalForm}>
              <div className={styles.gridDois}>
                <div className={styles.formGrupo}>
                  <label>Veículo *</label>
                  <select
                    value={formAvulsa.veiculoId}
                    onChange={(e) => setFormAvulsa({ ...formAvulsa, veiculoId: e.target.value })}
                    className={styles.modalSelect}
                    required
                  >
                    <option value="">Selecione o veículo...</option>
                    {veiculos.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.placa} - {v.marca} {v.modelo}
                      </option>
                    ))}
                  </select>
                </div>
                <div className={styles.formGrupo}>
                  <label>Tipo de Manutenção</label>
                  <select
                    value={formAvulsa.tipo}
                    onChange={(e) => setFormAvulsa({ ...formAvulsa, tipo: e.target.value })}
                    className={styles.modalSelect}
                  >
                    <option value="CORRETIVA">Corretiva (Conserto/Reparo)</option>
                    <option value="PREVENTIVA">Preventiva Avulsa</option>
                    <option value="OUTRO">Outro Serviço</option>
                  </select>
                </div>
              </div>

              <div className={styles.gridDois}>
                <div className={styles.formGrupo}>
                  <label>Data *</label>
                  <input
                    type="date"
                    value={formAvulsa.data}
                    onChange={(e) => setFormAvulsa({ ...formAvulsa, data: e.target.value })}
                    className={styles.modalInput}
                    required
                  />
                </div>
                <div className={styles.formGrupo}>
                  <label>KM Odômetro</label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="Ex: 145200"
                    value={formAvulsa.km}
                    onChange={(e) => setFormAvulsa({ ...formAvulsa, km: e.target.value })}
                    className={styles.modalInput}
                  />
                </div>
              </div>

              <div className={styles.gridDois}>
                <div className={styles.formGrupo}>
                  <label>Valor Total (R$) *</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="Ex: 350.00"
                    value={formAvulsa.valor}
                    onChange={(e) => setFormAvulsa({ ...formAvulsa, valor: e.target.value })}
                    className={styles.modalInput}
                    required
                  />
                </div>
                <div className={styles.formGrupo}>
                  <label>Oficina / Empresa</label>
                  <select
                    value={formAvulsa.empresaId}
                    onChange={(e) => setFormAvulsa({ ...formAvulsa, empresaId: e.target.value })}
                    className={styles.modalSelect}
                  >
                    <option value="">Oficina Interna / Própria</option>
                    {oficinas.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.nome}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className={styles.formGrupo}>
                <label>Descrição do Reparo / Serviço *</label>
                <input
                  type="text"
                  placeholder="Ex: Troca de pastilhas de freio dianteiras"
                  value={formAvulsa.descricao}
                  onChange={(e) => setFormAvulsa({ ...formAvulsa, descricao: e.target.value })}
                  className={styles.modalInput}
                  required
                />
              </div>

              <div className={styles.formGrupo}>
                <label>Motivo / Causa da Quebra</label>
                <input
                  type="text"
                  placeholder="Ex: Desgaste natural durante rota"
                  value={formAvulsa.motivo}
                  onChange={(e) => setFormAvulsa({ ...formAvulsa, motivo: e.target.value })}
                  className={styles.modalInput}
                />
              </div>

              <div className={styles.modalRodape}>
                <button
                  type="button"
                  className={styles.botaoCancelar}
                  onClick={() => setModalNovaAvulsa(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className={styles.botaoSalvar} disabled={salvando}>
                  <FloppyDisk size={18} /> {salvando ? "Salvando..." : "Salvar Manutenção"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: NOVA OFICINA */}
      {modalNovaOficina && (
        <div className={styles.modalOverlay} onClick={() => setModalNovaOficina(false)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>Cadastrar Oficina Mecânica Parceira</h3>
              <button
                type="button"
                className={styles.botaoFechar}
                onClick={() => setModalNovaOficina(false)}
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={tratarSalvarOficina} className={styles.modalForm}>
              <div className={styles.formGrupo}>
                <label>Nome da Oficina / Razão Social *</label>
                <input
                  type="text"
                  placeholder="Ex: Auto Mecânica São Cristóvão"
                  value={formOficina.nome}
                  onChange={(e) => setFormOficina({ ...formOficina, nome: e.target.value })}
                  className={styles.modalInput}
                  required
                />
              </div>

              <div className={styles.gridDois}>
                <div className={styles.formGrupo}>
                  <label>Telefone / WhatsApp</label>
                  <input
                    type="text"
                    placeholder="Ex: (47) 3622-0000"
                    value={formOficina.telefone}
                    onChange={(e) => setFormOficina({ ...formOficina, telefone: e.target.value })}
                    className={styles.modalInput}
                  />
                </div>
                <div className={styles.formGrupo}>
                  <label>Responsável / Mecânico Contato</label>
                  <input
                    type="text"
                    placeholder="Ex: Seu Mário"
                    value={formOficina.responsavel}
                    onChange={(e) => setFormOficina({ ...formOficina, responsavel: e.target.value })}
                    className={styles.modalInput}
                  />
                </div>
              </div>

              <div className={styles.gridDois}>
                <div className={styles.formGrupo}>
                  <label>CNPJ</label>
                  <input
                    type="text"
                    placeholder="00.000.000/0000-00"
                    value={formOficina.cnpj}
                    onChange={(e) => setFormOficina({ ...formOficina, cnpj: e.target.value })}
                    className={styles.modalInput}
                  />
                </div>
                <div className={styles.formGrupo}>
                  <label>Endereço Completo</label>
                  <input
                    type="text"
                    placeholder="Rua, Número, Bairro"
                    value={formOficina.endereco}
                    onChange={(e) => setFormOficina({ ...formOficina, endereco: e.target.value })}
                    className={styles.modalInput}
                  />
                </div>
              </div>

              <div className={styles.modalRodape}>
                <button
                  type="button"
                  className={styles.botaoCancelar}
                  onClick={() => setModalNovaOficina(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className={styles.botaoSalvar} disabled={salvando}>
                  <FloppyDisk size={18} /> {salvando ? "Cadastrando..." : "Cadastrar Oficina"}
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
