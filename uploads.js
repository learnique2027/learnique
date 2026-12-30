const MAX_BYTES = 10 * 1024 * 1024;
const MAX_TEXT = 60000;
const CHUNK_SIZE = 2000;

const PDF_BASE =
    "https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/legacy/build/";

const MAMMOTH_URL =
    "https://cdn.jsdelivr.net/npm/mammoth@1.13.1/mammoth.browser.min.js";

const OCR_URL =
    "https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/tesseract.min.js";

const scripts = new Map();

// DATEIBIBLIOTHEKEN LADEN

function loadScript(url, name) {

    if (window[name]) {
        return Promise.resolve(window[name]);
    }

    if (scripts.has(url)) {
        return scripts.get(url);
    }

    const promise = new Promise((resolve, reject) => {

        const script = document.createElement("script");

        script.src = url;
        script.async = true;

        script.onload = () => {

            if (window[name]) {

                resolve(window[name]);

            } else {

                reject(
                    new Error("Dateibibliothek nicht verfügbar.")
                );

            }

        };

        script.onerror = () => {

            script.remove();

            reject(
                new Error("Dateibibliothek konnte nicht geladen werden.")
            );

        };

        document.head.append(script);

    }).catch(error => {

        scripts.delete(url);

        throw error;

    });

    scripts.set(url, promise);

    return promise;

}

// TEXT BEREINIGEN

function cleanText(value) {

    return value

        .replace(/\u0000/g, "")

        .replace(/\r\n?/g, "\n")

        .replace(/[\t ]+/g, " ")

        .replace(/\n{3,}/g, "\n\n")

        .trim();

}

// LANGE TEXTE IN ABSCHNITTE TEILEN

function splitText(value) {

    const chunks = [];

    let remaining = value.trim();

    while (remaining.length > CHUNK_SIZE) {

        let cut = remaining.lastIndexOf("\n", CHUNK_SIZE);

        if (cut < 900) {

            cut = remaining.lastIndexOf(" ", CHUNK_SIZE);

        }

        if (cut < 900) {

            cut = CHUNK_SIZE;

        }

        chunks.push(remaining.slice(0, cut).trim());

        remaining = remaining.slice(cut).trim();

    }

    if (remaining) {

        chunks.push(remaining);

    }

    return chunks;

}

// PDF LESEN

async function readPDF(file, progress) {

    progress("PDF wird vorbereitet …");

    const pdfjs = await import(PDF_BASE + "pdf.mjs");

    pdfjs.GlobalWorkerOptions.workerSrc =
        PDF_BASE + "pdf.worker.mjs";

    const task = pdfjs.getDocument({

        data: new Uint8Array(await file.arrayBuffer()),

        isEvalSupported: false

    });

    try {

        const pdf = await task.promise;

        if (pdf.numPages > 30) {

            throw new Error(
                "Bitte teile die PDF-Datei in Abschnitte mit maximal 30 Seiten."
            );

        }

        const pages = [];

        for (let i = 1; i <= pdf.numPages; i++) {

            progress(

                "PDF: Seite " + i + " von " + pdf.numPages,

                i / pdf.numPages

            );

            const page = await pdf.getPage(i);

            const data = await page.getTextContent();

            const text = data.items.map(item =>

                typeof item.str === "string"

                    ? item.str + (item.hasEOL ? "\n" : " ")

                    : ""

            ).join("");

            pages.push(text);

            page.cleanup();

        }

        const text = pages.join("\n\n");

        if (!text.trim()) {

            throw new Error(
                "Dieses PDF enthält keinen erkennbaren Text. Lade bei einem Scan einzelne Seiten als Bild hoch."
            );

        }

        return text;

    } finally {

        await task.destroy();

    }

}

// WORD-DOKUMENT LESEN

async function readWord(file, progress) {

    progress("Word-Dokument wird gelesen …");

    const mammoth = await loadScript(

        MAMMOTH_URL,

        "mammoth"

    );

    const result = await mammoth.extractRawText({

        arrayBuffer: await file.arrayBuffer()

    });

    return result.value;

}

// TEXT AUF BILDERN ERKENNEN

async function readImage(file, progress) {

    progress("Texterkennung wird vorbereitet …");

    const tesseract = await loadScript(

        OCR_URL,

        "Tesseract"

    );

    const bitmap = await createImageBitmap(file);

    const canvas = document.createElement("canvas");

    try {

        const scale = Math.min(

            1,

            2400 / Math.max(bitmap.width, bitmap.height)

        );

        canvas.width = Math.max(

            1,

            Math.round(bitmap.width * scale)

        );

        canvas.height = Math.max(

            1,

            Math.round(bitmap.height * scale)

        );

        const context = canvas.getContext("2d");

        if (!context) {

            throw new Error(
                "Bild konnte nicht vorbereitet werden."
            );

        }

        context.fillStyle = "#ffffff";

        context.fillRect(

            0,

            0,

            canvas.width,

            canvas.height

        );

        context.drawImage(

            bitmap,

            0,

            0,

            canvas.width,

            canvas.height

        );

    } finally {

        bitmap.close();

    }

    let worker;

    try {

        worker = await tesseract.createWorker(

            ["deu", "eng"],

            1,

            {

                logger(report) {

                    if (report.status === "recognizing text") {

                        progress(

                            "Schrift wird erkannt …",

                            report.progress

                        );

                    } else {

                        progress(
                            "Texterkennung wird geladen …"
                        );

                    }

                }

            }

        );

        const result = await worker.recognize(canvas);

        return result.data.text;

    } finally {

        if (worker) {

            await worker.terminate();

        }

        canvas.width = 1;

        canvas.height = 1;

    }

}

// DATEITYP ÜBERPRÜFEN

async function readFile(file, progress) {

    if (!file || !file.size) {

        throw new Error("Die Datei ist leer.");

    }

    if (file.size > MAX_BYTES) {

        throw new Error(
            "Die Datei darf höchstens 10 MB groß sein."
        );

    }

    const extension = file.name
        .split(".")
        .pop()
        .toLowerCase();

    let result;

    if (extension === "txt") {

        result = await file.text();

    } else if (extension === "pdf") {

        result = await readPDF(file, progress);

    } else if (extension === "docx") {

        result = await readWord(file, progress);

    } else if (

        ["png", "jpg", "jpeg", "webp"].includes(extension)

    ) {

        result = await readImage(file, progress);

    } else {

        throw new Error(

            "Bitte wähle eine PDF-, DOCX-, TXT-, JPG-, PNG- oder WEBP-Datei."

        );

    }

    const text = cleanText(result || "");

    if (!text) {

        throw new Error(
            "Es konnte kein Text erkannt werden."
        );

    }

    if (text.length > MAX_TEXT) {

        throw new Error(

            "Das Dokument ist zu lang. Bitte teile es in kleinere Dokumente."

        );

    }

    return splitText(text);

}

// UPLOAD-OBERFLÄCHE

export function mountUploader(parent, onUse) {

    if (!document.getElementById("lqUploadsStyles")) {

        const style = document.createElement("link");

        style.id = "lqUploadsStyles";

        style.rel = "stylesheet";

        style.href = new URL(

            "./uploads.css",

            import.meta.url

        ).href;

        document.head.append(style);

    }

    function el(tag, cls, text) {

        const node = document.createElement(tag);

        if (cls) node.className = cls;

        if (text !== undefined) node.textContent = text;

        return node;

    }

    function button(label, cls, fn) {

        const node = el("button", cls, label);

        node.type = "button";

        node.addEventListener("click", fn);

        return node;

    }

    const box = el("section", "lq-upload-box");

    const icon = el("span", "lq-upload-icon", "↥");

    icon.setAttribute("aria-hidden", "true");

    const input = el("input", "lq-upload-input");

    input.type = "file";

    input.accept = ".pdf,.docx,.txt,.jpg,.jpeg,.png,.webp";

    input.hidden = true;

    const choose = button(

        "Datei auswählen",

        "lq-upload-button",

        () => input.click()

    );

    const fileInfo = el("div", "lq-upload-file");

    fileInfo.hidden = true;

    const progressBar = el(

        "progress",

        "lq-upload-progress"

    );

    progressBar.max = 1;

    progressBar.hidden = true;

    const message = el("p", "lq-upload-status");

    message.setAttribute("role", "status");

    const preview = el("div", "lq-upload-preview");

    preview.hidden = true;

    const sections = el("select");

    sections.setAttribute(

        "aria-label",

        "Textabschnitt auswählen"

    );

    const editor = el("textarea");

    editor.maxLength = 2200;

    editor.setAttribute(

        "aria-label",

        "Erkannter Lernstoff"

    );

    let chunks = [];

    let activeSection = 0;

    let busy = false;

    // ERKANNTEN TEXT ÜBERNEHMEN

    const use = button(

        "Text übernehmen →",

        "lq-upload-button",

        () => {

            const value = editor.value.trim();

            if (!value) {

                message.textContent =
                    "Dieser Abschnitt ist leer.";

                return;

            }

            if (!box.isConnected) return;

            if (onUse(value) !== false) {

                message.textContent =

                    "Text übernommen. Du kannst jetzt Lernmaterialien generieren.";

            }

        }

    );

    // ABSCHNITTE WECHSELN

    sections.addEventListener("change", () => {

        chunks[activeSection] = editor.value;

        activeSection = Number(sections.value);

        editor.value = chunks[activeSection] || "";

        message.textContent = "";

    });

    preview.append(

        el("h4", "", "Erkannter Lernstoff"),

        el(

            "p",

            "",

            "Wähle einen Abschnitt und überprüfe den Text."

        ),

        sections,

        editor,

        use

    );

    box.append(

        icon,

        el("h3", "", "Datei hierher ziehen"),

        el(

            "p",

            "",

            "PDF · DOCX · TXT · JPG · PNG · WEBP · max. 10 MB"

        ),

        input,

        choose,

        fileInfo,

        progressBar,

        message,

        preview

    );

    parent.append(box);

    // DATEI VERARBEITEN

    async function handle(file) {

        if (!file || busy || !box.isConnected) return;

        busy = true;

        choose.disabled = true;

        preview.hidden = true;

        chunks = [];

        activeSection = 0;

        fileInfo.hidden = false;

        fileInfo.textContent = file.name;

        message.className = "lq-upload-status";

        progressBar.hidden = false;

        progressBar.removeAttribute("value");

        const progress = (label, value) => {

            if (!box.isConnected) return;

            message.textContent = label;

            if (Number.isFinite(value)) {

                progressBar.value = Math.max(

                    0,

                    Math.min(1, value)

                );

            } else {

                progressBar.removeAttribute("value");

            }

        };

        progress("Datei wird gelesen …");

        try {

            chunks = await readFile(file, progress);

            if (!box.isConnected) return;

            sections.replaceChildren();

            chunks.forEach((chunk, index) => {

                const option = el(

                    "option",

                    "",

                    "Abschnitt " + (index + 1) +

                    " von " + chunks.length

                );

                option.value = String(index);

                sections.append(option);

            });

            sections.value = "0";

            editor.value = chunks[0];

            preview.hidden = false;

            message.textContent =

                "Datei gelesen. Bitte überprüfe den erkannten Text.";

        } catch (error) {

            if (!box.isConnected) return;

            message.className = "lq-upload-status error";

            message.textContent =

                error.message ||

                "Die Datei konnte nicht gelesen werden.";

        } finally {

            busy = false;

            choose.disabled = false;

            progressBar.hidden = true;

            input.value = "";

        }

    }

    // DATEI AUSWÄHLEN

    input.addEventListener("change", () => {

        void handle(input.files?.[0]);

    });

    // DRAG & DROP

    box.addEventListener("dragover", event => {

        event.preventDefault();

        if (!busy) {

            box.classList.add("dragging");

        }

    });

    box.addEventListener("dragleave", event => {

        if (!box.contains(event.relatedTarget)) {

            box.classList.remove("dragging");

        }

    });

    box.addEventListener("drop", event => {

        event.preventDefault();

        box.classList.remove("dragging");

        if (event.dataTransfer?.files?.length) {

            void handle(event.dataTransfer.files[0]);

        }

    });

}