// Whisper (openai/whisper-base, 8 bit) with transformers.js, all files from this folder
import { env, pipeline } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js';
const here = new URL('./', import.meta.url).href;
env.allowRemoteModels = false; env.allowLocalModels = true; env.localModelPath = new URL(here).pathname; /* a path, not a full address: with http:// in front the library skips preprocessor_config.json */ env.useBrowserCache = false;
env.backends.onnx.wasm.wasmPaths = { mjs: here + 'ort-wasm-simd-threaded.mjs', wasm: here + 'ort-wasm-simd-threaded.wasm' };
env.backends.onnx.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 2) - 1)) : 1;
let P; const model = () => P ||= pipeline('automatic-speech-recognition', 'whisper-base', { device: 'wasm', dtype: 'q8', progress_callback: d => d.status === 'progress' && postMessage({ p: d.loaded, f: d.file }) }).catch(e => { P = null; throw e; });
onmessage = async ({ data: { id, f } }) => { try { const p = await model(); postMessage({ id, text: f ? (await p(f, { language: 'german', task: 'transcribe', max_new_tokens: 90 })).text : 'ready' }); } catch (e) { postMessage({ id, error: String(e).slice(0, 200) }); } };
