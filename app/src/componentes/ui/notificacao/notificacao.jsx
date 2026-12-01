import * as React from "react";
import * as Toast from "@radix-ui/react-toast";
import styles from "./styles.module.css";
import { usarToast } from "../../Context/toastContext";

export function ToastRadix({ mensagem, duracao = 4000 }) {
  const [open, setOpen] = React.useState(false);
  const { setMensagem } = usarToast();

  React.useEffect(() => {
    if (mensagem) {
      setOpen(true);

      const timer = setTimeout(() => {
        setOpen(false);
        setMensagem("");
      }, duracao);

      return () => clearTimeout(timer);
    }
  }, [mensagem, duracao, setMensagem]);

  // Garante que o conteúdo renderizado seja sempre uma string válida,
  // aceitando tanto strings puras quanto objetos ({ tipo, texto }, { mensagem }, Error)
  const textoExibicao = React.useMemo(() => {
    if (!mensagem) return "";
    if (typeof mensagem === "string") return mensagem;
    if (typeof mensagem === "object") {
      return (
        mensagem.texto ||
        mensagem.mensagem ||
        mensagem.message ||
        JSON.stringify(mensagem)
      );
    }
    return String(mensagem);
  }, [mensagem]);

  const tipo =
    typeof mensagem === "object" && mensagem !== null ? mensagem.tipo : undefined;

  return (
    <Toast.Provider swipeDirection="right">
      <Toast.Root
        open={open}
        onOpenChange={setOpen}
        className={styles.toast}
        data-tipo={tipo}
      >
        <Toast.Description>{textoExibicao}</Toast.Description>
        <Toast.Close className={styles["toast-close"]}>×</Toast.Close>
      </Toast.Root>

      <Toast.Viewport className={styles["toast-container"]} />
    </Toast.Provider>
  );
}
