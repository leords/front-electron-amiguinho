import { useState, useEffect } from "react";
import {
  X,
  Truck,
  IdentificationCard,
  GasPump,
  Gauge,
  User,
  FloppyDisk,
} from "@phosphor-icons/react";
import styles from "./styles.module.css";
import {
  cadastrarVeiculoFrota,
  atualizarVeiculoFrota,
} from "../../operadores/API/frota/veiculos.js";
import { useMotoristasFrota } from "../../hooks/useMotoristasFrota.js";
import { usarToast } from "../Context/toastContext";

export default function ModalVeiculoFrota({
  aberto,
  aoFechar,
  veiculo = null,
  aoSalvarSucesso,
}) {
  const { setMensagem } = usarToast();
  const { motoristas } = useMotoristasFrota({ status: true });
  const modoEdicao = Boolean(veiculo && veiculo.id);

  const [placa, setPlaca] = useState("");
  const [marca, setMarca] = useState("");
  const [modelo, setModelo] = useState("");
  const [tipo, setTipo] = useState("CAMINHAO");
  const [ano, setAno] = useState("");
  const [combustivel, setCombustivel] = useState("DIESEL");
  const [kmAtual, setKmAtual] = useState("");
  const [pesoMaximo, setPesoMaximo] = useState("");
  const [situacao, setSituacao] = useState("ATIVO");
  const [motoristaResponsavelId, setMotoristaResponsavelId] = useState("");
  const [observacoes, setObservacoes] = useState("");

  const [erros, setErros] = useState({});
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!aberto) return;

    if (veiculo && veiculo.id) {
      setPlaca(veiculo.placa || "");
      setMarca(veiculo.marca || "");
      setModelo(veiculo.modelo || "");
      setTipo(veiculo.tipo || "CAMINHAO");
      setAno(veiculo.ano ? String(veiculo.ano) : "");
      setCombustivel(veiculo.combustivel || "DIESEL");
      setKmAtual(
        veiculo.kmAtual !== undefined && veiculo.kmAtual !== null
          ? String(veiculo.kmAtual)
          : "0"
      );
      setPesoMaximo(
        veiculo.pesoMaximo !== undefined && veiculo.pesoMaximo !== null
          ? String(veiculo.pesoMaximo)
          : ""
      );
      setSituacao(veiculo.situacao || "ATIVO");
      setMotoristaResponsavelId(
        veiculo.motoristaResponsavelId ? String(veiculo.motoristaResponsavelId) : ""
      );
      setObservacoes(veiculo.observacoes || "");
    } else {
      setPlaca("");
      setMarca("");
      setModelo("");
      setTipo("CAMINHAO");
      setAno(String(new Date().getFullYear()));
      setCombustivel("DIESEL");
      setKmAtual("0");
      setPesoMaximo("");
      setSituacao("ATIVO");
      setMotoristaResponsavelId("");
      setObservacoes("");
    }
    setErros({});
    setSalvando(false);
  }, [aberto, veiculo]);

  const validarFormulario = () => {
    const novosErros = {};
    if (!placa.trim()) novosErros.placa = "Placa é obrigatória";
    if (!marca.trim()) novosErros.marca = "Marca é obrigatória";
    if (!modelo.trim()) novosErros.modelo = "Modelo é obrigatório";
    if (kmAtual === "" || isNaN(Number(kmAtual))) {
      novosErros.kmAtual = "KM atual inválido";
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
        placa: placa.trim().toUpperCase().replace(/[^A-Z0-9]/g, ""),
        marca: marca.trim(),
        modelo: modelo.trim(),
        tipo,
        ano: ano ? parseInt(ano, 10) : null,
        combustivel,
        kmAtual: parseFloat(String(kmAtual).replace(",", ".")) || 0,
        pesoMaximo: pesoMaximo ? parseFloat(String(pesoMaximo).replace(",", ".")) : 0,
        situacao,
        motoristaResponsavelId: motoristaResponsavelId
          ? parseInt(motoristaResponsavelId, 10)
          : null,
        observacoes: observacoes.trim() || null,
      };

      if (modoEdicao) {
        await atualizarVeiculoFrota(veiculo.id, payload);
        setMensagem("Veículo atualizado com sucesso!");
      } else {
        await cadastrarVeiculoFrota(payload);
        setMensagem("Veículo cadastrado na frota com sucesso!");
      }

      if (aoSalvarSucesso) aoSalvarSucesso();
      aoFechar();
    } catch (error) {
      console.error("Erro ao salvar veículo:", error);
      setMensagem(error.message || "Erro ao salvar veículo");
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
              <Truck size={22} weight="bold" />
            </div>
            <div>
              <p className={styles.subtitulo}>
                {modoEdicao ? "Atualização de Veículo" : "Novo Cadastro de Frota"}
              </p>
              <h2 className={styles.titulo}>
                {modoEdicao ? `Editar ${veiculo.modelo} (${veiculo.placa})` : "Cadastrar Veículo"}
              </h2>
            </div>
          </div>
          <button type="button" className={styles.botaoFechar} onClick={aoFechar}>
            <X size={18} weight="bold" />
          </button>
        </header>

        <form onSubmit={tratarSalvar} className={styles.modalCorpo}>
          <div className={styles.gridTresColunas}>
            <div className={styles.grupoInput}>
              <label className={styles.label}>
                <IdentificationCard size={14} weight="bold" />
                Placa <span className={styles.obrigatorio}>*</span>
              </label>
              <input
                type="text"
                className={`${styles.input} ${erros.placa ? styles.inputErro : ""}`}
                placeholder="Ex: ABC1D23"
                value={placa}
                onChange={(e) => setPlaca(e.target.value.toUpperCase())}
                maxLength={8}
                disabled={modoEdicao}
              />
              {erros.placa && <span className={styles.mensagemErro}>{erros.placa}</span>}
            </div>

            <div className={styles.grupoInput}>
              <label className={styles.label}>
                Marca <span className={styles.obrigatorio}>*</span>
              </label>
              <input
                type="text"
                className={`${styles.input} ${erros.marca ? styles.inputErro : ""}`}
                placeholder="Ex: Mercedes, Volvo"
                value={marca}
                onChange={(e) => setMarca(e.target.value)}
              />
              {erros.marca && <span className={styles.mensagemErro}>{erros.marca}</span>}
            </div>

            <div className={styles.grupoInput}>
              <label className={styles.label}>
                Modelo <span className={styles.obrigatorio}>*</span>
              </label>
              <input
                type="text"
                className={`${styles.input} ${erros.modelo ? styles.inputErro : ""}`}
                placeholder="Ex: 608, Accelo 1016"
                value={modelo}
                onChange={(e) => setModelo(e.target.value)}
              />
              {erros.modelo && <span className={styles.mensagemErro}>{erros.modelo}</span>}
            </div>
          </div>

          <div className={styles.gridTresColunas}>
            <div className={styles.grupoInput}>
              <label className={styles.label}>Tipo de Veículo</label>
              <select
                className={styles.select}
                value={tipo}
                onChange={(e) => setTipo(e.target.value)}
              >
                <option value="CAMINHAO">Caminhão</option>
                <option value="CARRO">Carro / Utilitário</option>
                <option value="MOTO">Moto</option>
                <option value="OUTRO">Outro</option>
              </select>
            </div>

            <div className={styles.grupoInput}>
              <label className={styles.label}>Ano de Fabricação</label>
              <input
                type="number"
                className={styles.input}
                placeholder="Ex: 2018"
                value={ano}
                onChange={(e) => setAno(e.target.value)}
              />
            </div>

            <div className={styles.grupoInput}>
              <label className={styles.label}>
                <GasPump size={14} weight="bold" />
                Combustível
              </label>
              <select
                className={styles.select}
                value={combustivel}
                onChange={(e) => setCombustivel(e.target.value)}
              >
                <option value="DIESEL">Diesel</option>
                <option value="GASOLINA">Gasolina</option>
                <option value="ETANOL">Etanol</option>
                <option value="FLEX">Flex (Gasolina/Etanol)</option>
                <option value="GNV">GNV</option>
              </select>
            </div>
          </div>

          <div className={styles.gridTresColunas}>
            <div className={styles.grupoInput}>
              <label className={styles.label}>
                <Gauge size={14} weight="bold" />
                KM Atual <span className={styles.obrigatorio}>*</span>
              </label>
              <input
                type="number"
                step="0.01"
                className={`${styles.input} ${erros.kmAtual ? styles.inputErro : ""}`}
                placeholder="Ex: 145000"
                value={kmAtual}
                onChange={(e) => setKmAtual(e.target.value)}
              />
              {erros.kmAtual && <span className={styles.mensagemErro}>{erros.kmAtual}</span>}
            </div>

            <div className={styles.grupoInput}>
              <label className={styles.label}>Capacidade de Carga (kg)</label>
              <input
                type="number"
                className={styles.input}
                placeholder="Ex: 2500"
                value={pesoMaximo}
                onChange={(e) => setPesoMaximo(e.target.value)}
              />
            </div>

            <div className={styles.grupoInput}>
              <label className={styles.label}>Situação Operacional</label>
              <select
                className={styles.select}
                value={situacao}
                onChange={(e) => setSituacao(e.target.value)}
              >
                <option value="ATIVO">Ativo na Operação</option>
                <option value="MANUTENCAO">Em Manutenção</option>
                <option value="INATIVO">Inativo / Garagem</option>
                <option value="VENDIDO">Vendido</option>
              </select>
            </div>
          </div>

          <div className={styles.gridDuasColunas}>
            <div className={styles.grupoInput}>
              <label className={styles.label}>
                <User size={14} weight="bold" />
                Motorista Responsável
              </label>
              <select
                className={styles.select}
                value={motoristaResponsavelId}
                onChange={(e) => setMotoristaResponsavelId(e.target.value)}
              >
                <option value="">Sem motorista fixo vinculado</option>
                {motoristas.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nome} ({m.cargo || "Motorista"})
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.grupoInput}>
              <label className={styles.label}>Observações Operacionais</label>
              <textarea
                className={styles.textarea}
                placeholder="Ex: Alocado na rota de Canoinhas / Três Barras..."
                value={observacoes}
                onChange={(e) => setObservacoes(e.target.value)}
              />
            </div>
          </div>

          <footer className={styles.modalRodape}>
            <button type="button" className={styles.botaoCancelar} onClick={aoFechar} disabled={salvando}>
              Cancelar
            </button>
            <button type="submit" className={styles.botaoSalvar} disabled={salvando}>
              <FloppyDisk size={16} weight="bold" />
              {salvando ? "Salvando..." : modoEdicao ? "Salvar Alterações" : "Cadastrar Veículo"}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
