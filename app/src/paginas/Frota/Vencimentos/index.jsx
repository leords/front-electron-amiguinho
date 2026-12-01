import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Cabecalho from "../../../componentes/Cabecalho";
import Rodape from "../../../componentes/Rodape";
import { ToastRadix } from "../../../componentes/ui/notificacao/notificacao";
import { usarToast } from "../../../componentes/Context/toastContext";
import {
  listarVencimentosFrota,
  criarVencimentoFrota,
} from "../../../operadores/API/frota/vencimentos.js";
import { useVeiculosFrota } from "../../../hooks/useVeiculosFrota.js";
import styles from "./styles.module.css";
import {
  CalendarCheck,
  PlusCircle,
  MagnifyingGlass,
  ArrowClockwise,
  ArrowLeft,
  Calendar,
  Truck,
  CheckCircle,
  Warning,
  XCircle,
  X,
  FloppyDisk,
  ShieldCheck,
  FileText,
  User,
} from "@phosphor-icons/react";

function formatarData(dataIso) {
  if (!dataIso) return "-";
  const [ano, mes, dia] = dataIso.slice(0, 10).split("-");
  return `${dia}/${mes}/${ano}`;
}

export default function VencimentosFrota() {
  const navegar = useNavigate();
  const { mensagem, setMensagem } = usarToast();
  const { veiculos } = useVeiculosFrota();

  const [vencimentos, setVencimentos] = useState([]);
  const [carregando, setCarregando] = useState(true);

  const [busca, setBusca] = useState("");
  const [filtroTipo, setFiltroTipo] = useState("TODOS");
  const [filtroVeiculo, setFiltroVeiculo] = useState("");

  const [modalNovo, setModalNovo] = useState(false);
  const [salvando, setSalvando] = useState(false);

  const [form, setForm] = useState({
    nome: "",
    tipo: "SEGURO",
    dataVencimento: "",
    descricao: "",
    responsavel: "",
    veiculoId: "",
  });

  const carregarVencimentos = useCallback(async () => {
    setCarregando(true);
    try {
      const params = {};
      if (filtroTipo !== "TODOS") params.tipo = filtroTipo;
      if (filtroVeiculo) params.veiculoId = filtroVeiculo;

      const dados = await listarVencimentosFrota(params);
      setVencimentos(Array.isArray(dados) ? dados : []);
    } catch (error) {
      console.error("Erro ao carregar vencimentos:", error);
      setVencimentos([]);
    } finally {
      setCarregando(false);
    }
  }, [filtroTipo, filtroVeiculo]);

  useEffect(() => {
    carregarVencimentos();
  }, [carregarVencimentos]);

  const vencimentosFiltrados = useMemo(() => {
    return vencimentos.filter((v) => {
      if (!busca.trim()) return true;
      const b = busca.toLowerCase();
      return (
        v.nome?.toLowerCase().includes(b) ||
        v.descricao?.toLowerCase().includes(b) ||
        v.responsavel?.toLowerCase().includes(b) ||
        v.veiculo?.placa?.toLowerCase().includes(b)
      );
    });
  }, [vencimentos, busca]);

  const contadores = useMemo(() => {
    const total = vencimentosFiltrados.length;
    const vencidos = vencimentosFiltrados.filter((v) => v.status === "VENCIDO").length;
    const proximos = vencimentosFiltrados.filter((v) => v.status === "PROXIMO").length;
    const emDia = vencimentosFiltrados.filter((v) => v.status === "EM_DIA").length;
    return { total, vencidos, proximos, emDia };
  }, [vencimentosFiltrados]);

  const tratarSalvar = async (e) => {
    e.preventDefault();
    if (!form.nome || !form.dataVencimento) {
      setMensagem({ tipo: "erro", texto: "Preencha o nome e a data de vencimento" });
      return;
    }

    setSalvando(true);
    try {
      const payload = {
        nome: form.nome.trim(),
        tipo: form.tipo,
        dataVencimento: form.dataVencimento,
        descricao: form.descricao.trim() || undefined,
        responsavel: form.responsavel.trim() || undefined,
        veiculoId: form.veiculoId ? Number(form.veiculoId) : undefined,
      };

      await criarVencimentoFrota(payload);
      setMensagem({ tipo: "sucesso", texto: "Vencimento cadastrado com sucesso!" });
      setModalNovo(false);
      setForm({
        nome: "",
        tipo: "SEGURO",
        dataVencimento: "",
        descricao: "",
        responsavel: "",
        veiculoId: "",
      });
      carregarVencimentos();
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
              <CalendarCheck size={24} weight="fill" />
            </div>
            <div>
              <p className={styles.pageSubtitulo}>Gestão de Frota</p>
              <h1 className={styles.pageTitulo}>Cronograma de Vencimentos & Prazos</h1>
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
              onClick={carregarVencimentos}
              title="Atualizar lista"
            >
              <ArrowClockwise size={16} weight="bold" />
            </button>

            <button
              type="button"
              className={styles.botaoNovo}
              onClick={() => setModalNovo(true)}
            >
              <PlusCircle size={18} weight="bold" />
              Novo Vencimento
            </button>
          </div>
        </div>

        {/* CARDS RESUMO */}
        <div className={styles.gridResumo}>
          <div className={styles.cardResumo}>
            <span className={styles.cardLabel}>Total de Prazos</span>
            <strong className={styles.cardValor}>{contadores.total}</strong>
          </div>
          <div className={`${styles.cardResumo} ${styles.cardVencido}`}>
            <span className={styles.cardLabel}>Vencidos / Atrasados</span>
            <strong className={styles.cardValor}>{contadores.vencidos}</strong>
          </div>
          <div className={`${styles.cardResumo} ${styles.cardProximo}`}>
            <span className={styles.cardLabel}>Vencendo em Breve</span>
            <strong className={styles.cardValor}>{contadores.proximos}</strong>
          </div>
          <div className={`${styles.cardResumo} ${styles.cardEmDia}`}>
            <span className={styles.cardLabel}>Em Dia</span>
            <strong className={styles.cardValor}>{contadores.emDia}</strong>
          </div>
        </div>

        {/* BARRA DE FILTROS */}
        <div className={styles.barraFiltros}>
          <div className={styles.campoBuscaWrapper}>
            <MagnifyingGlass size={18} className={styles.iconeBusca} />
            <input
              type="text"
              placeholder="Buscar por seguro, documento, placa ou responsável..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className={styles.inputBusca}
            />
          </div>

          <div className={styles.filtrosSelect}>
            <select
              value={filtroTipo}
              onChange={(e) => setFiltroTipo(e.target.value)}
              className={styles.selectFiltro}
            >
              <option value="TODOS">Todos os Tipos</option>
              <option value="SEGURO">Seguros / Apólices</option>
              <option value="DOCUMENTO_VEICULO">Documento Veículo / IPVA / CRLV</option>
              <option value="LICENCA">Licenças / Alvarás</option>
              <option value="CERTIFICADO">Certificados e Laudos</option>
              <option value="CONTRATO">Contratos</option>
              <option value="OUTRO">Outros</option>
            </select>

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
          </div>
        </div>

        {/* TABELA DE VENCIMENTOS */}
        <div className={styles.tabelaWrapper}>
          {carregando ? (
            <div className={styles.estadoVazio}>
              <ArrowClockwise size={32} className={styles.girando} />
              <p>Carregando vencimentos e cronogramas...</p>
            </div>
          ) : vencimentosFiltrados.length === 0 ? (
            <div className={styles.estadoVazio}>
              <CalendarCheck size={48} weight="duotone" />
              <p>Nenhum vencimento encontrado para os filtros selecionados.</p>
            </div>
          ) : (
            <table className={styles.tabela}>
              <thead>
                <tr>
                  <th>Vencimento / Item</th>
                  <th>Tipo</th>
                  <th>Veículo Vinculado</th>
                  <th>Data Limite</th>
                  <th>Contagem Regressiva</th>
                  <th>Responsável</th>
                  <th>Status</th>
                  <th>Descrição / Observação</th>
                </tr>
              </thead>
              <tbody>
                {vencimentosFiltrados.map((v) => {
                  const statusClass =
                    v.status === "VENCIDO"
                      ? styles.badgeVencido
                      : v.status === "PROXIMO"
                      ? styles.badgeProximo
                      : styles.badgeEmDia;

                  return (
                    <tr key={v.id}>
                      <td>
                        <strong className={styles.colunaNome}>{v.nome}</strong>
                      </td>
                      <td>
                        <span className={styles.badgeTipo}>
                          {v.tipo === "SEGURO" ? (
                            <ShieldCheck size={13} style={{ marginRight: 4 }} />
                          ) : (
                            <FileText size={13} style={{ marginRight: 4 }} />
                          )}
                          {v.tipo.replace("_", " ")}
                        </span>
                      </td>
                      <td>
                        {v.veiculo ? (
                          <div className={styles.colunaVeiculo}>
                            <Truck size={14} style={{ verticalAlign: "middle", marginRight: 4 }} />
                            <strong>{v.veiculo.placa}</strong> ({v.veiculo.modelo})
                          </div>
                        ) : (
                          <span style={{ color: "var(--gray-500)" }}>Geral / Distribuidora</span>
                        )}
                      </td>
                      <td>
                        <strong className={styles.colunaData}>
                          {formatarData(v.dataVencimento)}
                        </strong>
                      </td>
                      <td>
                        <div className={styles.colunaRegressiva}>
                          {v.restamDias !== undefined && (
                            <span
                              className={
                                v.restamDias <= 0
                                  ? styles.textoVencido
                                  : v.restamDias <= 15
                                  ? styles.textoProximo
                                  : ""
                              }
                            >
                              <Calendar size={13} style={{ marginRight: 3, verticalAlign: "middle" }} />
                              {v.restamDias <= 0
                                ? `Venceu há ${Math.abs(v.restamDias)} dia(s)`
                                : `Faltam ${v.restamDias} dia(s)`}
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        <span className={styles.colunaTexto}>
                          <User size={14} style={{ verticalAlign: "middle", marginRight: 4 }} />
                          {v.responsavel || "-"}
                        </span>
                      </td>
                      <td>
                        <span className={statusClass}>
                          {v.status === "VENCIDO" && <XCircle size={14} weight="bold" />}
                          {v.status === "PROXIMO" && <Warning size={14} weight="bold" />}
                          {v.status === "EM_DIA" && <CheckCircle size={14} weight="bold" />}
                          {v.status === "EM_DIA" ? "Em Dia" : v.status}
                        </span>
                      </td>
                      <td>
                        <span className={styles.colunaObservacao} title={v.descricao || ""}>
                          {v.descricao || "-"}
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

      {/* MODAL NOVO VENCIMENTO */}
      {modalNovo && (
        <div className={styles.modalOverlay} onClick={() => setModalNovo(false)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>Cadastrar Novo Vencimento Programado</h3>
              <button
                type="button"
                className={styles.botaoFechar}
                onClick={() => setModalNovo(false)}
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={tratarSalvar} className={styles.modalForm}>
              <div className={styles.formGrupo}>
                <label>Título / Nome do Documento *</label>
                <input
                  type="text"
                  placeholder="Ex: Seguro Obrigatório & Carga - Mercedes 608"
                  value={form.nome}
                  onChange={(e) => setForm({ ...form, nome: e.target.value })}
                  className={styles.modalInput}
                  required
                />
              </div>

              <div className={styles.gridDois}>
                <div className={styles.formGrupo}>
                  <label>Tipo *</label>
                  <select
                    value={form.tipo}
                    onChange={(e) => setForm({ ...form, tipo: e.target.value })}
                    className={styles.modalSelect}
                    required
                  >
                    <option value="SEGURO">Seguro / Apólice</option>
                    <option value="DOCUMENTO_VEICULO">Documento Veículo / IPVA / CRLV</option>
                    <option value="LICENCA">Licença / Alvará</option>
                    <option value="CERTIFICADO">Certificado / Laudo</option>
                    <option value="CONTRATO">Contrato</option>
                    <option value="OUTRO">Outro</option>
                  </select>
                </div>
                <div className={styles.formGrupo}>
                  <label>Data de Vencimento *</label>
                  <input
                    type="date"
                    value={form.dataVencimento}
                    onChange={(e) => setForm({ ...form, dataVencimento: e.target.value })}
                    className={styles.modalInput}
                    required
                  />
                </div>
              </div>

              <div className={styles.gridDois}>
                <div className={styles.formGrupo}>
                  <label>Veículo Associado (Opcional)</label>
                  <select
                    value={form.veiculoId}
                    onChange={(e) => setForm({ ...form, veiculoId: e.target.value })}
                    className={styles.modalSelect}
                  >
                    <option value="">Nenhum / Vencimento Geral da Distribuidora</option>
                    {veiculos.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.placa} - {v.marca} {v.modelo}
                      </option>
                    ))}
                  </select>
                </div>
                <div className={styles.formGrupo}>
                  <label>Responsável pelo Acompanhamento</label>
                  <input
                    type="text"
                    placeholder="Ex: Léo (Administrativo)"
                    value={form.responsavel}
                    onChange={(e) => setForm({ ...form, responsavel: e.target.value })}
                    className={styles.modalInput}
                  />
                </div>
              </div>

              <div className={styles.formGrupo}>
                <label>Descrição Detalhada / Número de Apólice</label>
                <textarea
                  rows={2}
                  placeholder="Número da apólice Allianz, contato da seguradora..."
                  value={form.descricao}
                  onChange={(e) => setForm({ ...form, descricao: e.target.value })}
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
                  <FloppyDisk size={18} /> {salvando ? "Salvando..." : "Cadastrar Vencimento"}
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
