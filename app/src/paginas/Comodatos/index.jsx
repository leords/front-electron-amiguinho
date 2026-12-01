import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Cabecalho from "../../componentes/Cabecalho";
import Rodape from "../../componentes/Rodape";
import { ToastRadix } from "../../componentes/ui/notificacao/notificacao";
import { usarToast } from "../../componentes/Context/toastContext";
import {
  listarComodatos,
  listarEquipamentosComodato,
  cadastrarEquipamentoComodato,
  criarComodato,
  adicionarMovimentoComodato,
  fecharComodato,
  obterTermoComodato,
} from "../../operadores/API/comodato/comodatos.js";
import { obterRelatorioFrota } from "../../operadores/API/frota/dashboard.js";
import { useClientesExterno } from "../../hooks/useClientesExterno.js";
import styles from "./styles.module.css";
import {
  Handshake,
  PlusCircle,
  MagnifyingGlass,
  ArrowClockwise,
  ArrowLeft,
  FileText,
  ArrowsLeftRight,
  CheckCircle,
  XCircle,
  Printer,
  X,
  FloppyDisk,
  Warning,
  Buildings,
  Tag,
  CurrencyDollar,
  User,
  Package,
  DownloadSimple,
} from "@phosphor-icons/react";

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

export default function Comodatos() {
  const navegar = useNavigate();
  const { mensagem, setMensagem } = usarToast();
  const { clientes } = useClientesExterno();

  const [comodatos, setComodatos] = useState([]);
  const [equipamentos, setEquipamentos] = useState([]);
  const [carregando, setCarregando] = useState(true);

  const [filtroStatus, setFiltroStatus] = useState("ABERTO");
  const [busca, setBusca] = useState("");

  // Modais
  const [modalNovoComodato, setModalNovoComodato] = useState(false);
  const [modalNovoEquipamento, setModalNovoEquipamento] = useState(false);
  const [modalMovimento, setModalMovimento] = useState(false);
  const [comodatoSelecionado, setComodatoSelecionado] = useState(null);

  // Termo Formal para Impressão
  const [modalTermo, setModalTermo] = useState(false);
  const [dadosTermo, setDadosTermo] = useState(null);
  const [carregandoTermo, setCarregandoTermo] = useState(false);

  // Formulário Novo Comodato
  const [formNovo, setFormNovo] = useState({
    clienteId: "",
    responsavel: "",
    equipamentoId: "",
    quantidade: "1",
    observacao: "Entrega inicial de comodato",
  });

  // Formulário Novo Equipamento
  const [formEquipamento, setFormEquipamento] = useState({
    nome: "",
    valorReferencia: "",
  });

  // Formulário Movimentação (+/-)
  const [formMov, setFormMov] = useState({
    tipo: "ENTRADA",
    equipamentoId: "",
    quantidade: "1",
    observacao: "",
  });

  const [salvando, setSalvando] = useState(false);
  const [exportandoCsv, setExportandoCsv] = useState(false);

  const tratarExportarCsv = async () => {
    setExportandoCsv(true);
    try {
      const params = {
        tipoRelatorio: "COMODATOS_ABERTOS",
        formato: "csv",
      };

      const blob = await obterRelatorioFrota(params);

      const url = window.URL.createObjectURL(
        new Blob([blob], { type: "text/csv;charset=utf-8;" })
      );
      const link = document.createElement("a");
      link.href = url;
      const dataStr = new Date().toISOString().slice(0, 10);
      link.setAttribute("download", `relatorio_comodatos_ativos_${dataStr}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      setMensagem({
        tipo: "sucesso",
        texto: "Planilha de comodatos ativos exportada com sucesso!",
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

  const carregarDados = useCallback(async () => {
    setCarregando(true);
    try {
      const [listaComodatos, listaEquips] = await Promise.all([
        listarComodatos(filtroStatus !== "TODOS" ? { status: filtroStatus } : {}),
        listarEquipamentosComodato(),
      ]);
      setComodatos(Array.isArray(listaComodatos) ? listaComodatos : []);
      setEquipamentos(Array.isArray(listaEquips) ? listaEquips : []);
    } catch (error) {
      console.error("Erro ao carregar comodatos:", error);
      setComodatos([]);
    } finally {
      setCarregando(false);
    }
  }, [filtroStatus]);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  const comodatosFiltrados = useMemo(() => {
    return comodatos.filter((c) => {
      if (!busca.trim()) return true;
      const b = busca.toLowerCase();
      return (
        c.cliente?.nome?.toLowerCase().includes(b) ||
        c.cliente?.cnpj?.includes(b) ||
        c.cliente?.cidade?.toLowerCase().includes(b) ||
        c.responsavel?.toLowerCase().includes(b)
      );
    });
  }, [comodatos, busca]);

  // Abertura do Modal de Movimentação
  const tratarAbrirMovimento = (comodato) => {
    setComodatoSelecionado(comodato);
    setFormMov({
      tipo: "ENTRADA",
      equipamentoId: equipamentos[0]?.id ? String(equipamentos[0].id) : "",
      quantidade: "1",
      observacao: "",
    });
    setModalMovimento(true);
  };

  // Salvar Movimentação com Validação de Saldo na Devolução
  const tratarSalvarMovimento = async (e) => {
    e.preventDefault();
    if (!formMov.equipamentoId || !formMov.quantidade || Number(formMov.quantidade) <= 0) {
      setMensagem({ tipo: "erro", texto: "Informe o equipamento e uma quantidade válida" });
      return;
    }

    const qtd = Number(formMov.quantidade);
    const eqId = Number(formMov.equipamentoId);

    // REGRA DE OURO: Validação de Saldo na Devolução
    if (formMov.tipo === "DEVOLUCAO") {
      const itemSaldo = comodatoSelecionado?.equipamentosSaldo?.find(
        (eq) => eq.equipamentoId === eqId
      );
      const saldoAtual = itemSaldo?.saldo || 0;

      if (qtd > saldoAtual) {
        setMensagem({
          tipo: "erro",
          texto: `Quantidade inválida: O cliente possui apenas ${saldoAtual} unidade(s) deste equipamento em posse. Não é possível devolver mais que o saldo atual.`,
        });
        return;
      }
    }

    setSalvando(true);
    try {
      await adicionarMovimentoComodato(comodatoSelecionado.id, {
        tipo: formMov.tipo,
        equipamentoId: eqId,
        quantidade: qtd,
        observacao: formMov.observacao.trim() || undefined,
      });

      setMensagem({ tipo: "sucesso", texto: "Movimentação registrada com sucesso!" });
      setModalMovimento(false);
      carregarDados();
    } catch (err) {
      setMensagem({ tipo: "erro", texto: err.message });
    } finally {
      setSalvando(false);
    }
  };

  // Abrir Modal de Termo Formal para Impressão
  const tratarAbrirTermo = async (comodato) => {
    setCarregandoTermo(true);
    setModalTermo(true);
    try {
      const termo = await obterTermoComodato(comodato.id);
      setDadosTermo(termo);
    } catch (err) {
      setMensagem({ tipo: "erro", texto: err.message });
      setModalTermo(false);
    } finally {
      setCarregandoTermo(false);
    }
  };

  // Encerrar Contrato (apenas se todos os saldos forem zerados)
  const tratarEncerrarContrato = async (comodato) => {
    const temSaldo = comodato.equipamentosSaldo?.some((eq) => eq.saldo > 0);
    if (temSaldo) {
      setMensagem({
        tipo: "erro",
        texto: "Não é possível encerrar o comodato enquanto houver equipamentos pendentes de devolução.",
      });
      return;
    }

    if (!window.confirm("Confirma o encerramento formal deste contrato de comodato?")) return;

    try {
      await fecharComodato(comodato.id);
      setMensagem({ tipo: "sucesso", texto: "Contrato de comodato encerrado com sucesso!" });
      carregarDados();
    } catch (err) {
      setMensagem({ tipo: "erro", texto: err.message });
    }
  };

  // Salvar Novo Contrato
  const tratarSalvarNovoComodato = async (e) => {
    e.preventDefault();
    if (!formNovo.clienteId) {
      setMensagem({ tipo: "erro", texto: "Selecione o cliente" });
      return;
    }

    setSalvando(true);
    try {
      const itens = formNovo.equipamentoId
        ? [
            {
              equipamentoId: Number(formNovo.equipamentoId),
              quantidade: Number(formNovo.quantidade || 1),
            },
          ]
        : [];

      await criarComodato({
        clienteId: Number(formNovo.clienteId),
        responsavel: formNovo.responsavel.trim() || undefined,
        itens,
        observacao: formNovo.observacao.trim() || undefined,
      });

      setMensagem({ tipo: "sucesso", texto: "Contrato de comodato criado com sucesso!" });
      setModalNovoComodato(false);
      setFormNovo({
        clienteId: "",
        responsavel: "",
        equipamentoId: "",
        quantidade: "1",
        observacao: "Entrega inicial de comodato",
      });
      carregarDados();
    } catch (err) {
      setMensagem({ tipo: "erro", texto: err.message });
    } finally {
      setSalvando(false);
    }
  };

  // Salvar Novo Equipamento Patrimonial
  const tratarSalvarEquipamento = async (e) => {
    e.preventDefault();
    if (!formEquipamento.nome) {
      setMensagem({ tipo: "erro", texto: "Informe o nome do equipamento" });
      return;
    }

    setSalvando(true);
    try {
      await cadastrarEquipamentoComodato({
        nome: formEquipamento.nome.trim(),
        valorReferencia: formEquipamento.valorReferencia
          ? Number(formEquipamento.valorReferencia)
          : undefined,
      });

      setMensagem({ tipo: "sucesso", texto: "Equipamento patrimonial cadastrado!" });
      setModalNovoEquipamento(false);
      setFormEquipamento({ nome: "", valorReferencia: "" });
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
              <Handshake size={24} weight="fill" />
            </div>
            <div>
              <p className={styles.pageSubtitulo}>Gestão Patrimonial</p>
              <h1 className={styles.pageTitulo}>Comodatos de Equipamentos</h1>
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
              onClick={carregarDados}
              title="Atualizar lista"
            >
              <ArrowClockwise size={16} weight="bold" />
            </button>

            <button
              type="button"
              className={styles.botaoExportar}
              onClick={tratarExportarCsv}
              disabled={exportandoCsv}
              title="Exportar equipamentos em comodato ativo em CSV"
            >
              {exportandoCsv ? (
                <ArrowClockwise size={17} className={styles.girando} />
              ) : (
                <DownloadSimple size={17} weight="bold" />
              )}
              {exportandoCsv ? "Exportando..." : "Exportar CSV"}
            </button>

            <button
              type="button"
              className={styles.botaoEquipamento}
              onClick={() => setModalNovoEquipamento(true)}
              title="Cadastrar novo item patrimonial (Freezers, Chopeiras, etc)"
            >
              <Package size={17} weight="bold" />
              Novo Equipamento
            </button>

            <button
              type="button"
              className={styles.botaoNovo}
              onClick={() => setModalNovoComodato(true)}
            >
              <PlusCircle size={18} weight="bold" />
              Novo Comodato
            </button>
          </div>
        </div>

        {/* BARRA DE FILTROS */}
        <div className={styles.barraFiltros}>
          <div className={styles.campoBuscaWrapper}>
            <MagnifyingGlass size={18} className={styles.iconeBusca} />
            <input
              type="text"
              placeholder="Buscar por cliente, CNPJ, cidade ou responsável..."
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
              <option value="ABERTO">Contratos em Aberto (Ativos)</option>
              <option value="FECHADO">Contratos Encerrados</option>
              <option value="TODOS">Todos os Contratos</option>
            </select>
          </div>
        </div>

        {/* LISTAGEM DE COMODATOS */}
        <div className={styles.gridComodatos}>
          {carregando ? (
            <div className={styles.estadoVazio}>
              <ArrowClockwise size={32} className={styles.girando} />
              <p>Carregando contratos de comodato...</p>
            </div>
          ) : comodatosFiltrados.length === 0 ? (
            <div className={styles.estadoVazio}>
              <Handshake size={48} weight="duotone" />
              <p>Nenhum comodato encontrado para os filtros selecionados.</p>
            </div>
          ) : (
            comodatosFiltrados.map((c) => {
              const itensComSaldo = c.equipamentosSaldo?.filter((eq) => eq.saldo > 0) || [];

              return (
                <div key={c.id} className={styles.cardComodato}>
                  <div className={styles.cardHeader}>
                    <div className={styles.clienteInfo}>
                      <span className={styles.comodatoId}>
                        COM-{String(c.id).padStart(6, "0")}
                      </span>
                      <h3 className={styles.clienteNome}>
                        {c.cliente?.nome || "Cliente Externo"}
                      </h3>
                      <p className={styles.clienteDetalhe}>
                        CNPJ: {c.cliente?.cnpj || "-"} | {c.cliente?.cidade || "Região"}
                        {c.responsavel ? ` • Resp: ${c.responsavel}` : ""}
                      </p>
                    </div>

                    <div className={styles.statusBadgeWrapper}>
                      {c.status === "ABERTO" ? (
                        <span className={styles.badgeAberto}>
                          <CheckCircle size={14} weight="bold" /> Em Aberto
                        </span>
                      ) : (
                        <span className={styles.badgeFechado}>
                          <XCircle size={14} weight="bold" /> Encerrado
                        </span>
                      )}
                    </div>
                  </div>

                  {/* ITENS E SALDOS EM POSSE DO CLIENTE */}
                  <div className={styles.secaoSaldos}>
                    <span className={styles.saldosTitulo}>
                      Equipamentos em Posse do Cliente:
                    </span>
                    {itensComSaldo.length === 0 ? (
                      <p className={styles.semItens}>
                        Nenhum equipamento em posse atualmente (saldo zerado).
                      </p>
                    ) : (
                      <div className={styles.listaEquipamentos}>
                        {itensComSaldo.map((eq) => (
                          <div key={eq.equipamentoId} className={styles.itemEquipamento}>
                            <div className={styles.itemEquipamentoNome}>
                              <strong>{eq.nome}</strong>
                              <small>Ref: {formatarMoeda(eq.valorReferencia)} un.</small>
                            </div>
                            <span className={styles.itemSaldoBadge}>
                              {eq.saldo} un.
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* VALOR PATRIMONIAL TOTAL */}
                  <div className={styles.valorPatrimonial}>
                    <span>Valor Patrimonial Total em Custódia:</span>
                    <strong>{formatarMoeda(c.valorTotalReferencia)}</strong>
                  </div>

                  {/* AÇÕES DO CARD */}
                  <div className={styles.cardAcoes}>
                    <button
                      type="button"
                      className={styles.botaoAcaoMov}
                      onClick={() => tratarAbrirMovimento(c)}
                      title="Registrar Entrega ou Devolução de itens"
                    >
                      <ArrowsLeftRight size={16} weight="bold" />
                      Movimentar
                    </button>

                    <button
                      type="button"
                      className={styles.botaoAcaoTermo}
                      onClick={() => tratarAbrirTermo(c)}
                      title="Emitir Termo Formal de Comodato A4 para impressão"
                    >
                      <Printer size={16} weight="bold" />
                      Termo A4
                    </button>

                    {c.status === "ABERTO" && itensComSaldo.length === 0 && (
                      <button
                        type="button"
                        className={styles.botaoAcaoEncerrar}
                        onClick={() => tratarEncerrarContrato(c)}
                        title="Encerrar formalmente este contrato"
                      >
                        Encerrar
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </main>

      {/* MODAL: MOVIMENTAR COMODATO (+ / -) */}
      {modalMovimento && comodatoSelecionado && (
        <div className={styles.modalOverlay} onClick={() => setModalMovimento(false)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <div>
                <p className={styles.subtituloModal}>Registro de Movimentação</p>
                <h3>{comodatoSelecionado.cliente?.nome}</h3>
              </div>
              <button
                type="button"
                className={styles.botaoFechar}
                onClick={() => setModalMovimento(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={tratarSalvarMovimento} className={styles.modalForm}>
              <div className={styles.formGrupo}>
                <label>Tipo de Operação *</label>
                <div className={styles.opcoesOperacao}>
                  <label className={`${styles.radioOpcao} ${formMov.tipo === "ENTRADA" ? styles.radioAtivoVerde : ""}`}>
                    <input
                      type="radio"
                      name="tipoMov"
                      value="ENTRADA"
                      checked={formMov.tipo === "ENTRADA"}
                      onChange={() => setFormMov({ ...formMov, tipo: "ENTRADA" })}
                    />
                    Entrega de Bem (Cessão)
                  </label>
                  <label className={`${styles.radioOpcao} ${formMov.tipo === "DEVOLUCAO" ? styles.radioAtivoVermelho : ""}`}>
                    <input
                      type="radio"
                      name="tipoMov"
                      value="DEVOLUCAO"
                      checked={formMov.tipo === "DEVOLUCAO"}
                      onChange={() => setFormMov({ ...formMov, tipo: "DEVOLUCAO" })}
                    />
                    Devolução (Retirada)
                  </label>
                </div>
              </div>

              <div className={styles.formGrupo}>
                <label>Equipamento / Bem Patrimonial *</label>
                <select
                  value={formMov.equipamentoId}
                  onChange={(e) => setFormMov({ ...formMov, equipamentoId: e.target.value })}
                  className={styles.modalSelect}
                  required
                >
                  <option value="">Selecione o equipamento...</option>
                  {equipamentos.map((eq) => {
                    const saldoCliente = comodatoSelecionado?.equipamentosSaldo?.find(
                      (item) => item.equipamentoId === eq.id
                    )?.saldo || 0;

                    return (
                      <option key={eq.id} value={eq.id}>
                        {eq.nome} (Saldo atual com cliente: {saldoCliente} un.)
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className={styles.formGrupo}>
                <label>Quantidade *</label>
                <input
                  type="number"
                  min="1"
                  value={formMov.quantidade}
                  onChange={(e) => setFormMov({ ...formMov, quantidade: e.target.value })}
                  className={styles.modalInput}
                  required
                />
              </div>

              <div className={styles.formGrupo}>
                <label>Observação / Condição de Recebimento</label>
                <textarea
                  rows={2}
                  placeholder="Número de série, estado de conservação, reparos necessários..."
                  value={formMov.observacao}
                  onChange={(e) => setFormMov({ ...formMov, observacao: e.target.value })}
                  className={styles.modalTextarea}
                />
              </div>

              <div className={styles.modalRodape}>
                <button
                  type="button"
                  className={styles.botaoCancelar}
                  onClick={() => setModalMovimento(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className={styles.botaoSalvar} disabled={salvando}>
                  <FloppyDisk size={18} /> {salvando ? "Salvando..." : "Confirmar Movimentação"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: NOVO COMODATO */}
      {modalNovoComodato && (
        <div className={styles.modalOverlay} onClick={() => setModalNovoComodato(false)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>Novo Contrato de Comodato</h3>
              <button
                type="button"
                className={styles.botaoFechar}
                onClick={() => setModalNovoComodato(false)}
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={tratarSalvarNovoComodato} className={styles.modalForm}>
              <div className={styles.formGrupo}>
                <label>Cliente Externo *</label>
                <select
                  value={formNovo.clienteId}
                  onChange={(e) => setFormNovo({ ...formNovo, clienteId: e.target.value })}
                  className={styles.modalSelect}
                  required
                >
                  <option value="">Selecione o cliente...</option>
                  {clientes.map((cli) => (
                    <option key={cli.id} value={cli.id}>
                      {cli.nome} ({cli.cidade || "Sem cidade"} - CNPJ/CPF: {cli.cnpj || "-"})
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.formGrupo}>
                <label>Responsável / Contato no Estabelecimento</label>
                <input
                  type="text"
                  placeholder="Ex: João da Silva (Gerente)"
                  value={formNovo.responsavel}
                  onChange={(e) => setFormNovo({ ...formNovo, responsavel: e.target.value })}
                  className={styles.modalInput}
                />
              </div>

              <div className={styles.gridDois}>
                <div className={styles.formGrupo}>
                  <label>Equipamento Inicial (Opcional)</label>
                  <select
                    value={formNovo.equipamentoId}
                    onChange={(e) => setFormNovo({ ...formNovo, equipamentoId: e.target.value })}
                    className={styles.modalSelect}
                  >
                    <option value="">Nenhum no momento</option>
                    {equipamentos.map((eq) => (
                      <option key={eq.id} value={eq.id}>
                        {eq.nome}
                      </option>
                    ))}
                  </select>
                </div>
                <div className={styles.formGrupo}>
                  <label>Quantidade Inicial</label>
                  <input
                    type="number"
                    min="1"
                    value={formNovo.quantidade}
                    onChange={(e) => setFormNovo({ ...formNovo, quantidade: e.target.value })}
                    className={styles.modalInput}
                  />
                </div>
              </div>

              <div className={styles.formGrupo}>
                <label>Observação Inicial</label>
                <input
                  type="text"
                  value={formNovo.observacao}
                  onChange={(e) => setFormNovo({ ...formNovo, observacao: e.target.value })}
                  className={styles.modalInput}
                />
              </div>

              <div className={styles.modalRodape}>
                <button
                  type="button"
                  className={styles.botaoCancelar}
                  onClick={() => setModalNovoComodato(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className={styles.botaoSalvar} disabled={salvando}>
                  <FloppyDisk size={18} /> {salvando ? "Criando..." : "Criar Contrato"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: NOVO EQUIPAMENTO PATRIMONIAL */}
      {modalNovoEquipamento && (
        <div className={styles.modalOverlay} onClick={() => setModalNovoEquipamento(false)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>Cadastrar Equipamento Patrimonial</h3>
              <button
                type="button"
                className={styles.botaoFechar}
                onClick={() => setModalNovoEquipamento(false)}
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={tratarSalvarEquipamento} className={styles.modalForm}>
              <div className={styles.formGrupo}>
                <label>Nome / Descrição do Equipamento *</label>
                <input
                  type="text"
                  placeholder="Ex: Freezer Horizontal 500L Ambev"
                  value={formEquipamento.nome}
                  onChange={(e) => setFormEquipamento({ ...formEquipamento, nome: e.target.value })}
                  className={styles.modalInput}
                  required
                />
              </div>

              <div className={styles.formGrupo}>
                <label>Valor de Referência Patrimonial (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="Ex: 3500.00"
                  value={formEquipamento.valorReferencia}
                  onChange={(e) => setFormEquipamento({ ...formEquipamento, valorReferencia: e.target.value })}
                  className={styles.modalInput}
                />
                <small style={{ color: "var(--gray-500)", fontSize: 11 }}>
                  Valor estipulado para fins indenizatórios em caso de perda ou dano.
                </small>
              </div>

              <div className={styles.modalRodape}>
                <button
                  type="button"
                  className={styles.botaoCancelar}
                  onClick={() => setModalNovoEquipamento(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className={styles.botaoSalvar} disabled={salvando}>
                  <FloppyDisk size={18} /> {salvando ? "Salvando..." : "Cadastrar Item"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: TERMO FORMAL DE COMODATO A4 PARA IMPRESSÃO */}
      {modalTermo && (
        <div className={styles.modalOverlay} onClick={() => setModalTermo(false)}>
          <div className={`${styles.modalCard} ${styles.modalCardTermo}`} onClick={(e) => e.stopPropagation()}>
            <div className={`${styles.modalHeader} ${styles.noPrint}`}>
              <div>
                <p className={styles.subtituloModal}>Emissão Documental</p>
                <h3>Termo Formal de Comodato (A4)</h3>
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <button
                  type="button"
                  className={styles.botaoImprimirTermo}
                  onClick={() => window.print()}
                >
                  <Printer size={16} weight="bold" /> Imprimir Termo A4
                </button>
                <button
                  type="button"
                  className={styles.botaoFechar}
                  onClick={() => setModalTermo(false)}
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className={styles.folhaA4}>
              {carregandoTermo || !dadosTermo ? (
                <div className={styles.estadoVazio}>
                  <ArrowClockwise size={32} className={styles.girando} />
                  <p>Gerando termo formal...</p>
                </div>
              ) : (
                <div className={styles.termoConteudo}>
                  <div className={styles.termoCabecalho}>
                    <h2>AMIGÃO DISTRIBUIDORA DE BEBIDAS LTDA</h2>
                    <h3>TERMO DE EMPRÉSTIMO EM REGIME DE COMODATO</h3>
                    <span className={styles.termoCodigo}>{dadosTermo.termoNumero}</span>
                  </div>

                  <div className={styles.termoPartes}>
                    <p>
                      <strong>COMODANTE:</strong> {dadosTermo.comodante?.empresa}, inscrita no
                      CNPJ sob o nº {dadosTermo.comodante?.cnpj}, com sede em {dadosTermo.comodante?.endereco}.
                    </p>
                    <p>
                      <strong>COMODATÁRIO:</strong> {dadosTermo.comodatario?.nome}, inscrito no
                      CNPJ/CPF nº {dadosTermo.comodatario?.cnpj || "-"}, estabelecido em{" "}
                      {dadosTermo.comodatario?.endereco || "-"}, {dadosTermo.comodatario?.cidade || ""}.
                    </p>
                  </div>

                  <div className={styles.termoSecao}>
                    <h4>1. DO OBJETO E BENS CEDIDOS</h4>
                    <p>
                      Pelo presente instrumento, a COMODANTE cede gratuitamente ao COMODATÁRIO,
                      a título de comodato, os bens móveis e equipamentos patrimoniais discriminados abaixo:
                    </p>
                    <table className={styles.termoTabela}>
                      <thead>
                        <tr>
                          <th>Equipamento</th>
                          <th style={{ textAlign: "center" }}>Quantidade</th>
                          <th style={{ textAlign: "right" }}>Valor de Referência (Unit.)</th>
                          <th style={{ textAlign: "right" }}>Subtotal</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dadosTermo.itensComodato?.map((it, idx) => (
                          <tr key={idx}>
                            <td><strong>{it.nome}</strong></td>
                            <td style={{ textAlign: "center" }}>{it.saldo} un.</td>
                            <td style={{ textAlign: "right" }}>{formatarMoeda(it.valorReferencia)}</td>
                            <td style={{ textAlign: "right" }}>{formatarMoeda(it.saldo * it.valorReferencia)}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr>
                          <td colSpan={3} style={{ textAlign: "right" }}><strong>VALOR TOTAL AVALIADO:</strong></td>
                          <td style={{ textAlign: "right" }}><strong>{formatarMoeda(dadosTermo.valorTotalReferencia)}</strong></td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>

                  <div className={styles.termoSecao}>
                    <h4>2. DAS CLÁUSULAS E RESPONSABILIDADES LEGAIS</h4>
                    <ol className={styles.listaClausulas}>
                      {dadosTermo.clausulasLegais?.map((clausula, idx) => (
                        <li key={idx}>{clausula}</li>
                      ))}
                      <li>
                        O COMODATÁRIO compromete-se a restituir os bens imediatamente quando solicitados,
                        no mesmo estado em que os recebeu, salvo o desgaste natural pelo uso regular.
                      </li>
                    </ol>
                  </div>

                  <div className={styles.termoData}>
                    Canoinhas - SC, {new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" })}.
                  </div>

                  <div className={styles.termoAssinaturas}>
                    <div className={styles.linhaAssinatura}>
                      <div className={styles.traco} />
                      <strong>AMIGÃO DISTRIBUIDORA DE BEBIDAS</strong>
                      <small>Comodante</small>
                    </div>

                    <div className={styles.linhaAssinatura}>
                      <div className={styles.traco} />
                      <strong>{dadosTermo.comodatario?.nome}</strong>
                      <small>Comodatário (Responsável Legal)</small>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <Rodape />
    </div>
  );
}
