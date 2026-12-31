const CPU_MODEL = "onnx-community/Qwen2.5-0.5B-Instruct";

const CPU_LIBRARY =
    "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1";

function cpuError(message) {
    return Object.assign(new Error(message), {
        userMessage: message
    });
}

// CPU-KI IM HINTERGRUND STARTEN

export async function createCPUEngine(onStatus) {

    let worker = null;
    let requestId = 0;
    let pending = null;

    function stopWorker() {
        if (worker) worker.terminate();
        worker = null;
    }

    function request(action, payload = {}, timeout = 480000) {

        if (pending) {
            return Promise.reject(
                cpuError("Eine CPU-KI-Anfrage läuft bereits.")
            );
        }

        return new Promise((resolve, reject) => {

            const id = ++requestId;

            function finish(error, result) {

                if (pending?.id !== id) return;

                clearTimeout(pending.timer);
                pending = null;

                if (error) reject(error);
                else resolve(result);
            }

            const timer = setTimeout(() => {

                stopWorker();

                finish(cpuError(
                    "Die CPU-KI braucht zu lange. Bitte versuche eine kürzere Anfrage."
                ));

            }, timeout);

            pending = { id, timer, finish };

            try {

                if (!worker) {

                    worker = new Worker(
                        new URL("./ai-cpu.js?v=1", import.meta.url),
                        { type: "module" }
                    );

                    worker.onmessage = ({ data }) => {

                        if (data.type === "status") {

                            onStatus?.(data.message);

                        } else if (pending?.id === data.id) {

                            pending.finish(
                                data.error ? cpuError(data.error) : null,
                                data.result
                            );
                        }
                    };

                    worker.onerror = () => {

                        stopWorker();

                        pending?.finish(cpuError(
                            "Der CPU-Modus konnte nicht gestartet werden. Prüfe den freien Speicher und den Browser."
                        ));
                    };
                }

                worker.postMessage({ id, action, payload });

            } catch (error) {

                stopWorker();

                finish(cpuError(
                    "Der CPU-Modus konnte nicht geöffnet werden."
                ));
            }
        });
    }

    try {

        await request("load");

    } catch (error) {

        stopWorker();
        throw error;

    }

    return {
        chat: {
            completions: {
                create: options =>
                    request("generate", options, 360000)
            }
        }
    };
}

// QWEN OHNE WEBGPU

if (typeof document === "undefined" &&
    typeof self !== "undefined") {

    let generatorPromise = null;

    const report = message => self.postMessage({
        type: "status",
        message
    });

    async function getGenerator() {

        if (!generatorPromise) {

            generatorPromise = (async () => {

                report("CPU-Modus wird vorbereitet …");

                const { pipeline, env } =
                    await import(CPU_LIBRARY);

                env.allowLocalModels = false;

                if (env.backends?.onnx?.wasm) {

                    env.backends.onnx.wasm.numThreads = 1;
                    env.backends.onnx.wasm.proxy = false;

                }

                return pipeline(
                    "text-generation",
                    CPU_MODEL,
                    {
                        device: "wasm",
                        dtype: "q8",

                        progress_callback(info) {

                            if (
                                info.status === "progress" &&
                                Number.isFinite(info.progress)
                            ) {

                                report(
                                    "CPU-Modell wird geladen … " +
                                    Math.round(info.progress) + " %"
                                );

                            }
                        }
                    }
                );

            })().catch(error => {

                generatorPromise = null;

                console.error("Learnique CPU:", error.message);

                throw cpuError(
                    "Das CPU-Modell konnte nicht geladen werden. Prüfe Internet und freien Speicher."
                );

            });
        }

        return generatorPromise;
    }

    function extractJSON(text) {

        const first = text.indexOf("{");
        const last = text.lastIndexOf("}");

        if (first < 0 || last < first) {

            throw cpuError(
                "Die CPU-KI konnte noch kein gültiges Lernmaterial erstellen. Versuche weniger Fragen."
            );

        }

        try {

            return JSON.stringify(
                JSON.parse(text.slice(first, last + 1))
            );

        } catch {

            throw cpuError(
                "Das KI-Ergebnis war unvollständig. Versuche einen kürzeren Lernstoff oder weniger Fragen."
            );

        }
    }

    self.onmessage = async ({ data }) => {

        const { id, action, payload = {} } = data;

        try {

            const generator = await getGenerator();

            if (action === "load") {

                self.postMessage({
                    id,
                    result: true
                });

                return;
            }

            if (action !== "generate") {
                throw cpuError("Unbekannte CPU-Anfrage.");
            }

            report(
                "CPU-KI arbeitet … Das kann etwas länger dauern."
            );

            const messages = payload.messages.map(
                message => ({ ...message })
            );

            const schema = payload.response_format?.schema;

            if (schema) {

                messages[0].content +=
                    "\nAntworte ausschließlich mit einem gültigen JSON-Objekt." +
                    "\nDas JSON muss diesem Schema entsprechen:\n" +
                    schema;

            }

            const output = await generator(messages, {

                max_new_tokens: Math.min(
                    payload.max_tokens || 450,
                    schema ? 900 : 450
                ),

                do_sample: false,
                return_full_text: false

            });

            const generated = output[0]?.generated_text;

            let answer = typeof generated === "string"
                ? generated.trim()
                : generated?.at?.(-1)?.content?.trim();

            if (!answer) {
                throw cpuError(
                    "Die CPU-KI hat keine Antwort erzeugt."
                );
            }

            if (schema) {
                answer = extractJSON(answer);
            }

            self.postMessage({
                id,
                result: {
                    choices: [{
                        message: {
                            content: answer
                        },
                        finish_reason: "stop"
                    }]
                }
            });

        } catch (error) {

            self.postMessage({
                id,
                error: error.userMessage ||
                    "CPU-KI-Fehler. Bitte versuche eine kürzere Anfrage."
            });

        }
    };
}