import {
  ShoppingCartIcon,
  ClockCounterClockwiseIcon,
  CoinsIcon,
  ChartLineIcon,
  CurrencyCircleDollarIcon,
  HandWithdrawIcon,
  ClipboardTextIcon,
  GearIcon,
  PackageIcon,
  Motorcycle,
  ChartBarIcon,
  ChartLineUpIcon,
  ChartPolarIcon,
  Truck,
  HandCoinsIcon,
  ReceiptIcon,
  Storefront,
  Barcode,
  CreditCard,
  Gauge,
} from "@phosphor-icons/react";
import MenuButton from "../../componentes/Botao/index";
import styles from "./styles.module.css";
import Cabecalho from "../../componentes/Cabecalho";
import Rodape from "../../componentes/Rodape";
import { useEffect, useState } from "react";
import GerarVersiculo from "../../utils/gerarVersiculo";
import { usarToast } from "../../componentes/Context/toastContext";
import { ToastRadix } from "../../componentes/ui/notificacao/notificacao";
import { usarAuth } from "../../componentes/Context/authContext";
import Spinner from "../../componentes/Spinner";

export default function Menu() {
  const [saudacao, setSaudacao] = useState("");
  // const [mensagemDoDia, setMensagemDoDia] = useState("");

  // Hook
  const { mensagem } = usarToast();
  const { usuario } = usarAuth();

  // saudações
  useEffect(() => {
    const hora = new Date().getHours();
    if (hora < 12) setSaudacao("Bom dia");
    else if (hora < 18) setSaudacao("Boa tarde");
    else setSaudacao("Boa noite");
  }, []);

  return (
    <div className={styles.container}>
      <ToastRadix mensagem={mensagem} />
      <Cabecalho />

      <main className={styles.principal}>
        {/* SAUDAÇÕES */}
        <div className={styles.cabecalho}>
          <div className={styles.saudacao}>
            <h1>
              {saudacao}! <span className={styles.emoji}>👋</span>
            </h1>
            <p>O que você gostaria de fazer hoje?</p>
          </div>
        </div>

        {/* BOTÕES */}
        <div className={styles.menuBotoes}>
          {["ADMIN", "BALCAO", "DELIVERY"].includes(usuario?.nivelAcesso) && (
            <>
              <MenuButton
                titulo="Vendas balcão"
                descricao="Registrar novos pedidos balcão"
                destino="/venda"
                icone={ShoppingCartIcon}
                cor="orange"
              />
              <MenuButton
                titulo="Histórico balcão"
                descricao="Consultar pedidos anteriores"
                destino="/historico"
                icone={ClockCounterClockwiseIcon}
                cor="orange"
              />
              <MenuButton
                titulo="Caixa balcão"
                descricao="Conferir caixa do dia"
                destino="/fechamento"
                icone={CoinsIcon}
                cor="orange"
              />
            </>
          )}

          {["ADMIN", "DELIVERY"].includes(usuario?.nivelAcesso) && (
            <>
              <MenuButton
                titulo="Vendas Delivery"
                descricao="Registrar novos pedidos delivery"
                destino="/venda-delivery"
                icone={Motorcycle}
                cor="green"
              />
              <MenuButton
                titulo="Histórico Delivery"
                descricao="Consultar pedidos anteriores"
                destino="/historico-pedidos-delivery"
                icone={ClockCounterClockwiseIcon}
                cor="green"
              />
              <MenuButton
                titulo="Caixa delivery"
                descricao="Conferir caixa do dia"
                destino="/fechamento-usuario-delivery"
                icone={CoinsIcon}
                cor="green"
              />
            </>
          )}

          {["ADMIN", "EXTERNO"].includes(usuario?.nivelAcesso) && (
            <>
              <MenuButton
                titulo="Vendas Externas"
                descricao="Registrar novos pedidos externos"
                destino="/venda-externa"
                icone={Storefront}
                cor="blue"
              />
            </>
          )}

          {["ADMIN"].includes(usuario?.nivelAcesso) && (
            <>
              <MenuButton
                titulo="Dashboard"
                descricao="Conferir números de venda"
                destino="/dashboard"
                icone={ChartLineIcon}
                cor="gray"
              />

              <MenuButton
                titulo="Fechar balcão"
                descricao="Finalizar operações do dia"
                destino="/fechar-balcao"
                icone={CurrencyCircleDollarIcon}
                cor="gray"
              />

              <MenuButton
                titulo="Vales internos"
                descricao="Consultar histórico de vales"
                destino="/vales-interno"
                icone={HandWithdrawIcon}
                cor="gray"
              />

              <MenuButton
                titulo="Pedidos"
                descricao="Conferir pedidos realizados"
                destino="/pedidos"
                icone={ClipboardTextIcon}
                cor="gray"
              />

              <MenuButton
                titulo="Estoque"
                descricao="Controle de estoque"
                destino="/estoque"
                icone={PackageIcon}
                cor="gray"
              />

              <MenuButton
                titulo="Cargas"
                descricao="Montagem de carga e despacho"
                destino="/cargas"
                icone={Truck}
                cor="gray"
              />

              <MenuButton
                titulo="Gestão de Frota"
                descricao="Painel Geral, KM, Abastecimentos e Manutenções"
                destino="/frota"
                icone={Gauge}
                cor="blue"
              />

              <MenuButton
                titulo="Pendências"
                descricao="Contas a receber de externos"
                destino="/pendencias"
                icone={HandCoinsIcon}
                cor="gray"
              />

              <MenuButton
                titulo="Fechar VDE"
                descricao="Conferência e acerto de contas do vendedor"
                destino="/prestacao-contas"
                icone={ReceiptIcon}
                cor="gray"
              />

              <MenuButton
                titulo="Boletos"
                descricao="Controle e baixa de boletos bancários"
                destino="/boletos"
                icone={Barcode}
                cor="blue"
              />

              <MenuButton
                titulo="Pagamentos"
                descricao="Histórico e consulta de pagamentos realizados"
                destino="/pagamentos"
                icone={CreditCard}
                cor="green"
              />

              <MenuButton
                titulo="Gestão"
                descricao="Gerencie os registros do sistema"
                destino="/gestao"
                icone={GearIcon}
                cor="gray"
              />

              <MenuButton
                titulo="Fechar delivery"
                descricao="Finalizar operações do dia"
                destino="/fechamento-delivery"
                icone={CurrencyCircleDollarIcon}
                cor="gray"
              />

              <MenuButton
                titulo="Vendas diária"
                descricao="Acompanhar vendas do dia"
                destino="/buscar-relatorio-diario"
                icone={ChartLineUpIcon}
                cor="gray"
              />
              {/* <MenuButton titulo="Relatório vendas"         descricao="Acompanhar vendas total  - construção"        destino="/fechamento-delivery"  icone={ChartBarIcon}  cor="gray"  />
            <MenuButton titulo="Metas"                 descricao="Criar e acompanhar metas - construção"        destino="/fechamento-delivery"  icone={ChartPolarIcon}  cor="gray"  /> */}
            </>
          )}
        </div>
      </main>

      <Rodape />
    </div>
  );
}
