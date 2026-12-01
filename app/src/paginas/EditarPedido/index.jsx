import { useState, useEffect, useMemo, useCallback } from "react";
import {
  ArrowLeft,
  Receipt,
  CreditCard,
  Package,
  Plus,
  Trash,
  Warning,
  CheckCircle,
  SpinnerGap,
  PencilSimple,
  ShoppingCart,
  CurrencyDollar,
  Hash,
  ShieldCheck,
  Truck,
  ArrowCounterClockwise,
  XCircle,
  ArrowsClockwise,
  Info,
} from "@phosphor-icons/react";
import Select from "react-select";
import styles from "./styles.module.css";
import { useProdutos } from "../../hooks/useProdutos";

import { formatarMoeda } from "../../utils/formartarMoeda";
import Cabecalho from "../../componentes/Cabecalho";
import Rodape from "../../componentes/Rodape";
import { useLocation, useNavigate } from "react-router-dom";
import { dataHoraFormatada } from "../../utils/data";
import { EnviarEdicaoPedido } from "../../operadores/API/pedido/editarPedido";
import { usarToast } from "../../componentes/Context/toastContext";
import { ToastRadix } from "../../componentes/ui/notificacao/notificacao";
import { AlertaRadix } from "../../componentes/ui/alerta/alerta";
import { useFormaPagamentoExterna } from "../../hooks/useFormaPagamentoExterna";
import { EnviarEdicaoPedidoBalcao } from "../../operadores/API/pedido/editarPedidoBalcao";
import { usarAuth } from "../../componentes/Context/authContext";
import { carregarPedidoDelivery } from "../../operadores/API/pedido/carregarPedidoDelivery";
import { finalizarPedidoDelivery } from "../../operadores/API/pedido/finalizarPedidoDelivery";
import { buscarStatusPedido } from "../../operadores/API/pedido/statusPedido";
import { entregarPedidoExterno } from "../../operadores/API/pedido/entregarPedidoExterno";
import { devolverPedidoExterno } from "../../operadores/API/pedido/devolverPedidoExterno";
import { CancelarPedido } from "../../operadores/API/pedido/cancelarPedido";

// Coordenadas padrão da sede da Distribuidora Amigão para auditoria GPS de entrega no desktop
const COORDENADAS_PADRAO_EMPRESA = {
  lat: -26.1775,
  long: -50.39,
  precisao: 10.0,
};

export default function EditarPedido() {
  const { state } = useLocation();
  const navegar = useNavigate();

  // Se a rota for aberta sem state, exibe aviso amigável
  if (!state) {
    return (
      <div className={styles.container}>
        <Cabecalho />
        <main className={styles.principal}>
          <div className={styles.cabecalhoPage}>
            <button className={styles.botaoVoltar} onClick={() => navegar(-1)}>
              <ArrowLeft size={15} weight="bold" />
              Voltar
            </button>
          </div>
          <div className={styles.card}>
            <p style={{ textAlign: "center", color: "var(--gray-500)", padding: "24px 0" }}>
              Nenhum pedido foi selecionado para edição.
            </p>
          </div>
        </main>
        <Rodape />
      </div>
    );
  }

  // Identificação do Usuário e Nível de Acesso
  const { usuario } = usarAuth();
  const ehAdmin = (usuario?.nivelAcesso || "").toUpperCase() === "ADMIN";

  // Setor do pedido: BALCAO = precoUndVenda | EXTERNO / DELIVERY = precoVenda
  const setorPedido = (state?.tipo || state?.setor || "").toLowerCase();
  const ehBalcao = setorPedido === "balcao";
  const ehDelivery = setorPedido === "delivery";
  const ehExterno = setorPedido === "externo";

  // Estados de Status e Permissões em Tempo Real
  const [statusAtual, setStatusAtual] = useState(state?.status || "pendente");
  const [podeEditarItens, setPodeEditarItens] = useState(true);
  const [motivoBloqueio, setMotivoBloqueio] = useState(null);
  const [cargaId, setCargaId] = useState(state?.cargaId || null);
  const [carregandoStatus, setCarregandoStatus] = useState(false);
  const [executandoAcao, setExecutandoAcao] = useState(false);

  const obterPrecoProduto = (prod) => {
    if (!prod) return 0;
    if (ehBalcao) {
      return Number(prod.precoUndVenda ?? prod.precoVenda ?? 0);
    }
    return Number(prod.precoVenda ?? prod.precoUndVenda ?? 0);
  };

  // Obtém ID da forma de pagamento original do pedido
  const obterFormaPagamentoInicial = () => {
    const idDireto =
      state?.formaPagamento?.id ??
      state?.formaPagamentoId ??
      state?.idFormaPagamento;

    if (idDireto !== undefined && idDireto !== null && idDireto !== "") {
      return Number(idDireto);
    }

    return 1;
  };

  // Estados
  const [itens, setItens] = useState(state.itens);
  const [novaQuantidade, setNovaQuantidade] = useState(1);
  const [formaPagamento, setFormaPagamento] = useState(obterFormaPagamentoInicial);
  const [produtoSelecionado, setProdutoSelecionado] = useState(null);
  const [valorTotal, setValorTotal] = useState();
  const [formasPagamento, setFormasPagamento] = useState(
    state.pagamentos?.map((p) => ({
      ...p,
      _key: crypto.randomUUID(),
    })),
  );

  // Hooks
  const { listaFormaPagamento } = useFormaPagamentoExterna();
  const { produtos } = useProdutos();
  const { mensagem, setMensagem } = usarToast();

  // Sincroniza a forma de pagamento do pedido com a lista externa carregada
  useEffect(() => {
    if (!listaFormaPagamento || listaFormaPagamento.length === 0) return;

    const idOriginal =
      state?.formaPagamento?.id ??
      state?.formaPagamentoId ??
      state?.idFormaPagamento;

    if (idOriginal !== undefined && idOriginal !== null && idOriginal !== "") {
      const encontradaPorId = listaFormaPagamento.find(
        (fp) => Number(fp.id) === Number(idOriginal),
      );
      if (encontradaPorId) {
        setFormaPagamento(Number(encontradaPorId.id));
        return;
      }
    }

    const nomeOriginal =
      typeof state?.formaPagamento === "string"
        ? state.formaPagamento
        : state?.formaPagamento?.nome || state?.formaPagamentoNome;

    if (nomeOriginal) {
      const nomeLimpo = String(nomeOriginal).trim().toLowerCase();
      const encontradaPorNome = listaFormaPagamento.find(
        (fp) => String(fp.nome || "").trim().toLowerCase() === nomeLimpo,
      );
      if (encontradaPorNome) {
        setFormaPagamento(Number(encontradaPorNome.id));
      }
    }
  }, [listaFormaPagamento, state]);

  // Mapeando produtos para o <Select /> com preço do setor
  const options = useMemo(() => {
    return (produtos || []).map((p) => ({
      value: p.id,
      label: `${p.nome} — R$ ${obterPrecoProduto(p).toFixed(2)}`,
      produto: p,
    }));
  }, [produtos, ehBalcao]);

  // Adiciona o nome referente ao id e key a todos os itens
  useEffect(() => {
    if (!produtos.length) return;

    const map = new Map(produtos.map((p) => [p.id, p.nome]));

    setItens((prev) =>
      prev.map((item) => ({
        ...item,
        nomeProduto:
          map.get(Number(item.produtoId)) || "Produto nao encontrado",
        _key: crypto.randomUUID(),
      })),
    );
  }, [produtos]);

  // Calcula o valor total do pedido
  useEffect(() => {
    if (!itens.length) return;

    const total = itens.reduce(
      (s, item) => s + item.quantidade * item.valorUnit,
      0,
    );
    setValorTotal(total);
  }, [itens]);

  // total já pago nas formas de pagamento, calculado em tempo real =====
  const totalPagamentos =
    formasPagamento?.reduce((acc, p) => acc + Number(p.valor || 0), 0) || 0;

  // Diferença entre o total recalculado dos itens e o que está distribuído nas formas de pagamento.
  const diferencaPagamento = Number(
    ((valorTotal || 0) - totalPagamentos).toFixed(2),
  );

  // valido se o tipo é balcao e a se a diferença é diferente de 0
  const pagamentoDivergente =
    state.tipo === "balcao" && diferencaPagamento !== 0;

  // Funções p/ lista de produtos
  const atualizarQuantidade = (key, valor) => {
    setItens((prev) =>
      prev.map((item) =>
        item._key === key ? { ...item, quantidade: Number(valor) } : item,
      ),
    );
    setMensagem("Quantidade alterada");
  };

  // Atualiza o valor total
  const atualizarValor = (key, valor) => {
    setItens((prev) =>
      prev.map((item) =>
        item._key === key ? { ...item, valorUnit: valor } : item,
      ),
    );
  };

  // Remove produto da lista
  const removerItem = (key) => {
    setItens((prev) => prev.filter((item) => item._key !== key));
    setMensagem("Item removido");
  };

  // Adiciona produto
  const adicionarItem = () => {
    if (!produtoSelecionado) return;

    const precoUnit = obterPrecoProduto(produtoSelecionado);
    const qtd = Number(novaQuantidade || 1);

    if (qtd <= 0) {
      setMensagem("Informe uma quantidade válida!");
      return;
    }

    setItens((prev) => [
      ...prev,
      {
        _key: crypto.randomUUID(),
        nomeProduto: produtoSelecionado.nome,
        id: state.id,
        pedidoId: state.id,
        produtoId: produtoSelecionado.id,
        quantidade: qtd,
        valorTotal: Number((precoUnit * qtd).toFixed(2)),
        valorUnit: precoUnit,
      },
    ]);

    setMensagem("Novo item adicionado");
    setProdutoSelecionado(null);
    setNovaQuantidade(1);
  };

  // Sincronização em tempo real de status do pedido
  const carregarStatusEmTempoReal = useCallback(async () => {
    if (!state?.uuid || !setorPedido) return;
    setCarregandoStatus(true);
    try {
      const info = await buscarStatusPedido(setorPedido, state.uuid);
      if (info) {
        if (info.status) setStatusAtual(info.status);
        setPodeEditarItens(info.podeEditar !== false);
        setMotivoBloqueio(info.motivoBloqueio || null);
        if (info.cargaId !== undefined) setCargaId(info.cargaId);
      }
    } catch (err) {
      console.warn("Aviso ao buscar status do pedido:", err.message);
    } finally {
      setCarregandoStatus(false);
    }
  }, [setorPedido, state?.uuid]);

  useEffect(() => {
    carregarStatusEmTempoReal();
  }, [carregarStatusEmTempoReal]);

  const obterBadgeStatus = (status) => {
    const s = String(status || "").toLowerCase();
    if (s === "entregue") return styles.badgeGreen;
    if (s === "carregado") return styles.badgeBlue;
    if (s === "cancelado") return styles.badgeRed;
    if (s === "devolvido") return styles.badgePurple;
    return styles.badgeYellow;
  };

  // Despachar / carregar pedido delivery (pendente -> carregado)
  const tratarCarregarDelivery = async () => {
    setExecutandoAcao(true);
    try {
      await carregarPedidoDelivery(state.uuid);
      setStatusAtual("carregado");
      setMensagem("Pedido delivery despachado/carregado com sucesso!");
      await carregarStatusEmTempoReal();
    } catch (error) {
      setMensagem(error.message || "Erro ao carregar pedido delivery");
    } finally {
      setExecutandoAcao(false);
    }
  };

  // Finalizar entrega delivery (carregado -> entregue)
  const tratarFinalizarDelivery = async () => {
    setExecutandoAcao(true);
    try {
      await finalizarPedidoDelivery(state.uuid, {
        lat: COORDENADAS_PADRAO_EMPRESA.lat,
        long: COORDENADAS_PADRAO_EMPRESA.long,
        precisao: COORDENADAS_PADRAO_EMPRESA.precisao,
        formaPagamentoId: formaPagamento,
      });
      setStatusAtual("entregue");
      setMensagem("Pedido delivery finalizado como entregue com sucesso!");
      await carregarStatusEmTempoReal();
    } catch (error) {
      setMensagem(error.message || "Erro ao finalizar pedido delivery");
    } finally {
      setExecutandoAcao(false);
    }
  };

  // Confirmar entrega externo (carregado -> entregue)
  const tratarEntregarExterno = async () => {
    setExecutandoAcao(true);
    try {
      await entregarPedidoExterno(state.id || state.uuid, {
        latitude: COORDENADAS_PADRAO_EMPRESA.lat,
        longitude: COORDENADAS_PADRAO_EMPRESA.long,
        precisao: COORDENADAS_PADRAO_EMPRESA.precisao,
        dataHora: new Date().toISOString(),
        atualizarGpsCliente: false,
      });
      setStatusAtual("entregue");
      setMensagem("Pedido externo confirmado como entregue no estabelecimento!");
      await carregarStatusEmTempoReal();
    } catch (error) {
      setMensagem(error.message || "Erro ao marcar pedido externo como entregue");
    } finally {
      setExecutandoAcao(false);
    }
  };

  // Registrar devolução externo (carregado -> devolvido)
  const tratarDevolverExterno = async () => {
    setExecutandoAcao(true);
    try {
      await devolverPedidoExterno(state.id || state.uuid);
      setStatusAtual("devolvido");
      setMensagem(
        "Pedido externo registrado como devolvido. Estoque estornado e pendências canceladas!"
      );
      await carregarStatusEmTempoReal();
    } catch (error) {
      setMensagem(error.message || "Erro ao devolver pedido externo");
    } finally {
      setExecutandoAcao(false);
    }
  };

  // Cancelar pedido (Delivery ou Externo)
  const tratarCancelarPedido = async () => {
    setExecutandoAcao(true);
    try {
      await CancelarPedido(setorPedido, state.uuid);
      setStatusAtual("cancelado");
      setMensagem("Pedido cancelado com sucesso e itens estornados ao estoque!");
      await carregarStatusEmTempoReal();
    } catch (error) {
      setMensagem(error.message || "Erro ao cancelar pedido");
    } finally {
      setExecutandoAcao(false);
    }
  };

  // Retorna para a página de reimpressão com o estado atualizado do pedido
  const tratarVoltar = () => {
    navegar("/reimprimir", {
      state: {
        ...state,
        status: statusAtual,
        cargaId: cargaId !== undefined ? cargaId : state?.cargaId,
        itens: itens,
        total: valorTotal ?? state?.total,
        formaPagamento: formaPagamento,
        recarregar: true,
      },
      replace: true,
    });
  };

  // Envia a edição quando é DELIVERY ou EXTERNO
  const enviarEdicao = async () => {
    if (!podeEditarItens) {
      setMensagem(
        motivoBloqueio || "Este pedido não pode ser editado devido ao seu status atual."
      );
      return;
    }
    console.log("Enviando Edição Delivery");
    try {
      if (itens.length === 0) {
        setMensagem("Nenhum item no pedido");
      } else if (itens.quantidade <= 0) {
        setMensagem("Quantidade igual ou menor que zero");
      } else if (itens.valorUnit <= 0) {
        setMensagem("Valor unitário igual ou menor que zero");
      }

      // Formatando o array para enviar apenas os dados que precisa para o banco
      const payload = (itens || []).map(
        ({ id, _key, pedidoId, nomeProduto, valorTotal, ...rest }) => rest,
      );

      // Enviando edição de pedido
      const retorno = await EnviarEdicaoPedido(
        state.tipo,
        state.uuid,
        formaPagamento,
        payload,
      );

      setMensagem(retorno.mensagem);
      tratarVoltar();
    } catch (error) {
      setMensagem(error.message);
      console.log(error);
    }
  };

  // Envia a edição quando é BALCAO
  const enviarEdicaoBalcao = async () => {
    try {
      const validarTotalPagamento = formasPagamento.reduce(
        (total, pagamento) => total + Number(pagamento.valor || 0),
        0,
      );

      const valorComparado1 = Number(validarTotalPagamento.toFixed(2));

      const valorComparado2 = Number((valorTotal || 0).toFixed(2));

      if (valorComparado1 !== valorComparado2) {
        setMensagem(
          "A soma das formas de pagamento deve ser igual ao total do pedido.",
        );
        return;
      }

      // Formatando o array para enviar apenas os dados que precisa para o banco
      const payload = (itens || []).map(
        ({ id, _key, pedidoId, nomeProduto, valorTotal, ...rest }) => rest,
      );

      const pagamentosPayload = formasPagamento.map(
        ({ _key, formaPagamento, pedido, id, ...rest }) => rest,
      );

      console.log("Payload Pagamentos: ", pagamentosPayload);
      const retorno = await EnviarEdicaoPedidoBalcao(
        state.uuid,
        pagamentosPayload,
        payload,
      );

      setMensagem(retorno.mensagem);
      tratarVoltar();
    } catch (error) {
      setMensagem(error.message);
      console.log(error);
    }
  };

  // atualiza a lista de forma de pagamento
  const atualizarFormaPagamento = (key, formaPagamentoId) => {
    setFormasPagamento((prev) =>
      prev.map((p) =>
        p._key === key
          ? { ...p, formaPagamentoId: Number(formaPagamentoId) }
          : p,
      ),
    );
  };

  // remover forma de pagamento
  const removerPagamento = (key) => {
    setFormasPagamento((prev) => prev.filter((p) => p._key !== key));

    setMensagem("Forma de pagamento removida");
  };

  // adicionar nova forma de pagamento
  const adicionarPagamento = () => {
    setFormasPagamento((prev) => [
      ...prev,
      {
        _key: crypto.randomUUID(),
        formaPagamentoId: listaFormaPagamento?.[0]?.id,
        pedidoId: state.id,
        valor: 0,
      },
    ]);
  };

  // atualizar valor de uma forma de pagamento
  const atualizarValorPagamento = (key, valor) => {
    setFormasPagamento((prev) =>
      prev.map((p) => (p._key === key ? { ...p, valor: Number(valor) } : p)),
    );
  };

  // tratar setor
  const tratarSalvar =
    state.tipo === "balcao" ? enviarEdicaoBalcao : enviarEdicao;

  return (
    <div className={styles.container}>
      <ToastRadix mensagem={mensagem} />
      <Cabecalho />
      <main className={styles.principal}>
        {/* CABEÇALHO */}
        <div className={styles.cabecalhoPage}>
          {/* TÍTULO */}
          <div className={styles.tituloSection}>
            <div className={styles.iconeWrapper}>
              <PencilSimple size={22} weight="fill" />
            </div>
            <div>
              <p className={styles.pageSubtitulo}>Gerenciamento de Pedidos</p>
              <h1 className={styles.pageTitulo}>Editar Pedido #{state.id}</h1>
            </div>
          </div>
          {/* BOTÃO VOLTAR */}
          <button
            className={styles.botaoVoltar}
            onClick={tratarVoltar}
          >
            <ArrowLeft size={15} weight="bold" />
            Voltar
          </button>
        </div>

        {/* BANNER DE BLOQUEIO DE EDIÇÃO QUANDO O STATUS IMPEDIR ALTERAÇÕES */}
        {motivoBloqueio && (
          <div className={styles.bannerBloqueioEdicao}>
            <Warning size={20} weight="fill" />
            <div>
              <strong>Edição de itens e pagamento bloqueada:</strong>
              <p>{motivoBloqueio}</p>
            </div>
          </div>
        )}

        {/* CONTROLE ADMINISTRATIVO DE STATUS (ADMIN) */}
        {ehAdmin && !ehBalcao && (
          <div className={`${styles.cardAdminStatus} ${styles.fadeUp}`}>
            <div className={styles.adminHeader}>
              <div className={styles.adminHeaderTitle}>
                <ShieldCheck size={24} weight="fill" className={styles.adminIcon} />
                <div>
                  <h3 className={styles.adminTitulo}>
                    Gerenciamento de Status (Administrador)
                  </h3>
                  <div className={styles.adminSubtitulo}>
                    <span>
                      Setor: <strong>{setorPedido.toUpperCase()}</strong>
                    </span>
                    <span>·</span>
                    <span>Status atual:</span>
                    <span
                      className={`${styles.badge} ${obterBadgeStatus(statusAtual)}`}
                    >
                      {statusAtual.toUpperCase()}
                    </span>
                    {cargaId && <span>· Vinculado à Carga #{cargaId}</span>}
                  </div>
                </div>
              </div>

              <button
                type="button"
                className={styles.btnAtualizarStatus}
                onClick={carregarStatusEmTempoReal}
                disabled={carregandoStatus || executandoAcao}
                title="Sincronizar status com o servidor"
              >
                <ArrowsClockwise
                  size={15}
                  weight="bold"
                  className={carregandoStatus ? styles.iconeGirando : ""}
                />
                <span>{carregandoStatus ? "Consultando..." : "Sincronizar"}</span>
              </button>
            </div>

            <div className={styles.adminCorpo}>
              {/* SETOR DELIVERY */}
              {ehDelivery && (
                <div className={styles.adminAcoesGrid}>
                  {statusAtual === "pendente" && (
                    <>
                      <AlertaRadix
                        titulo="Despachar Pedido Delivery"
                        descricao="Confirmar que o entregador carregou este pedido para entrega? O status passará para 'carregado'."
                        confirmarTexto="Sim, despachar"
                        cancelarTexto="Cancelar"
                        tratar={tratarCarregarDelivery}
                        trigger={
                          <button
                            type="button"
                            className={`${styles.btnAcaoStatus} ${styles.btnCarregar}`}
                            disabled={executandoAcao}
                          >
                            <Truck size={16} weight="bold" />
                            <span>Despachar / Carregar</span>
                          </button>
                        }
                      />

                      <AlertaRadix
                        titulo="Confirmar Entrega Delivery"
                        descricao="Deseja registrar este pedido delivery como ENTREGUE? Se o pagamento for Boleto, o registro em contas será gerado automaticamente."
                        confirmarTexto="Confirmar entrega"
                        cancelarTexto="Voltar"
                        tratar={tratarFinalizarDelivery}
                        trigger={
                          <button
                            type="button"
                            className={`${styles.btnAcaoStatus} ${styles.btnEntregar}`}
                            disabled={executandoAcao}
                          >
                            <CheckCircle size={16} weight="bold" />
                            <span>Finalizar Entrega</span>
                          </button>
                        }
                      />

                      <AlertaRadix
                        titulo="Cancelar Pedido Delivery"
                        descricao="Tem certeza de que deseja cancelar este pedido delivery? Os produtos serão estornados automaticamente ao estoque do depósito."
                        confirmarTexto="Sim, cancelar pedido"
                        cancelarTexto="Voltar"
                        tratar={tratarCancelarPedido}
                        trigger={
                          <button
                            type="button"
                            className={`${styles.btnAcaoStatus} ${styles.btnCancelar}`}
                            disabled={executandoAcao}
                          >
                            <XCircle size={16} weight="bold" />
                            <span>Cancelar Pedido</span>
                          </button>
                        }
                      />
                    </>
                  )}

                  {statusAtual === "carregado" && (
                    <>
                      <AlertaRadix
                        titulo="Confirmar Entrega Delivery"
                        descricao="Deseja finalizar este pedido delivery como ENTREGUE? Se o pagamento for Boleto, o faturamento financeiro será registrado automaticamente."
                        confirmarTexto="Confirmar entrega"
                        cancelarTexto="Voltar"
                        tratar={tratarFinalizarDelivery}
                        trigger={
                          <button
                            type="button"
                            className={`${styles.btnAcaoStatus} ${styles.btnEntregar}`}
                            disabled={executandoAcao}
                          >
                            <CheckCircle size={16} weight="bold" />
                            <span>Confirmar Entrega</span>
                          </button>
                        }
                      />

                      <AlertaRadix
                        titulo="Cancelar Pedido Delivery"
                        descricao="Tem certeza de que deseja cancelar este pedido? Os produtos serão estornados automaticamente ao estoque do depósito."
                        confirmarTexto="Sim, cancelar pedido"
                        cancelarTexto="Voltar"
                        tratar={tratarCancelarPedido}
                        trigger={
                          <button
                            type="button"
                            className={`${styles.btnAcaoStatus} ${styles.btnCancelar}`}
                            disabled={executandoAcao}
                          >
                            <XCircle size={16} weight="bold" />
                            <span>Cancelar Pedido</span>
                          </button>
                        }
                      />
                    </>
                  )}

                  {statusAtual === "entregue" && (
                    <div className={styles.adminStatusMensagemInfo}>
                      <CheckCircle size={18} weight="fill" color="var(--green)" />
                      <span>
                        Pedido delivery já foi finalizado e entregue ao cliente.
                      </span>
                    </div>
                  )}

                  {statusAtual === "cancelado" && (
                    <div className={styles.adminStatusMensagemAlerta}>
                      <XCircle size={18} weight="fill" color="var(--red)" />
                      <span>
                        Pedido cancelado. Os produtos foram estornados ao estoque.
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* SETOR EXTERNO */}
              {ehExterno && (
                <div className={styles.adminAcoesGrid}>
                  {statusAtual === "pendente" && (
                    <>
                      <div className={styles.adminStatusMensagemInfo}>
                        <Info size={18} weight="fill" color="var(--blue)" />
                        <span>
                          Pedido externo aguardando expedição. Para marcá-lo como
                          "carregado", vincule-o a uma Carga no módulo de
                          Logística.
                        </span>
                      </div>

                      <AlertaRadix
                        titulo="Cancelar Pedido Externo"
                        descricao="Tem certeza de que deseja cancelar este pedido externo? O estoque reservado será estornado."
                        confirmarTexto="Sim, cancelar pedido"
                        cancelarTexto="Voltar"
                        tratar={tratarCancelarPedido}
                        trigger={
                          <button
                            type="button"
                            className={`${styles.btnAcaoStatus} ${styles.btnCancelar}`}
                            disabled={executandoAcao}
                          >
                            <XCircle size={16} weight="bold" />
                            <span>Cancelar Pedido</span>
                          </button>
                        }
                      />
                    </>
                  )}

                  {statusAtual === "carregado" && (
                    <>
                      <AlertaRadix
                        titulo="Confirmar Entrega no Ponto de Venda"
                        descricao="Confirmar que o estabelecimento/cliente externo recebeu a mercadoria com sucesso?"
                        confirmarTexto="Confirmar entrega"
                        cancelarTexto="Voltar"
                        tratar={tratarEntregarExterno}
                        trigger={
                          <button
                            type="button"
                            className={`${styles.btnAcaoStatus} ${styles.btnEntregar}`}
                            disabled={executandoAcao}
                          >
                            <CheckCircle size={16} weight="bold" />
                            <span>Confirmar Entrega</span>
                          </button>
                        }
                      />

                      <AlertaRadix
                        titulo="Registrar Devolução de Mercadoria"
                        descricao="O cliente recusou ou não pôde receber a mercadoria? Esta ação marcará o pedido como DEVOLVIDO, estornará os produtos no depósito e cancelará pendências (vales) vinculadas."
                        confirmarTexto="Sim, registrar devolução"
                        cancelarTexto="Voltar"
                        tratar={tratarDevolverExterno}
                        trigger={
                          <button
                            type="button"
                            className={`${styles.btnAcaoStatus} ${styles.btnDevolver}`}
                            disabled={executandoAcao}
                          >
                            <ArrowCounterClockwise size={16} weight="bold" />
                            <span>Registrar Devolução</span>
                          </button>
                        }
                      />

                      <AlertaRadix
                        titulo="Cancelar Pedido Externo"
                        descricao="Tem certeza de que deseja cancelar este pedido? O estoque será estornado."
                        confirmarTexto="Sim, cancelar pedido"
                        cancelarTexto="Voltar"
                        tratar={tratarCancelarPedido}
                        trigger={
                          <button
                            type="button"
                            className={`${styles.btnAcaoStatus} ${styles.btnCancelar}`}
                            disabled={executandoAcao}
                          >
                            <XCircle size={16} weight="bold" />
                            <span>Cancelar Pedido</span>
                          </button>
                        }
                      />
                    </>
                  )}

                  {statusAtual === "entregue" && (
                    <div className={styles.adminStatusMensagemInfo}>
                      <CheckCircle size={18} weight="fill" color="var(--green)" />
                      <span>
                        Pedido externo entregue no estabelecimento com sucesso.
                      </span>
                    </div>
                  )}

                  {statusAtual === "devolvido" && (
                    <div className={styles.adminStatusMensagemAlerta}>
                      <ArrowCounterClockwise
                        size={18}
                        weight="fill"
                        color="var(--purple)"
                      />
                      <span>
                        Pedido devolvido. Estoque estornado no armazém e vales cancelados.
                      </span>
                    </div>
                  )}

                  {statusAtual === "cancelado" && (
                    <div className={styles.adminStatusMensagemAlerta}>
                      <XCircle size={18} weight="fill" color="var(--red)" />
                      <span>Pedido cancelado. Produtos estornados ao estoque.</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* INFORMAÇÕES DO PEDIDO */}
        <div className={`${styles.card} ${styles.fadeUp}`}>
          {/* SUBTÍTULO */}
          <div className={styles.cardHeader}>
            <div className={styles.cardHeaderTitle}>
              <Receipt
                size={17}
                weight="fill"
                className={styles.cardHeaderIcon}
              />
              <h2>Informações do Pedido</h2>
            </div>
            <span className={styles.badge}>{setorPedido.toUpperCase()}</span>
          </div>

          {/* INFORMATIVO */}
          <div className={styles.infoGrid}>
            <div className={styles.infoItem}>
              <span className={styles.infoLabel}>UUID</span>
              <span className={styles.infoValorMono}>{state.uuid}</span>
            </div>
            <div className={styles.infoItem}>
              <span className={styles.infoLabel}>Data</span>
              <span className={styles.infoValor}>
                {dataHoraFormatada(state.data)}
              </span>
            </div>
            <div className={styles.infoItem}>
              <span className={styles.infoLabel}>Vendedor</span>
              <span className={styles.infoValor}>{state.vendedor}</span>
            </div>
            <div className={styles.infoItem}>
              <span className={styles.infoLabel}>Usuário</span>
              <span className={styles.infoValor}>{state.vendedor}</span>
            </div>
            <div className={styles.infoItem}>
              <span className={styles.infoLabel}>Status</span>
              <span
                className={`${styles.badge} ${obterBadgeStatus(statusAtual)}`}
              >
                {statusAtual}
              </span>
            </div>
            {cargaId && (
              <div className={styles.infoItem}>
                <span className={styles.infoLabel}>Carga</span>
                <span className={styles.infoValor}>#{cargaId}</span>
              </div>
            )}
            <div className={styles.infoItem}>
              <span className={styles.infoLabel}>Total</span>
              <span className={styles.infoValor}>
                {formatarMoeda(state.total)}
              </span>
            </div>
            <div className={styles.infoItem}>
              <span className={styles.infoLabel}>Forma de pagamento</span>
              {state.tipo !== "balcao" ? (
                <span className={styles.infoValor}>
                  {state.formaPagamento?.nome ||
                    state.formaPagamentoNome ||
                    state.formaPagamento ||
                    "A VISTA"}
                </span>
              ) : (
                <span className={styles.infoValor}>
                  {state.pagamentos
                    ?.map((p) => p.formaPagamento?.nome)
                    .join(" + ") || "-"}
                </span>
              )}
            </div>
            <div className={styles.infoItem}>
              <span className={styles.infoLabel}>Cliente</span>
              <span className={styles.infoValor}>
                {state.cliente?.nome ?? (
                  <em style={{ color: "var(--gray-300)" }}>Não informado</em>
                )}
              </span>
            </div>
          </div>
        </div>

        {/* FORMA DE PAGAMENTO*/}
        {state.tipo === "balcao" ? (
          // APENAS BALCAO
          <div
            className={`${styles.balcaoCard} ${styles.balcaoFadeUp}`}
            style={{ animationDelay: "0.06s" }}
          >
            <div className={styles.balcaoHeader}>
              <div className={styles.balcaoHeaderTitle}>
                <CreditCard
                  size={17}
                  weight="fill"
                  className={styles.cardHeaderIcon}
                />
                <h2>Forma de Pagamento</h2>
              </div>
            </div>

            <div className={styles.balcaoContainer} style={{ maxWidth: 320 }}>
              {/* SUBTITULO */}
              <label className={styles.balcaoLabel}>
                <CreditCard size={12} />
                Forma de pagamento
              </label>

              <div className={styles.balcaoLista}>
                {formasPagamento.map((forma) => (
                  <div key={forma._key} className={styles.balcaoItem}>
                    <select
                      value={forma.formaPagamentoId}
                      onChange={(e) =>
                        atualizarFormaPagamento(forma._key, e.target.value)
                      }
                      className={styles.balcaoSelect}
                    >
                      {listaFormaPagamento?.map((fp) => (
                        <option key={fp.id} value={fp.id}>
                          {fp.nome}
                        </option>
                      ))}
                    </select>

                    {/* VALOR */}
                    <input
                      type="number"
                      className={styles.balcaoInput}
                      value={forma.valor}
                      onChange={(e) =>
                        atualizarValorPagamento(forma._key, e.target.value)
                      }
                    />

                    {/* REMOVER ITEM */}
                    <button
                      className={styles.balcaoBtnRemover}
                      onClick={() => removerPagamento(forma._key)}
                      title="Remover item"
                    >
                      <Trash size={15} weight="fill" />
                    </button>
                  </div>
                ))}
              </div>
              <button
                className={styles.balcaoBtnAdicionar}
                onClick={adicionarPagamento}
              >
                <Plus size={15} weight="bold" />
                Adicionar forma
              </button>

              {/* DIVERGENCIA ENTRE TOTAL DE PAGAMENTOS COM TOTAL DO CUPOM ATUAL. */}
              {pagamentoDivergente && (
                <div
                  className={styles.balcaoAvisoDivergencia}
                  style={{
                    marginTop: 8,
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    color: "var(--red-500, #e5484d)",
                    fontSize: 13,
                  }}
                >
                  <Warning size={14} weight="fill" />
                  {diferencaPagamento > 0
                    ? `Faltam ${formatarMoeda(diferencaPagamento)} nas formas de pagamento`
                    : `Formas de pagamento excedem o total em ${formatarMoeda(
                        Math.abs(diferencaPagamento),
                      )}`}
                </div>
              )}
            </div>
          </div>
        ) : (
          // PEDIDOS DELIVERY E EXTERNO ...
          <div
            className={`${styles.card} ${styles.fadeUp}`}
            style={{ animationDelay: "0.06s" }}
          >
            <div className={styles.cardHeader}>
              <div className={styles.cardHeaderTitle}>
                <CreditCard
                  size={17}
                  weight="fill"
                  className={styles.cardHeaderIcon}
                />
                <h2>Forma de Pagamento</h2>
              </div>
            </div>

            <div className={styles.filtroGrupo} style={{ maxWidth: 320 }}>
              <label className={styles.filtroLabel}>
                <CreditCard size={12} />
                Selecione a forma
              </label>
              <select
                value={formaPagamento}
                disabled={!podeEditarItens}
                onChange={(e) => {
                  const id = Number(e.target.value);
                  setFormaPagamento(id);
                }}
                className={styles.selectFormaPagamento}
              >
                {listaFormaPagamento?.map((forma) => (
                  <option key={forma.id} value={forma.id}>
                    {forma.nome}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* LISTA DE ITENS */}
        <div
          className={`${styles.card} ${styles.fadeUp}`}
          style={{ animationDelay: "0.12s" }}
        >
          <div className={styles.cardHeader}>
            <div className={styles.cardHeaderTitle}>
              <Package
                size={17}
                weight="fill"
                className={styles.cardHeaderIcon}
              />
              <h2>Itens do Pedido</h2>
            </div>
            <span className={styles.badge}>
              {itens.length} {itens.length === 1 ? "item" : "itens"}
            </span>
          </div>

          {/* TABELA DE ITENS */}
          {itens.length > 0 ? (
            <div className={styles.tabelaWrapper}>
              <div className={styles.tituloLista}>
                <span>Produto</span>
                <span>Qtd</span>
                <span>Valor Unit.</span>
                <span>Subtotal</span>
                <span></span>
              </div>
              <div className={styles.lista}>
                {itens.map((it, idx) => (
                  <div key={it._key} className={styles.itemRow}>
                    <span className={styles.itemIdx}>{idx + 1}</span>
                    <span className={styles.itemNome}>{it.nomeProduto}</span>

                    {/* QUANTIDADE JA NA LISTA */}
                    <input
                      type="number"
                      className={styles.input}
                      value={it.quantidade ?? ""}
                      disabled={!podeEditarItens}
                      onChange={(e) =>
                        atualizarQuantidade(it._key, e.target.value)
                      }
                    />

                    {/* VALOR UNITARIO */}
                    <span
                      className={styles.itemSubtotal}
                      value={it.valorUnit} //state.tipo === "balcao"
                      onChange={(e) => atualizarValor(it._key, e.target.value)}
                    >
                      {formatarMoeda(it.valorUnit)}
                    </span>

                    {/* SUBTOTAL */}
                    <span className={styles.itemSubtotal}>
                      {formatarMoeda(it.quantidade * it.valorUnit)}
                    </span>

                    {/* REMOVER ITEM */}
                    <button
                      className={styles.btnRemover}
                      onClick={() => removerItem(it._key)}
                      disabled={!podeEditarItens}
                      title="Remover item"
                    >
                      <Trash size={15} weight="fill" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className={styles.estadoVazio}>
              <ShoppingCart size={40} className={styles.iconeVazio} />
              <p>Nenhum item no pedido</p>
              <span>Adicione produtos abaixo</span>
            </div>
          )}

          {/* ADICIONAR NOVO PRODUTO */}
          <div className={styles.adicionarWrapper}>
            <p className={styles.adicionarTitulo}>
              <Plus size={13} weight="bold" />
              Adicionar produto
            </p>
            {/* GRID ADICIONAR NOVO PRODUTO */}
            <div className={styles.adicionarGrid}>
              {/* SELECIONAR PRODUTO */}
              <div
                className={styles.filtroGrupo}
                style={{ gridColumn: "1 / 2" }}
              >
                <label className={styles.filtroLabel}>
                  <Package size={12} />
                  Produto
                </label>
                <Select
                  classNamePrefix="custom"
                  options={options}
                  isDisabled={!podeEditarItens}
                  value={
                    options.find(
                      (opt) => opt.value === produtoSelecionado?.id,
                    ) || null
                  }
                  onChange={(opt) =>
                    setProdutoSelecionado(
                      produtos.find((p) => p.id === opt.value),
                    )
                  }
                  placeholder="Selecione..."
                  isSearchable
                  noOptionsMessage={() => "Nenhum produto encontrado"}
                />
              </div>

              {/* QUANTIDADE */}
              <div className={styles.filtroGrupo}>
                <label className={styles.filtroLabel}>
                  <Hash size={12} />
                  Quantidade
                </label>
                <input
                  type="number"
                  className={styles.input}
                  value={novaQuantidade}
                  disabled={!podeEditarItens}
                  min={1}
                  onChange={(e) => setNovaQuantidade(e.target.value)}
                />
              </div>

              {/* VALOR UNITARIO */}
              <div className={styles.filtroGrupo}>
                <label className={styles.filtroLabel}>
                  <CurrencyDollar size={12} />
                  Valor Unit. (R$)
                </label>
                <input
                  type="text"
                  className={styles.input}
                  placeholder="0,00"
                  value={
                    produtoSelecionado
                      ? `R$ ${obterPrecoProduto(produtoSelecionado).toFixed(2)}`
                      : "R$ 0,00"
                  }
                  disabled={true}
                />
              </div>

              {/* VALOR TOTAL */}
              <div className={styles.filtroGrupo}>
                <label className={styles.filtroLabel}>
                  <CurrencyDollar size={12} />
                  Valor Total. (R$)
                </label>
                <input
                  type="text"
                  className={styles.input}
                  placeholder="0,00"
                  value={
                    produtoSelecionado
                      ? `R$ ${(
                          obterPrecoProduto(produtoSelecionado) *
                          Number(novaQuantidade || 1)
                        ).toFixed(2)}`
                      : "R$ 0,00"
                  }
                  readOnly
                />
              </div>
            </div>

            {/* BOTÃO ADICIONAR NOVO PRODUTO */}
            <div className={styles.filtroGrupoBotao}>
              <label
                className={styles.filtroLabel}
                style={{ visibility: "hidden" }}
              >
                .
              </label>
              <button
                className={styles.botaoSalvarNovoItem}
                onClick={adicionarItem}
                disabled={
                  !podeEditarItens ||
                  !produtoSelecionado ||
                  obterPrecoProduto(produtoSelecionado) <= 0
                }
              >
                <Plus size={15} weight="bold" />
                Adicionar
              </button>
            </div>
          </div>
        </div>

        {/* TOTAL E BOTÕES (CANCELAR E SALVAR) */}
        <div className={styles.rodape}>
          {/* TOTAL */}
          <div className={styles.totalWrapper}>
            <span className={styles.totalLabel}>Total do Pedido</span>
            <span className={styles.totalValor}>
              {formatarMoeda(valorTotal)}
            </span>
          </div>

          {/* BOTÕES */}
          <div className={styles.acoesWrapper}>
            {/* CANCELAR */}
            <button
              className={styles.botaoCancelar}
              onClick={tratarVoltar}
            >
              <ArrowLeft size={15} weight="bold" />
              Cancelar
            </button>

            {/* SALVAR COM CONDIÇÃO DE ATIVÇÃO = pagamentoDivergente */}

            <AlertaRadix
              titulo="Salvar Alteração"
              descricao="Você realmente deseja salvar a alteração?"
              tratar={tratarSalvar}
              confirmarTexto="Confirmar alteração"
              cancelarTexto="Sair"
              trigger={
                <button
                  className={styles.botaoPrincipal}
                  disabled={pagamentoDivergente || !podeEditarItens || executandoAcao}
                >
                  <CheckCircle size={16} weight="fill" />
                  Salvar Alterações
                </button>
              }
            />
          </div>
        </div>
      </main>
      <Rodape />
    </div>
  );
}
