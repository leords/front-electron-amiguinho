import { useLocation, useNavigate } from "react-router-dom";
import { useState, useEffect, useCallback } from "react";
import { useProdutos } from "../../hooks/useProdutos";
import { gerarCupom } from "../../utils/gerarCupom";
import { AlertaRadix } from "../../componentes/ui/alerta/alerta";
import { formatarMoeda } from "../../utils/formartarMoeda";
import Cabecalho from "../../componentes/Cabecalho/index.jsx";
import Rodape from "../../componentes/Rodape/index.jsx";
import logo from "../../assets/logo.jpg";
import styles from "./styles.module.css";
import {
  ArrowCircleLeftIcon,
  PrinterIcon,
  ReceiptIcon,
  CurrencyDollarIcon,
  PackageIcon,
  CreditCardIcon,
  TrashIcon,
  PencilIcon,
  ShieldIcon,
  SpinnerIcon,
  ArrowClockwise,
} from "@phosphor-icons/react";
import { usarAuth } from "../../componentes/Context/authContext";
import { CancelarPedido } from "../../operadores/API/pedido/cancelarPedido";
import { usarToast } from "../../componentes/Context/toastContext";
import { ToastRadix } from "../../componentes/ui/notificacao/notificacao";
import { gerarCupomDelivery } from "../../utils/gerarCupomDelivery";
import { gerarCupomExterno } from "../../utils/gerarCupomExterno";
import { lerPendencias } from "../../operadores/API/pendencia/lerPendencias";
import { dataFormatada } from "../../utils/data";
import { buscarStatusPedido } from "../../operadores/API/pedido/statusPedido";

export default function Reimprimir() {
  const navegar = useNavigate();

  // Hook
  const { state } = useLocation();
  const { produtos } = useProdutos();
  const { usuario } = usarAuth();
  const { setMensagem } = usarToast();
  const [carregando, setCarregando] = useState(false);
  const [recarregandoStatus, setRecarregandoStatus] = useState(false);

  // Estado do cupom para permitir atualização reativa
  const [cupom, setCupom] = useState(state);

  // Função para recarregar em tempo real o status mais recente do pedido no servidor
  const recarregarPedido = useCallback(async () => {
    const uuid = cupom?.uuid || state?.uuid;
    const setor = (
      cupom?.tipo ||
      cupom?.setor ||
      state?.tipo ||
      state?.setor ||
      ""
    ).toLowerCase();

    if (!uuid || !setor) return;

    setRecarregandoStatus(true);
    try {
      const info = await buscarStatusPedido(setor, uuid);
      if (info?.status) {
        setCupom((prev) => ({
          ...prev,
          status: info.status,
          cargaId: info.cargaId !== undefined ? info.cargaId : prev?.cargaId,
        }));
      }
    } catch (error) {
      console.warn("Erro ao recarregar status do pedido na reimpressão:", error);
    } finally {
      setRecarregandoStatus(false);
    }
  }, [cupom?.uuid, cupom?.tipo, cupom?.setor, state?.uuid, state?.tipo, state?.setor]);

  // Sempre que a página é montada ou quando recebe novo state da rota (ao retornar de editar), atualiza e recarrega
  useEffect(() => {
    if (state) {
      setCupom(state);
    }
    recarregarPedido();
  }, [state, recarregarPedido]);

  // Se não houver cupom, retornar ao histórico.
  if (!cupom && !state) {
    navegar("/historico");
    return null;
  }

  // Função para retornar 1 pagina a menos.
  const handleVoltar = () => navegar(-1);

  // Chama a tela editar conforme status do pedido
  const handleEditarPedido = async () => {
    try {
      if(cupom.status !== 'cancelado' || cupom.status !== 'pendente') {
        setMensagem('Este pedido não deve ser alterado devido ao seu status atual')
      }

      navegar('/editar', {
        state: cupom
      });

    } catch (error) {
      console.log(error)
    }
  }

  // Função para cancelar pedido.
  const handleCancelarPedido = async () => {
    try {
      if(cupom.status === 'cancelado') {
        setMensagem('Este pedido já está cancelado!')
      }

      const resposta = await CancelarPedido(cupom.tipo, cupom.uuid);
      if (resposta.mensagem === "Pedido cancelado com sucesso") {
        handleVoltar()
      } 
    } catch (error) {
      setMensagem(error.message)
      console.log(error.message)
    } 
  }

  // Função para resolver com segurança o ID real do produto no item
  const obterIdProduto = (item) => {
    return (
      item?.produtoId ??
      item?.produto_id ??
      item?.idProduto ??
      item?.produto?.id ??
      null
    );
  };

  // Função para resolver com segurança o nome do produto no item
  const obterNomeItem = (item) => {
    if (!item) return "Produto";

    // 1. Se o próprio item já possui o nome gravado diretamente ou retornado no relacionamento
    const nomeDireto =
      item.nome ||
      item.nomeProduto ||
      item.produto?.nome ||
      item.descricao;

    if (nomeDireto && String(nomeDireto).trim() !== "") {
      return String(nomeDireto).trim();
    }

    // 2. Busca pelo ID real do produto (NUNCA usa item.id como fallback, pois item.id é o ID da linha do item de pedido!)
    const idProduto = obterIdProduto(item);
    if (idProduto !== null && idProduto !== undefined && idProduto !== "") {
      const prodEncontrado = (produtos || []).find(
        (p) => String(p.id) === String(idProduto)
      );
      if (prodEncontrado?.nome) {
        return prodEncontrado.nome;
      }
    }

    return "Produto";
  };

  // Função para imprimir segunda via.
  const handleImprimirSegundaVia = async () => {
    setCarregando(true);

    if (cupom.tipo === "balcao") {
      const cupomFormatado = {
        tipo: "segundaVia",
        motivo: "PRODUTO JÁ CARREGADO!",
        data: cupom.data,
        cliente: cupom.cliente,
        vendedor: cupom.vendedor,
        nomeUsuario: cupom.nomeUsuario,
        itens: (cupom.itens || []).map((item) => ({
          produtoId: obterIdProduto(item),
          nome: obterNomeItem(item),
          quantidade: item.quantidade,
          valorUnit: item.valorUnit,
        })),
        pagamentos: (cupom.pagamentos || []).map((pagamento) => ({
          idFormaPagamentoParcial:
            pagamento.formaPagamento?.id || pagamento.idFormaPagamentoParcial,
          nomeFormaPagamentoParcial:
            pagamento.formaPagamento?.nome || pagamento.nomeFormaPagamentoParcial,
          valorParcialFormaPagamento:
            pagamento.valor ?? pagamento.valorParcialFormaPagamento,
        })),
      };

      console.log("cupom formatado - formas: ", cupomFormatado);

      const html = gerarCupom(cupomFormatado);
      window.IMPRESSORA.imprimir(html);

      setCarregando(false);
    } else {
      const nomeCliente =
        typeof cupom.cliente === "object"
          ? cupom.cliente?.nome
          : cupom.cliente || cupom.nomeCliente || "Cliente não informado";
      const enderecoCliente =
        typeof cupom.cliente === "object"
          ? cupom.cliente?.endereco
          : cupom.endereco || "";
      const cidadeCliente =
        typeof cupom.cliente === "object"
          ? cupom.cliente?.cidade
          : cupom.cidade || "";
      const telefoneCliente =
        typeof cupom.cliente === "object"
          ? cupom.cliente?.telefone
          : cupom.telefone || "";
      const referenciaCliente =
        typeof cupom.cliente === "object"
          ? cupom.cliente?.referencia
          : cupom.referencia || "";
      const nomeFormaPagamento =
        typeof cupom.formaPagamento === "object"
          ? cupom.formaPagamento?.nome
          : cupom.formaPagamento || cupom.formaPagamentoNome || "A VISTA";
      const listaItens = Array.isArray(cupom.itens) ? cupom.itens : [];

      const cupomFormatado = {
        tipo: "segundaVia",
        motivo: "PRODUTO JÁ CARREGADO!",
        data: cupom.data,
        cliente: nomeCliente,
        endereco: enderecoCliente,
        cidade: cidadeCliente,
        telefone: telefoneCliente,
        referencia: referenciaCliente,
        formaPagamento: nomeFormaPagamento,
        vendedor: cupom.vendedor || cupom.nomeUsuario || "",
        nomeUsuario: cupom.vendedor || cupom.nomeUsuario || "",
        itens: listaItens.map((item) => ({
          produtoId: obterIdProduto(item),
          nome: obterNomeItem(item),
          quantidade: item.quantidade || 1,
          valorUnit: item.valorUnit || item.precoVenda || 0,
        })),
      };

      const ehExterno =
        cupom.tipo === "externo" ||
        cupom.setor === "externo" ||
        String(cupom.origem || "").includes("fechamento-carga") ||
        Boolean(cupom.vendedor);

      let html;
      if (ehExterno) {
        let pendenciasCliente = cupom.pendencias || [];
        let totalPendenciaCliente = cupom.totalPendencia || 0;

        const clienteId = cupom.clienteId || cupom.cliente?.id;
        if (pendenciasCliente.length === 0 && clienteId) {
          try {
            const pends = await lerPendencias({ clienteId, status: "aberta" });
            if (Array.isArray(pends)) {
              pendenciasCliente = pends;
              totalPendenciaCliente = pends.reduce((acc, p) => {
                const saldo = Number(
                  p.saldoDevedor !== undefined
                    ? p.saldoDevedor
                    : Number(p.valor || 0) - Number(p.valorPago || 0)
                );
                return acc + saldo;
              }, 0);
            }
          } catch (e) {
            console.warn("Erro ao buscar pendências do cliente na reimpressão:", e);
          }
        }

        html = gerarCupomExterno({
          ...cupomFormatado,
          pendencias: pendenciasCliente,
          totalPendencia: totalPendenciaCliente,
        });
      } else {
        html = gerarCupomDelivery(cupomFormatado);
      }

      window.IMPRESSORA.imprimir(html);

      setCarregando(false);
    }
  };

  const listaItens = Array.isArray(cupom.itens) ? cupom.itens : [];
  // Faz a soma dos pedidos
  const totalItens = listaItens.reduce((acc, item) => acc + (Number(item.quantidade) || 0), 0);
  const nomeClienteExibicao = typeof cupom.cliente === "object" ? cupom.cliente?.nome : (cupom.cliente || cupom.nomeCliente || "Cliente não informado");
  const nomeFormaPagamentoExibicao = typeof cupom.formaPagamento === "object" ? cupom.formaPagamento?.nome : (cupom.formaPagamento || cupom.formaPagamentoNome || "A VISTA");

  return (
    <div className={styles.container}>
      <Cabecalho />

      <main className={styles.principal}>

        {/* CABEÇALHO */}
        <div className={styles.cabecalhoPage}>
          {/* TITULO */}   
          <div className={styles.tituloSection}>
            <div className={styles.iconeWrapper}>
              <PrinterIcon size={22} weight="fill" />
            </div>
            <div>
              <p className={styles.pageSubtitulo}>Pedido</p>
              <h1 className={styles.pageTitulo}>Reimprimir</h1>
            </div>
          </div>
        </div>

        <div className={styles.conteudo}>

          <div className={styles.colunaLista}>

            {/* CARDS DE RESUMO */}
            <div className={styles.resumoCards}>

              {/* QUANTIDADE DE ITENS */}
              <div className={styles.card}>
                <div className={styles.cardIcone} data-color="orange">
                  <PackageIcon size={20} weight="fill" />
                </div>
                <div>
                  <p className={styles.cardLabel}>Itens no pedido</p>
                  <strong className={styles.cardValor}>{listaItens.length}</strong>
                  <p className={styles.cardSub}>{totalItens} unidades no total</p>
                </div>
              </div>
              {/* TOTAL DO PEDIDO */}
              <div className={styles.card}>
                <div className={styles.cardIcone} data-color="green">
                  <CurrencyDollarIcon size={20} weight="fill" />
                </div>
                <div>
                  <p className={styles.cardLabel}>Total do pedido</p>
                  <strong className={styles.cardValor}>{formatarMoeda(cupom.total || cupom.valorTotal || 0)}</strong>
                  <p className={styles.cardSub}>valor final</p>
                </div>
              </div>
              {/* FORMA DE PAGAMENTO */}
              <div className={styles.card}>
                <div className={styles.cardIcone} data-color="blue">
                  <CreditCardIcon size={20} weight="fill" />
                </div>
                <div>
                  <p className={styles.cardLabel}>Forma de pagamento</p>
                  {cupom.tipo === 'balcao' && Array.isArray(cupom.pagamentos)
                  ?
                    <strong className={styles.cardValorPagamento}>
                        {cupom.pagamentos
                          .map((p) => p.formaPagamento?.nome || p.nomeFormaPagamento || "Outros")
                          .join(" / ")}
                    </strong>                    
                  :
                    <strong className={styles.cardValorPagamento}>
                        {nomeFormaPagamentoExibicao}
                    </strong>
                }

                  <p className={styles.cardSub}>método utilizado</p>
                </div>
              </div> 

            </div>

            {/* CUPOM */}
            <div className={styles.cupomFiscal}>

              <div className={styles.cupomHeader}>
                {/* BOTÃO VOLTAR */}
                <button className={styles.botaoVoltar} onClick={handleVoltar}>
                  <ArrowCircleLeftIcon size={18} weight="regular" />
                  Voltar
                </button>

                <div className={styles.cupomHeaderCenter}>
                  <div className={styles.cupomHeaderIcon}>
                    <ReceiptIcon size={18} weight="bold" className={styles.cupomHeaderIcon} />
                    <h2>Segunda via da nota</h2>
                  </div>
                  <div className={styles.ConteinerStatusPedido}>
                    <strong className={styles.status}>Status:</strong>
                    <p
                      className={`
                        ${styles.statusBadge}
                        ${cupom.status === "cancelado" ? styles.cancelado : ""}
                        ${cupom.status === "carregado" ? styles.carregado : ""}
                        ${cupom.status === "pendente" ? styles.pendente : ""}
                        ${cupom.status === "entregue" ? styles.entregue : ""}
                        ${cupom.status === "devolvido" ? styles.devolvido : ""}
                      `}
                    >
                      {cupom.status || "pendente"}
                    </p>
                    <button
                      type="button"
                      className={styles.btnRecarregarStatus}
                      onClick={recarregarPedido}
                      disabled={recarregandoStatus}
                      title="Recarregar status do pedido"
                    >
                      <ArrowClockwise
                        size={13}
                        weight="bold"
                        className={recarregandoStatus ? styles.iconeGirando : ""}
                      />
                    </button>
                  </div>
                </div>
                  <span className={styles.badge}>{listaItens.length} {listaItens.length === 1 ? "item" : "itens"}</span>
              </div>

              {cupom.tipo !== 'balcao' &&
                <div className={styles.infoCliente}>
                  <strong styles={styles.cardValorPagamento}>
                    📋 INFORMAÇÕES DO PEDIDO
                    </strong>
                  <div className={styles.containerInfo}> 
                    <div className={styles.cardInfoPedido}>
                      <p className={styles.cardLabel}>◉ Cliente: {nomeClienteExibicao}</p>
                      <p className={styles.cardLabel}>◉ Usuário: {cupom.vendedor || cupom.nomeUsuario || "Não informado"}</p>
                      <p className={styles.cardLabel}>◉ Realizado: {dataFormatada(cupom.data || cupom.criadoEm)}</p>
                    </div>

                    <div className={styles.cardInfoPedido}>
                      <p className={styles.cardLabel}> {cupom.dataCarregada ? `◉ Carregado: ${dataFormatada(cupom.dataCarregada)}` : '○ Carregado: Não'} </p>
                      <p className={styles.cardLabel}> {(cupom.dataEntrega || cupom.dataEntregue || cupom.status === 'entregue') ? `◉ Entregue: ${dataFormatada(cupom.dataEntrega || cupom.dataEntregue || cupom.data)}` : '○ Entrega: pendente' } </p>
                    </div>
                  </div>

                </div>
              }

              {/* TABELA */}
              <div className={styles.tabelaCupom}>
                <div className={styles.tabelaHeader}>
                  <span>Qtd</span>
                  <span>Produto</span>
                  <span>Preço und.</span>
                  <span>Total</span>
                </div>

                <div className={styles.tabelaBody}>
                  {listaItens.map((item, index) => (
                    <div
                      key={item.uuid || `${item.id}-${index}`}
                      className={styles.itemRow}
                    >
                      <span className={styles.itemQtd}>{item.quantidade || 1}</span>
                      <span className={styles.itemNome}>
                        {obterNomeItem(item)}
                      </span>
                      <span className={styles.itemValor}>
                        {formatarMoeda(item.valorUnit || item.precoVenda || 0)}
                      </span>
                      <span className={styles.itemTotal}>
                        {formatarMoeda(
                          item.valorTotal ||
                            (item.quantidade || 1) *
                              (item.valorUnit || item.precoVenda || 0)
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* RESUMO */}
              <div className={styles.resumo}>
                <div className={styles.resumoItem}>
                  <span>Quantidade total</span>
                  <span className={styles.destaque}>{totalItens} unidades</span>
                </div>
                <div className={styles.resumoItem}>
                  <span>Subtotal</span>
                  <span>{formatarMoeda(cupom.total || cupom.valorTotal || 0)}</span>
                </div>

                {cupom.tipo === 'balcao' && Array.isArray(cupom.pagamentos)
                  ?
                    <div className={styles.resumoItem}>
                      <span>Pagamentos</span>
                        {cupom.pagamentos
                          .map((p) => `${p.formaPagamento?.nome || p.nomeFormaPagamento || "Outros"}: R$ ${Number(p.valor || 0).toFixed(2)}`)
                          .join(" + ")}
                    </div>                    
                  :
                    <strong className={styles.cardValorPagamento}>
                        {nomeFormaPagamentoExibicao}
                    </strong>
                }

                <div className={styles.totalFinal}>
                  <span>Total</span>
                  <span className={styles.valorTotal}>{formatarMoeda(cupom.total || cupom.valorTotal || 0)}</span>
                </div>

              </div>

              {/* BOTÃO IMPRIMIR */}
              {usuario?.nivelAcesso !== "DELIVERY" && 
                <div className={styles.botoesFinais}>
                  <AlertaRadix
                    titulo="2ª via do pedido"
                    descricao="Você realmente deseja imprimir?"
                    tratar={handleImprimirSegundaVia}
                    confirmarTexto="Sim, imprimir segunda via!"
                    cancelarTexto="Cancelar"
                    trigger={
                      <button 
                        className={styles.botaoImprimir}
                        disabled={carregando}
                        >
                        <PrinterIcon size={18} weight="bold" />
                        {carregando ? 'Imprimindo...' : 'Imprimir 2ª via'}
                
                      </button>
                    }
                  />
                </div>
              }
            </div>
          </div>

          {/* MASCOTE */}
          <aside className={styles.containerMascote}>
            <div className={styles.mascoteCard}>
              <img src={logo} alt="Logo" className={styles.logo} />
              <p className={styles.mascoteTexto}>
                Reimpressão da segunda via do pedido selecionado.
              </p>
            </div>

            {/* SÓ RENDERIZA SE USUARIO FOR ADMIN */}
            {usuario?.nivelAcesso === "ADMIN" && 
              <div className={styles.botoesFinais}>
                <div className={styles.botoesFinaisHeader}>
                  <ShieldIcon size={14} />
                  <p>Funções de administrador</p>
                </div>

                <div className={styles.botoesFinaisAcoes}>
                  <AlertaRadix
                    titulo="Editar este pedido"
                    descricao="Você realmente deseja editar este pedido?"
                    tratar={handleEditarPedido}
                    confirmarTexto="Sim, quero editar!"
                    cancelarTexto="Cancelar"
                  
                    trigger={
                      <button className={styles.botaoEditar}>
                        <PencilIcon size={15} />
                        Editar este pedido
                      </button>
                    }
                  />

                  <AlertaRadix
                    titulo="Cancelar este pedido"
                    descricao="Você realmente deseja cancelar este pedido?"
                    tratar={handleCancelarPedido}
                    confirmarTexto="Sim, quero cancelar!"
                    cancelarTexto="Cancelar"
                    
                    trigger={
                      <button className={styles.botaoApagar}>
                        <TrashIcon size={15} />
                        Cancelar este pedido
                      </button>
                    }
                  />

                </div>
              </div>
            }
          </aside>

        </div>
      </main>

      <Rodape />
    </div>
  );
}