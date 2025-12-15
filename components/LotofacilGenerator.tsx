"use client";

import { useCallback, useMemo, useState } from "react";
import { ClipboardDocumentIcon, PlayIcon } from "@heroicons/react/24/outline";
import { ShieldCheckIcon } from "@heroicons/react/24/solid";
import classNames from "classnames";
import {
  FECHAMENTOS,
  TODOS_NUMEROS,
  aplicarFiltros,
  analisarJogo,
  formatarJogo,
  gerarDesdobramento,
  gerarJogosFechamento,
  parseDezenasInput,
  type Filtros,
  type Numero
} from "@/lib/lotofacil";

type NumeroEstadoUI = "none" | "variavel" | "fixo" | "excluido";

function criarEstadoVazio() {
  return TODOS_NUMEROS.reduce<Record<Numero, NumeroEstadoUI>>((acc, numero) => {
    acc[numero] = "none";
    return acc;
  }, {});
}

function ordenar(numeros: Numero[]): Numero[] {
  const unicos: Numero[] = [];
  numeros.forEach((numero) => {
    if (!unicos.includes(numero)) {
      unicos.push(numero);
    }
  });
  return unicos.sort((a, b) => a - b);
}

function formatarLinhasOuColunas(valores: number[]): string {
  return valores.join("-");
}

function buildFiltros({
  somaMin,
  somaMax,
  paresMin,
  paresMax,
  primosMin,
  primosMax,
  maxConsecutivos,
  maxPorLinha,
  maxPorColuna,
  ultimoResultado,
  maxRepetidosUltimo
}: {
  somaMin: number;
  somaMax: number;
  paresMin: number;
  paresMax: number;
  primosMin: number;
  primosMax: number;
  maxConsecutivos: number;
  maxPorLinha: number;
  maxPorColuna: number;
  ultimoResultado: Numero[];
  maxRepetidosUltimo: number;
}): Filtros {
  const filtros: Filtros = {
    soma: { minimo: somaMin, maximo: somaMax },
    pares: { minimo: paresMin, maximo: paresMax },
    primos: { minimo: primosMin, maximo: primosMax },
    consecutivos: { maximoSequencia: maxConsecutivos },
    linhas: { maximoPorLinha: maxPorLinha },
    colunas: { maximoPorColuna: maxPorColuna }
  };

  if (ultimoResultado.length > 0) {
    filtros.repetidosUltimo = {
      dezenasUltimo: ultimoResultado,
      maximo: maxRepetidosUltimo
    };
  }

  return filtros;
}

export default function LotofacilGenerator() {
  const [estadoNumeros, setEstadoNumeros] =
    useState<Record<Numero, NumeroEstadoUI>>(() => criarEstadoVazio());
  const [fechamentoSelecionado, setFechamentoSelecionado] = useState<string>(
    FECHAMENTOS[0]?.id ?? ""
  );
  const [quantidadeJogos, setQuantidadeJogos] = useState<number>(32);
  const [tamanhoAposta, setTamanhoAposta] = useState<number>(15);

  const [somaMin, setSomaMin] = useState<number>(180);
  const [somaMax, setSomaMax] = useState<number>(220);
  const [paresMin, setParesMin] = useState<number>(6);
  const [paresMax, setParesMax] = useState<number>(9);
  const [primosMin, setPrimosMin] = useState<number>(3);
  const [primosMax, setPrimosMax] = useState<number>(7);
  const [maxConsecutivos, setMaxConsecutivos] = useState<number>(3);
  const [maxPorLinha, setMaxPorLinha] = useState<number>(4);
  const [maxPorColuna, setMaxPorColuna] = useState<number>(4);
  const [ultimoResultadoTexto, setUltimoResultadoTexto] = useState<string>("");
  const [maxRepetidosUltimo, setMaxRepetidosUltimo] = useState<number>(9);

  const [jogosGerados, setJogosGerados] = useState<Numero[][]>([]);
  const [feedback, setFeedback] = useState<{ tipo: "ok" | "erro" | "info"; mensagem: string } | null>(
    null
  );
  const [copiando, setCopiando] = useState<boolean>(false);
  const [gerando, setGerando] = useState<boolean>(false);

  const ultimoResultado = useMemo(
    () => ordenar(parseDezenasInput(ultimoResultadoTexto)),
    [ultimoResultadoTexto]
  );

  const numerosVariaveis = useMemo(
    () =>
      ordenar(
        TODOS_NUMEROS.filter((numero) => estadoNumeros[numero] === "variavel")
      ),
    [estadoNumeros]
  );
  const numerosFixos = useMemo(
    () => ordenar(TODOS_NUMEROS.filter((numero) => estadoNumeros[numero] === "fixo")),
    [estadoNumeros]
  );
  const numerosExcluidos = useMemo(
    () => ordenar(TODOS_NUMEROS.filter((numero) => estadoNumeros[numero] === "excluido")),
    [estadoNumeros]
  );

  const numerosBase = useMemo(
    () => ordenar([...numerosFixos, ...numerosVariaveis]),
    [numerosFixos, numerosVariaveis]
  );

  const filtros = useMemo(
    () =>
      buildFiltros({
        somaMin,
        somaMax,
        paresMin,
        paresMax,
        primosMin,
        primosMax,
        maxConsecutivos,
        maxPorLinha,
        maxPorColuna,
        ultimoResultado,
        maxRepetidosUltimo
      }),
    [
      somaMin,
      somaMax,
      paresMin,
      paresMax,
      primosMin,
      primosMax,
      maxConsecutivos,
      maxPorLinha,
      maxPorColuna,
      ultimoResultado,
      maxRepetidosUltimo
    ]
  );

  const fecharFeedback = useCallback(() => {
    setFeedback(null);
  }, []);

  const atualizarEstadoNumero = useCallback((numero: Numero) => {
    setEstadoNumeros((estadoAnterior) => {
      const ordem: NumeroEstadoUI[] = ["none", "variavel", "fixo", "excluido"];
      const estadoAtual = estadoAnterior[numero];
      const proximoEstado = ordem[(ordem.indexOf(estadoAtual) + 1) % ordem.length];
      return {
        ...estadoAnterior,
        [numero]: proximoEstado
      };
    });
  }, []);

  const limparSelecoes = useCallback(() => {
    setEstadoNumeros(criarEstadoVazio());
    setJogosGerados([]);
    setFeedback({
      tipo: "info",
      mensagem: "Todas as marcacoes foram limpas. Configuracao reiniciada."
    });
  }, []);

  const handleGerarFechamento = useCallback(async () => {
    try {
      setGerando(true);
      setJogosGerados([]);
      const configuracao = FECHAMENTOS.find((item) => item.id === fechamentoSelecionado);
      if (!configuracao) {
        throw new Error("Selecione um fechamento valido.");
      }

      if (numerosBase.length !== configuracao.tamanhoBase) {
        throw new Error(
          `Fechamento selecionado exige ${configuracao.tamanhoBase} dezenas marcadas como base (fixas + variaveis).`
        );
      }

      const jogos = gerarJogosFechamento({
        fechamentoId: configuracao.id,
        numerosBase,
        numerosFixos
      });

      const filtrados = aplicarFiltros(jogos, filtros);

      setJogosGerados(filtrados);
      setFeedback({
        tipo: "ok",
        mensagem: `Fechamento gerou ${jogos.length} jogos, ${filtrados.length} apos filtros.`
      });
    } catch (erro) {
      setFeedback({
        tipo: "erro",
        mensagem: erro instanceof Error ? erro.message : "Erro ao gerar fechamento."
      });
    } finally {
      setGerando(false);
    }
  }, [fechamentoSelecionado, filtros, numerosBase, numerosFixos]);

  const handleGerarDesdobramento = useCallback(async () => {
    try {
      setGerando(true);
      setJogosGerados([]);

      if (numerosVariaveis.length === 0 && numerosFixos.length === 0) {
        throw new Error("Marque dezenas como variaveis e/ou fixas para gerar apostas.");
      }

      const jogos = gerarDesdobramento({
        numerosVariaveis,
        numerosFixos,
        filtros,
        quantidadeJogos,
        tamanhoAposta,
        evitarDuplicados: true
      });

      setJogosGerados(jogos);
      setFeedback({
        tipo: jogos.length > 0 ? "ok" : "info",
        mensagem:
          jogos.length > 0
            ? `Gerados ${jogos.length} jogos dentro dos filtros aplicados.`
            : "Nenhum jogo respeitou os filtros configurados. Ajuste as restricoes ou amplie a base."
      });
    } catch (erro) {
      setFeedback({
        tipo: "erro",
        mensagem: erro instanceof Error ? erro.message : "Erro ao gerar os desdobramentos."
      });
    } finally {
      setGerando(false);
    }
  }, [numerosVariaveis, numerosFixos, filtros, quantidadeJogos, tamanhoAposta]);

  const copiarParaAreaDeTransferencia = useCallback(async () => {
    if (jogosGerados.length === 0) {
      setFeedback({
        tipo: "info",
        mensagem: "Nada para copiar. Gere jogos primeiro."
      });
      return;
    }

    try {
      setCopiando(true);
      const texto = jogosGerados.map((jogo, indice) => `${indice + 1}. ${formatarJogo(jogo)}`).join(
        "\n"
      );
      await navigator.clipboard.writeText(texto);
      setFeedback({
        tipo: "ok",
        mensagem: "Jogos copiados para a area de transferencia."
      });
    } catch (erro) {
      setFeedback({
        tipo: "erro",
        mensagem:
          erro instanceof Error
            ? `Falha ao copiar: ${erro.message}`
            : "Falha ao copiar para a area de transferencia."
      });
    } finally {
      setCopiando(false);
    }
  }, [jogosGerados]);

  const estatisticas = useMemo(() => {
    if (jogosGerados.length === 0) {
      return null;
    }

    const stats = jogosGerados.map((jogo) => analisarJogo(jogo));
    const total = jogosGerados.length;
    const somaMedia = Math.round(stats.reduce((acc, item) => acc + item.soma, 0) / total);
    const paresMedia = Math.round(
      stats.reduce((acc, item) => acc + item.pares, 0) / total
    );
    const primosMedia = Math.round(
      stats.reduce((acc, item) => acc + item.primos, 0) / total
    );

    return {
      total,
      somaMedia,
      paresMedia,
      primosMedia
    };
  }, [jogosGerados]);

  return (
    <section className="flex flex-col gap-8">
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6 shadow-lg shadow-slate-950/40">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <h2 className="text-xl font-semibold text-slate-100">Configuracao de dezenas</h2>
            <p className="text-sm text-slate-400">
              Clique para alternar entre os estados: variavel (verde), fixa (ambar) e excluida (cinza).
              Monte sua base antes de aplicar fechamentos ou desdobramentos.
            </p>
          </div>
          <div className="grid grid-cols-5 gap-2 sm:grid-cols-10 sm:gap-3">
            {TODOS_NUMEROS.map((numero) => {
              const estado = estadoNumeros[numero];
              const classes = classNames(
                "flex h-12 items-center justify-center rounded-lg border text-lg font-medium transition focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-slate-950",
                {
                  "border-emerald-500/40 bg-emerald-600/70 text-white": estado === "variavel",
                  "border-amber-500/40 bg-amber-500/80 text-slate-900": estado === "fixo",
                  "border-slate-800 bg-slate-800/60 text-slate-500": estado === "excluido",
                  "border-slate-700/70 bg-slate-800/30 text-slate-300": estado === "none"
                }
              );

              return (
                <button
                  key={numero}
                  type="button"
                  className={classes}
                  onClick={() => atualizarEstadoNumero(numero)}
                >
                  {numero.toString().padStart(2, "0")}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
            <span className="flex items-center gap-2">
              <span className="h-4 w-4 rounded bg-emerald-500/80" /> Variavel
            </span>
            <span className="flex items-center gap-2">
              <span className="h-4 w-4 rounded bg-amber-400/90" /> Fixa
            </span>
            <span className="flex items-center gap-2">
              <span className="h-4 w-4 rounded bg-slate-700" /> Excluida
            </span>
            <button
              type="button"
              className="ml-auto rounded-md border border-slate-700 px-3 py-1 text-slate-300 transition hover:border-slate-500 hover:text-white"
              onClick={limparSelecoes}
            >
              Limpar tudo
            </button>
          </div>
          <div className="grid gap-4 rounded-lg border border-slate-800/80 bg-slate-950/50 p-4 sm:grid-cols-3">
            <div>
              <p className="text-sm font-semibold text-slate-200">Fixas</p>
              <p className="mt-1 text-sm text-slate-400">
                {numerosFixos.length > 0 ? numerosFixos.join(", ") : "Nenhuma fixada"}
              </p>
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-200">Variaveis</p>
              <p className="mt-1 text-sm text-slate-400">
                {numerosVariaveis.length > 0
                  ? numerosVariaveis.join(", ")
                  : "Selecione dezenas variaveis"}
              </p>
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-200">Excluidas</p>
              <p className="mt-1 text-sm text-slate-400">
                {numerosExcluidos.length > 0 ? numerosExcluidos.join(", ") : "Nenhuma exclusao"}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[2fr,3fr]">
        <div className="flex flex-col gap-6">
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6">
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2 text-slate-200">
                <ShieldCheckIcon className="h-5 w-5 text-emerald-400" />
                <h3 className="text-lg font-semibold">Fechamentos garantidos</h3>
              </div>
              <p className="text-sm text-slate-400">
                Escolha um fechamento matematico. A quantidade de dezenas marcadas (fixas +
                variaveis) deve coincidir com o tamanho exigido.
              </p>
              <div className="flex flex-col gap-4">
                {FECHAMENTOS.map((fechamento) => {
                  const selecionado = fechamento.id === fechamentoSelecionado;
                  return (
                    <button
                      key={fechamento.id}
                      type="button"
                      className={classNames(
                        "rounded-lg border p-4 text-left transition focus:outline-none focus:ring-2 focus:ring-primary",
                        selecionado
                          ? "border-primary bg-primary/20"
                          : "border-slate-800/80 bg-slate-950/40 hover:border-slate-700 hover:bg-slate-900/30"
                      )}
                      onClick={() => setFechamentoSelecionado(fechamento.id)}
                    >
                      <div className="flex flex-col gap-2">
                        <div className="flex flex-wrap items-center gap-3 text-sm">
                          <span className="rounded-full bg-emerald-500/20 px-2 py-1 text-emerald-200">
                            {fechamento.titulo}
                          </span>
                          <span className="rounded-full bg-slate-800 px-2 py-1 text-slate-300">
                            {fechamento.maxJogos} jogos max.
                          </span>
                        </div>
                        <p className="text-sm text-slate-300">{fechamento.descricao}</p>
                        <p className="text-xs text-emerald-400">{fechamento.garantia}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                disabled={gerando}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-lg shadow-primary/30 transition hover:bg-primary-foreground disabled:cursor-not-allowed disabled:opacity-60"
                onClick={handleGerarFechamento}
              >
                <PlayIcon className="h-5 w-5" />
                Aplicar fechamento
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6">
            <div className="flex flex-col gap-4">
              <h3 className="text-lg font-semibold text-slate-200">Configurar filtros</h3>
              <div className="grid gap-4">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <label className="flex flex-col gap-1 text-slate-300">
                    Soma minima
                    <input
                      type="number"
                      min={150}
                      max={350}
                      value={somaMin}
                      onChange={(evento) => setSomaMin(Number(evento.target.value))}
                      className="rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-slate-100 focus:border-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-slate-300">
                    Soma maxima
                    <input
                      type="number"
                      min={150}
                      max={360}
                      value={somaMax}
                      onChange={(evento) => setSomaMax(Number(evento.target.value))}
                      className="rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-slate-100 focus:border-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-slate-300">
                    Minimo de pares
                    <input
                      type="number"
                      min={0}
                      max={15}
                      value={paresMin}
                      onChange={(evento) => setParesMin(Number(evento.target.value))}
                      className="rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-slate-100 focus:border-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-slate-300">
                    Maximo de pares
                    <input
                      type="number"
                      min={0}
                      max={15}
                      value={paresMax}
                      onChange={(evento) => setParesMax(Number(evento.target.value))}
                      className="rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-slate-100 focus:border-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-slate-300">
                    Minimo de primos
                    <input
                      type="number"
                      min={0}
                      max={15}
                      value={primosMin}
                      onChange={(evento) => setPrimosMin(Number(evento.target.value))}
                      className="rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-slate-100 focus:border-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-slate-300">
                    Maximo de primos
                    <input
                      type="number"
                      min={0}
                      max={15}
                      value={primosMax}
                      onChange={(evento) => setPrimosMax(Number(evento.target.value))}
                      className="rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-slate-100 focus:border-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-slate-300">
                    Sequencia max.
                    <input
                      type="number"
                      min={2}
                      max={15}
                      value={maxConsecutivos}
                      onChange={(evento) => setMaxConsecutivos(Number(evento.target.value))}
                      className="rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-slate-100 focus:border-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-slate-300">
                    Max. por linha
                    <input
                      type="number"
                      min={3}
                      max={5}
                      value={maxPorLinha}
                      onChange={(evento) => setMaxPorLinha(Number(evento.target.value))}
                      className="rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-slate-100 focus:border-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-slate-300">
                    Max. por coluna
                    <input
                      type="number"
                      min={3}
                      max={5}
                      value={maxPorColuna}
                      onChange={(evento) => setMaxPorColuna(Number(evento.target.value))}
                      className="rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-slate-100 focus:border-primary focus:outline-none"
                    />
                  </label>
                </div>
                <div className="flex flex-col gap-2 text-sm">
                  <label className="flex flex-col gap-1 text-slate-300">
                    Resultado anterior (para limitar repeticao)
                    <textarea
                      value={ultimoResultadoTexto}
                      onChange={(evento) => setUltimoResultadoTexto(evento.target.value)}
                      placeholder="Ex.: 01 03 05 06 08 09 10 13 14 16 17 18 20 23 25"
                      className="min-h-[72px] rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 focus:border-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-2 text-slate-300">
                    Maximo de dezenas repetidas
                    <input
                      type="number"
                      min={0}
                      max={15}
                      value={maxRepetidosUltimo}
                      onChange={(evento) => setMaxRepetidosUltimo(Number(evento.target.value))}
                      className="w-20 rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-slate-100 focus:border-primary focus:outline-none"
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6">
            <div className="flex flex-col gap-4">
              <h3 className="text-lg font-semibold text-slate-200">Desdobramentos inteligentes</h3>
              <p className="text-sm text-slate-400">
                Gere combinacoes controlando a quantidade de apostas e mantendo as dezenas fixas em
                todas as linhas.
              </p>
              <div className="grid gap-4 text-sm sm:grid-cols-2">
                <label className="flex flex-col gap-1 text-slate-300">
                  Tamanho da aposta
                  <input
                    type="number"
                    min={15}
                    max={20}
                    value={tamanhoAposta}
                    onChange={(evento) => setTamanhoAposta(Number(evento.target.value))}
                    className="rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-slate-100 focus:border-primary focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1 text-slate-300">
                  Quantidade desejada
                  <input
                    type="number"
                    min={1}
                    max={2000}
                    value={quantidadeJogos}
                    onChange={(evento) => setQuantidadeJogos(Number(evento.target.value))}
                    className="rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-slate-100 focus:border-primary focus:outline-none"
                  />
                </label>
              </div>
              <button
                type="button"
                disabled={gerando}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-500/60 bg-emerald-500/20 px-4 py-2.5 text-sm font-semibold text-emerald-100 transition hover:bg-emerald-500/30 disabled:cursor-not-allowed disabled:opacity-60"
                onClick={handleGerarDesdobramento}
              >
                <PlayIcon className="h-5 w-5" />
                Gerar desdobramento
              </button>
            </div>
          </div>

          {feedback && (
            <div
              className={classNames(
                "rounded-lg border px-4 py-3 text-sm transition",
                feedback.tipo === "ok" && "border-emerald-600/50 bg-emerald-500/10 text-emerald-100",
                feedback.tipo === "erro" && "border-rose-600/50 bg-rose-500/10 text-rose-100",
                feedback.tipo === "info" && "border-slate-600/50 bg-slate-800/60 text-slate-200"
              )}
            >
              <div className="flex items-start gap-3">
                <span className="flex-1">{feedback.mensagem}</span>
                <button
                  type="button"
                  className="text-xs text-slate-400 hover:text-slate-200"
                  onClick={fecharFeedback}
                >
                  Fechar
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-6 shadow-inner shadow-slate-950/50">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="text-lg font-semibold text-slate-100">Jogos gerados</h3>
            <span className="rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-300">
              {jogosGerados.length} linhas
            </span>
            <div className="ml-auto flex gap-2">
              <button
                type="button"
                onClick={copiarParaAreaDeTransferencia}
                disabled={copiando || jogosGerados.length === 0}
                className="inline-flex items-center gap-2 rounded-md border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-slate-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                <ClipboardDocumentIcon className="h-4 w-4" />
                Copiar lista
              </button>
            </div>
          </div>

          {estatisticas && (
            <div className="flex flex-wrap gap-4 rounded-lg border border-slate-800/80 bg-slate-900/60 p-4 text-sm">
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">Total</p>
                <p className="text-base font-semibold text-slate-200">{estatisticas.total}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">Soma media</p>
                <p className="text-base font-semibold text-slate-200">{estatisticas.somaMedia}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">Pares medios</p>
                <p className="text-base font-semibold text-slate-200">{estatisticas.paresMedia}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">Primos medios</p>
                <p className="text-base font-semibold text-slate-200">{estatisticas.primosMedia}</p>
              </div>
            </div>
          )}

          <div className="overflow-hidden rounded-lg border border-slate-800">
            <table className="min-w-full divide-y divide-slate-800 text-sm">
              <thead className="bg-slate-900/70 text-xs uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="px-4 py-3 text-left">#</th>
                  <th className="px-4 py-3 text-left">Jogo</th>
                  <th className="px-4 py-3 text-left">Soma</th>
                  <th className="px-4 py-3 text-left">Pares</th>
                  <th className="px-4 py-3 text-left">Primos</th>
                  <th className="px-4 py-3 text-left">Sequencia max.</th>
                  <th className="px-4 py-3 text-left">Linhas</th>
                  <th className="px-4 py-3 text-left">Colunas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 bg-slate-950/40 text-slate-200">
                {jogosGerados.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-6 text-center text-slate-500">
                      Nenhum jogo gerado ainda. Configure dezenas, filtros e clique em gerar.
                    </td>
                  </tr>
                )}
                {jogosGerados.map((jogo, indice) => {
                  const analise = analisarJogo(jogo);
                  return (
                    <tr key={jogo.join("-")} className="hover:bg-slate-900/60">
                      <td className="px-4 py-2 text-xs text-slate-400">{indice + 1}</td>
                      <td className="px-4 py-2 font-mono text-sm">{formatarJogo(jogo)}</td>
                      <td className="px-4 py-2">{analise.soma}</td>
                      <td className="px-4 py-2">{analise.pares}</td>
                      <td className="px-4 py-2">{analise.primos}</td>
                      <td className="px-4 py-2">{analise.consecutivos}</td>
                      <td className="px-4 py-2">{formatarLinhasOuColunas(analise.linhas)}</td>
                      <td className="px-4 py-2">{formatarLinhasOuColunas(analise.colunas)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
