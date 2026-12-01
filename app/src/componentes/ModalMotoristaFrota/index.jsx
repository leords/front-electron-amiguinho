import { useState, useEffect } from "react";
import {
  X,
  User,
  IdentificationCard,
  Phone,
  Briefcase,
  FloppyDisk,
} from "@phosphor-icons/react";
import styles from "./styles.module.css";
import {
  cadastrarMotoristaFrota,
  atualizarMotoristaFrota,
} from "../../operadores/API/frota/motoristas.js";
import { usarToast } from "../Context/toastContext";

export default function ModalMotoristaFrota({
  aberto,
  aoFechar,
  motorista = null,
  aoSalvarSucesso,
}) {
  const { setMensagem } = usarToast();
  const modoEdicao = Boolean(motorista && motorista.id);

  const [nome, setNome] = useState("");
  const [cpf, setCpf] = useState("");
  const [telefone, setTelefone] = useState("");
  const [cargo, setCargo] = useState("MOTORISTA");
  const [status, setStatus] = useState(true);
  const [observacoes, setObservacoes] = useState("");

  const [erros, setErros] = useState({});
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!aberto) return;

    if (motorista && motorista.id) {
      setNome(motorista.nome || "");
      setCpf(motorista.cpf || "");
      setTelefone(motorista.telefone || "");
      setCargo(motorista.cargo || "MOTORISTA");
      setStatus(motorista.status !== undefined ? motorista.status : true);
      setObservacoes(motorista.observacoes || "");
    } else {
      setNome("");
      setCpf("");
      setTelefone("");
      setCargo("MOTORISTA");
      setStatus(true);
      setObservacoes("");
    }
    setErros({});
    setSalvando(false);
  }, [aberto, motorista]);

  const validarFormulario = () => {
    const novosErros = {};
    if (!nome.trim()) novosErros.nome = "Nome é obrigatório";
    const cpfLimpo = cpf.replace(/\D/g, "");
    if (!cpfLimpo) {
      novosErros.cpf = "CPF é obrigatório";
    } else if (cpfLimpo.length !== 11) {
      novosErros.cpf = "CPF deve ter 11 dígitos";
    }
    setErros(novosErros);
    return Object.keys(novosErros).length === 0;
  };

  const tratarSalvar = async (e) => {
    e.preventDefault();
    if (!validarFormulario()) return;

    setSalvando(true);
    try {
      const payload = {
        nome: nome.trim(),
        cpf: cpf.replace(/\D/g, ""),
        telefone: telefone.replace(/\D/g, "") || null,
        cargo,
        status,
        observacoes: observacoes.trim() || null,
      };

      if (modoEdicao) {
        await atualizarMotoristaFrota(motorista.id, payload);
        setMensagem("Motorista atualizado com sucesso!");
      } else {
        await cadastrarMotoristaFrota(payload);
        setMensagem("Motorista cadastrado na frota com sucesso!");
      }

      if (aoSalvarSucesso) aoSalvarSucesso();
      aoFechar();
    } catch (error) {
      console.error("Erro ao salvar motorista:", error);
      setMensagem(error.message || "Erro ao salvar motorista");
    } finally {
      setSalvando(false);
    }
  };

  if (!aberto) return null;

  return (
    <div className={styles.overlay} onClick={aoFechar}>
      <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
        <header className={styles.modalHeader}>
          <div className={styles.headerInfo}>
            <div className={styles.headerIconWrapper}>
              <User size={22} weight="bold" />
            </div>
            <div>
              <p className={styles.subtitulo}>
                {modoEdicao ? "Atualização de Cadastro" : "Novo Motorista / Condutor"}
              </p>
              <h2 className={styles.titulo}>
                {modoEdicao ? `Editar ${motorista.nome}` : "Cadastrar Motorista"}
              </h2>
            </div>
          </div>
          <button type="button" className={styles.botaoFechar} onClick={aoFechar}>
            <X size={18} weight="bold" />
          </button>
        </header>

        <form onSubmit={tratarSalvar} className={styles.modalCorpo}>
          <div className={styles.grupoInput}>
            <label className={styles.label}>
              <User size={14} weight="bold" />
              Nome Completo <span className={styles.obrigatorio}>*</span>
            </label>
            <input
              type="text"
              className={`${styles.input} ${erros.nome ? styles.inputErro : ""}`}
              placeholder="Ex: Julio Cezar de Oliveira"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
            />
            {erros.nome && <span className={styles.mensagemErro}>{erros.nome}</span>}
          </div>

          <div className={styles.gridDuasColunas}>
            <div className={styles.grupoInput}>
              <label className={styles.label}>
                <IdentificationCard size={14} weight="bold" />
                CPF <span className={styles.obrigatorio}>*</span>
              </label>
              <input
                type="text"
                className={`${styles.input} ${erros.cpf ? styles.inputErro : ""}`}
                placeholder="Ex: 000.000.000-00"
                value={cpf}
                onChange={(e) => setCpf(e.target.value)}
                maxLength={14}
                disabled={modoEdicao}
              />
              {erros.cpf && <span className={styles.mensagemErro}>{erros.cpf}</span>}
            </div>

            <div className={styles.grupoInput}>
              <label className={styles.label}>
                <Phone size={14} weight="bold" />
                Telefone / WhatsApp
              </label>
              <input
                type="text"
                className={styles.input}
                placeholder="Ex: (47) 98412-6073"
                value={telefone}
                onChange={(e) => setTelefone(e.target.value)}
                maxLength={15}
              />
            </div>
          </div>

          <div className={styles.gridDuasColunas}>
            <div className={styles.grupoInput}>
              <label className={styles.label}>
                <Briefcase size={14} weight="bold" />
                Cargo / Função
              </label>
              <select
                className={styles.select}
                value={cargo}
                onChange={(e) => setCargo(e.target.value)}
              >
                <option value="MOTORISTA">Motorista de Rota</option>
                <option value="VENDEDOR">Vendedor Externo</option>
                <option value="OUTRO">Outro Colaborador</option>
              </select>
            </div>

            <div className={styles.grupoInput}>
              <label className={styles.label}>Status do Cadastro</label>
              <select
                className={styles.select}
                value={status ? "true" : "false"}
                onChange={(e) => setStatus(e.target.value === "true")}
              >
                <option value="true">Ativo na Empresa</option>
                <option value="false">Inativo / Desligado</option>
              </select>
            </div>
          </div>

          <div className={styles.grupoInput}>
            <label className={styles.label}>Observações (CNH, Categoria, Restrições)</label>
            <textarea
              className={styles.textarea}
              placeholder="Ex: CNH Categoria E, EAR ativa, exame toxicológico em dia..."
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
            />
          </div>

          <footer className={styles.modalRodape}>
            <button type="button" className={styles.botaoCancelar} onClick={aoFechar} disabled={salvando}>
              Cancelar
            </button>
            <button type="submit" className={styles.botaoSalvar} disabled={salvando}>
              <FloppyDisk size={16} weight="bold" />
              {salvando ? "Salvando..." : modoEdicao ? "Salvar Alterações" : "Cadastrar Motorista"}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
