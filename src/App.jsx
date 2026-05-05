import { useState } from "react";
import * as pdfjsLib from "pdfjs-dist";
import pdfWorker from "pdfjs-dist/build/pdf.worker.mjs?url";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

export default function App() {
  const [briefing, setBriefing] = useState("");
  const [cv, setCv] = useState("");
  const [notas, setNotas] = useState("");
  const [modeloBriefing, setModeloBriefing] = useState("");
  const [resultado, setResultado] = useState("");
  const [loading, setLoading] = useState(false);
  const [nomeArquivo, setNomeArquivo] = useState("");

  async function lerPDF(file) {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

    let texto = "";

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();

      const pageText = content.items.map((item) => item.str).join(" ");
      texto += pageText + "\n";
    }

    return texto;
  }

  async function analisar() {
    if (!briefing || !cv || !notas) {
      alert("Preencha briefing, CV e observações.");
      return;
    }

    setLoading(true);
    setResultado("");

    try {
      const prompt = `
Você é um especialista em Recrutamento e Seleção.

Seu papel é ajudar uma recrutadora iniciante a validar se vale a pena enviar um candidato ao cliente.

A recrutadora já acredita que o candidato tem fit com a vaga.
Sua função é revisar essa percepção, apontar riscos e gerar um briefing padronizado.

BRIEFING DA VAGA:
${briefing}

CV DO CANDIDATO:
${cv}

OBSERVAÇÕES DA ENTREVISTA:
${notas}

MODELO DE BRIEFING DO CLIENTE:
${modeloBriefing || "Gere um briefing profissional, claro e objetivo."}

Responda exatamente neste formato:

## VEREDITO
Escolha uma opção:
- Recomendado enviar
- Enviar com ressalvas
- Não recomendado enviar ainda

Explique em 2 a 4 linhas.

## ADERÊNCIA À VAGA
Dê uma nota de 0 a 10 e explique o motivo.

## PONTOS FORTES
Liste os principais pontos positivos.

## PONTOS DE ATENÇÃO
Liste riscos, dúvidas ou lacunas.

## PERGUNTAS PARA VALIDAR ANTES DO ENVIO
Liste perguntas objetivas.

## BRIEFING PADRONIZADO PARA O CLIENTE
Gere um texto profissional pronto para copiar e enviar ao cliente junto com o CV.
`;

      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${import.meta.env.VITE_OPENROUTER_API_KEY}`,
          "Content-Type": "application/json",
          "HTTP-Referer": window.location.origin,
          "X-Title": "Validador IA de Candidatos",
        },
        body: JSON.stringify({
          model: "openrouter/auto",
          messages: [
            {
              role: "user",
              content: prompt,
            },
          ],
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.error?.message || "Erro desconhecido na OpenRouter");
      }

      const text = data?.choices?.[0]?.message?.content;

      if (!text) {
        throw new Error("A IA não retornou texto.");
      }

      setResultado(text);
    } catch (err) {
      console.error("ERRO COMPLETO DA IA:", err);

      setResultado(`ERRO AO CONECTAR COM A IA:

${err?.message || "Erro desconhecido"}

Possíveis causas:
- chave OpenRouter inválida
- modelo gratuito indisponível no momento
- limite gratuito atingido
- .env não carregado`);
    } finally {
      setLoading(false);
    }
  }

  function copiarResultado() {
    if (!resultado) return;
    navigator.clipboard.writeText(resultado);
    alert("Resultado copiado!");
  }

  return (
    <div className="min-h-screen bg-[#050019] text-white">
      <header className="border-b border-white/10 px-8 py-6">
        <h1 className="text-3xl font-bold">Validador IA de Candidatos</h1>
        <p className="mt-2 text-white/60">
          Segunda opinião para recrutadoras antes de enviar candidatos ao cliente.
        </p>
      </header>

      <main className="grid gap-6 p-6 lg:grid-cols-2">
        <section className="flex flex-col gap-5">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <h2 className="mb-2 text-lg font-semibold">Briefing da vaga</h2>
            <textarea
              value={briefing}
              onChange={(e) => setBriefing(e.target.value)}
              placeholder="Cole aqui o briefing da vaga..."
              className="h-36 w-full resize-none rounded-xl bg-black/30 p-3 text-white outline-none placeholder:text-white/40"
            />
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <h2 className="mb-2 text-lg font-semibold">CV do candidato</h2>

            <input
              type="file"
              accept="application/pdf"
              onChange={async (e) => {
                const file = e.target.files[0];
                if (!file) return;

                setNomeArquivo(file.name);
                const texto = await lerPDF(file);
                setCv(texto);
              }}
              className="w-full rounded-xl border border-white/10 bg-black/30 p-3 text-sm text-white"
            />

            {nomeArquivo && (
              <p className="mt-3 text-sm text-white/60">
                PDF carregado: {nomeArquivo}
              </p>
            )}

            {cv && (
              <p className="mt-2 text-sm text-green-400">
                Texto do currículo extraído com sucesso.
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <h2 className="mb-2 text-lg font-semibold">Observações da entrevista</h2>
            <textarea
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              placeholder="Cole aqui percepções da entrevista..."
              className="h-28 w-full resize-none rounded-xl bg-black/30 p-3 text-white outline-none placeholder:text-white/40"
            />
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <h2 className="mb-2 text-lg font-semibold">
              Modelo de briefing para o cliente
            </h2>
            <textarea
              value={modeloBriefing}
              onChange={(e) => setModeloBriefing(e.target.value)}
              placeholder="Opcional: cole aqui o modelo padrão."
              className="h-28 w-full resize-none rounded-xl bg-black/30 p-3 text-white outline-none placeholder:text-white/40"
            />
          </div>

          <button
            onClick={analisar}
            disabled={loading}
            className="rounded-xl bg-blue-500 py-3 font-semibold transition hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Analisando..." : "Analisar candidato"}
          </button>
        </section>

        <section className="rounded-2xl border border-white/10 bg-white/5 p-6">
          <div className="mb-5 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-semibold">Resultado da análise</h2>
              <p className="text-sm text-white/60">
                A resposta da IA aparecerá aqui.
              </p>
            </div>

            {resultado && (
              <button
                onClick={copiarResultado}
                className="rounded-full bg-blue-500 px-4 py-2 text-sm hover:bg-blue-400"
              >
                Copiar tudo
              </button>
            )}
          </div>

          {!resultado ? (
            <div className="flex min-h-[500px] items-center justify-center rounded-2xl border border-dashed border-white/20 text-center text-white/50">
              Preencha os dados e clique em analisar.
            </div>
          ) : (
            <div className="whitespace-pre-wrap rounded-2xl bg-black/30 p-5 leading-relaxed text-white/85">
              {resultado}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}