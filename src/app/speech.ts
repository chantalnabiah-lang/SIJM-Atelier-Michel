import { env, pipeline } from "@huggingface/transformers";
env.allowLocalModels = false;
if (env.backends.onnx.wasm) env.backends.onnx.wasm.numThreads = 1;
async function recognizer() {
  return pipeline(
    "automatic-speech-recognition",
    "onnx-community/whisper-tiny",
    { device: "wasm", dtype: "q8" },
  );
}
let model: ReturnType<typeof recognizer> | undefined;
export async function browserTranscript(path: string) {
  const response = await fetch(path);
  if (!response.ok) throw Error("Mémo inaccessible.");
  const ctx = new AudioContext({ sampleRate: 16000 });
  try {
    const audio = await ctx.decodeAudioData(await response.arrayBuffer());
    if (audio.duration > 300)
      throw Error("Limitez chaque mémo à cinq minutes.");
    model ??= recognizer();
    const engine = await model.catch(() => {
      model = undefined;
      throw Error(
        "Modèle vocal indisponible. Vérifiez la connexion ou installez Whisper en local.",
      );
    });
    const result = await engine(audio.getChannelData(0), {
      language: "french",
      task: "transcribe",
      chunk_length_s: 25,
      stride_length_s: 4,
    });
    const text = (Array.isArray(result) ? result[0] : result)?.text.trim();
    if (!text) throw Error("Aucune parole détectée.");
    return text;
  } finally {
    await ctx.close();
  }
}
