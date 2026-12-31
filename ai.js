import { supabase } from "./supabase.js";
import { mountUploader } from "./uploads.js";

// KI-FUNKTIONEN

const MODES = [

    ["chat", "✧", "Lernassistent", "Fragen stellen und Themen verstehen"],

    ["flashcards", "▤", "Karteikarten", "Fragen und Antworten erstellen"],

    ["summary", "≡", "Zusammenfassungen", "Lernstoff aufbereiten"],

    ["quiz", "?", "Quizze", "Wissen mit Fragen überprüfen"]

];

const text = (value, limit) =>

    typeof value === "string"

        ? value.trim().slice(0, limit)

        : "";

// GENERIERTE LERNMATERIALIEN ÜBERPRÜFEN

function checkMaterial(kind, data, draft) {

    const title =
        text(data?.title, 100) ||
        text(draft.title, 100) ||
        "Neues Lernmaterial";

    const subject = text(draft.subject, 80);

    const content = data?.content;

    let clean;

    if (kind === "summary") {

        const notes = text(content?.text, 20000);

        if (!notes) {

            throw new Error("Keine Zusammenfassung erhalten.");

        }

        clean = { text: notes };

    } else if (kind === "flashcards") {

        if (!Array.isArray(content?.cards)) {

            throw new Error("Keine Karteikarten erhalten.");

        }

        const cards = content.cards.slice(0, 50).map(card => ({

            front: text(card?.front, 2000),

            back: text(card?.back, 4000)

        }));

        if (!cards.length ||
            cards.some(card => !card.front || !card.back)) {

            throw new Error("Ungültige Karteikarten.");

        }

        clean = { cards };

    } else {

        if (!Array.isArray(content?.questions)) {

            throw new Error("Keine Quizfragen erhalten.");

        }

        const questions = content.questions.slice(0, 50).map(q => {

            const base = {

                type: q?.type,

                question: text(q?.question, 2000),

                explanation: text(q?.explanation, 3000)

            };

            if (!base.question || !draft.types.includes(base.type)) {

                throw new Error("Ungültige Quizfrage.");

            }

            if (base.type === "multiple") {

                if (!Array.isArray(q.choices)) {

                    throw new Error("Antwortoptionen fehlen.");

                }

                const choices = q.choices.map(
                    choice => text(choice, 1000)
                );

                if (

                    choices.length < 2 ||

                    choices.length > 4 ||

                    choices.some(choice => !choice) ||

                    new Set(
                        choices.map(c => c.toLocaleLowerCase("de"))
                    ).size !== choices.length ||

                    !Number.isInteger(q.correct) ||

                    q.correct < 0 ||

                    q.correct >= choices.length

                ) {

                    throw new Error("Ungültige Antwortoptionen.");

                }

                return {

                    ...base,

                    choices,

                    correct: q.correct

                };

            }

            if (base.type === "boolean" &&
                typeof q.answer === "boolean") {

                return {

                    ...base,

                    answer: q.answer

                };

            }

            if (base.type === "open" &&
                text(q.answer, 4000)) {

                return {

                    ...base,

                    answer: text(q.answer, 4000)

                };

            }

            throw new Error("Quizantwort fehlt.");

        });

        if (!questions.length) {

            throw new Error("Quiz enthält keine Fragen.");

        }

        clean = { questions };

    }

    return {

        id: crypto.randomUUID(),

        kind,

        title,

        subject,

        content: clean

    };

}

// KI-BEREICH INITIALISIEREN

export function initAI(getUser, generate = null) {

    const dashboard = document.getElementById("dashboard");

    const subpage = document.getElementById("subpage");

    if (document.getElementById("aiArea")) return;

    const style = document.createElement("link");

    style.rel = "stylesheet";

    style.href = new URL(
        "./ai.css",
        import.meta.url
    ).href;

    document.head.append(style);

    function el(tag, cls, value) {

        const node = document.createElement(tag);

        if (cls) node.className = cls;

        if (value !== undefined) node.textContent = value;

        return node;

    }

    function button(label, cls, action) {

        const b = el("button", cls, label);

        b.type = "button";

        b.addEventListener("click", action);

        return b;

    }

    const root = el("section");

    root.id = "aiArea";

    root.hidden = true;

    subpage.append(root);

    let state = null;

    const connected = typeof generate === "function";

    // EINSTELLUNGEN

    function fresh(id) {

        const draft = () => ({

            source: "",

            title: "",

            subject: "",

            count: "10",

            length: "mittel",

            format: "Stichpunkte",

            difficulty: "mittel",

            types: ["multiple", "boolean", "open"]

        });

        return {

            id,

            mode: "chat",

            prompt: "",

            chat: [],

            drafts: {

                flashcards: draft(),

                summary: draft(),

                quiz: draft()

            },

            results: {},

            busy: false,

            message: "",

            error: false

        };

    }

    // BENUTZERKONTO ÜBERPRÜFEN

    function valid(ctx) {

        return ctx &&
            state === ctx &&
            ctx.id === getUser()?.id &&
            !dashboard.hidden;

    }

    function refresh(ctx) {

        if (valid(ctx) && !root.hidden) {

            render(ctx);

        }

    }

    // EINGABEFELDER

    function field(parent, label, tag, value, config = {}) {

        const wrapper = el("label", "lq-ai-field");

        wrapper.append(el("span", "", label));

        const input = el(tag);

        if (tag === "select") {

            config.options.forEach(option => {

                const node = el("option", "", option);

                node.value = option;

                input.append(node);

            });

        }

        input.value = value;

        if (config.max) {

            input.maxLength = config.max;

        }

        if (config.placeholder) {

            input.placeholder = config.placeholder;

        }

        if (config.update) {

            input.addEventListener(

                tag === "select" ? "change" : "input",

                () => config.update(input.value)

            );

        }

        wrapper.append(input);

        parent.append(wrapper);

        return input;

    }

    // KI-ANFRAGE VORBEREITEN

    async function run(ctx) {

        if (!valid(ctx) || !connected || ctx.busy) return;

        const mode = ctx.mode;

        const isChat = mode === "chat";

        const draft = isChat

            ? null

            : structuredClone(ctx.drafts[mode]);

        const prompt = ctx.prompt.trim();

        ctx.message = "";

        ctx.error = false;

        if (isChat ? !prompt : !draft.source.trim()) {

            ctx.message =
                "Bitte gib zuerst eine Frage oder deinen Lernstoff ein.";

            ctx.error = true;

            refresh(ctx);

            return;

        }

        if (mode === "quiz" && !draft.types.length) {

            ctx.message = "Wähle mindestens einen Fragetyp.";

            ctx.error = true;

            refresh(ctx);

            return;

        }

        ctx.busy = true;

        refresh(ctx);

        try {

            const payload = isChat

                ? {

                    mode: "chat",

                    messages: [

                        ...ctx.chat,

                        {

                            role: "user",

                            content: prompt

                        }

                    ].slice(-10)

                }

                : {

                    mode,

                    ...draft,

                    source: draft.source.trim(),

                    count: Number(draft.count)

                };

            const data = await generate(payload);

            if (!valid(ctx)) return;

            if (isChat) {

                const reply = text(data?.message, 15000);

                if (!reply) {

                    throw new Error("Keine Antwort erhalten.");

                }

                ctx.chat.push(

                    {

                        role: "user",

                        content: prompt

                    },

                    {

                        role: "assistant",

                        content: reply

                    }

                );

                ctx.chat = ctx.chat.slice(-20);

                ctx.prompt = "";

            } else {

                ctx.results[mode] = {

                    material: checkMaterial(mode, data, draft),

                    saved: false

                };

            }

        } catch (error) {

            console.error(
                "Learnique KI:",
                error.message
            );

            if (valid(ctx)) {

       ctx.message = error.userMessage ||
    "Die Erstellung ist fehlgeschlagen. Bitte versuche es erneut.";

                ctx.error = true;

            }

        } finally {

            ctx.busy = false;

            refresh(ctx);

        }

    }

    // KI-MATERIAL IN BIBLIOTHEK SPEICHERN

    async function save(ctx, result) {

        if (!valid(ctx) || ctx.busy || result.saved) return;

        ctx.busy = true;

        ctx.message = "";

        ctx.error = false;

        refresh(ctx);

        try {

            const response = await supabase
                .from("learnique_materials")
                .upsert({

                    ...result.material,

                    user_id: ctx.id,

                    updated_at: new Date().toISOString()

                }, {

                    onConflict: "id"

                });

            if (response.error) throw response.error;

            if (!valid(ctx)) return;

            result.saved = true;

            ctx.message = "In deiner Bibliothek gespeichert.";

            document.dispatchEvent(
                new CustomEvent("learnique-materials-changed")
            );

        } catch (error) {

            console.error(
                "Learnique Material:",
                error.message
            );

            if (valid(ctx)) {

                ctx.message = "Speichern fehlgeschlagen.";

                ctx.error = true;

            }

        } finally {

            ctx.busy = false;

            refresh(ctx);

        }

    }

    // GENERIERTE ERGEBNISSE ANZEIGEN

    function drawResult(ctx, result) {

        const m = result.material;

        const panel = el("section", "lq-ai-result");

        panel.append(el("h3", "", m.title));

        if (m.subject) {

            panel.append(el("small", "", m.subject));

        }

        // ZUSAMMENFASSUNG

        if (m.kind === "summary") {

            panel.append(

                el(
                    "p",
                    "lq-ai-result-text",
                    m.content.text
                )

            );

        // KARTEIKARTEN

        } else if (m.kind === "flashcards") {

            m.content.cards.forEach(card => {

                const item = el(
                    "article",
                    "lq-ai-result-card"
                );

                item.append(

                    el("strong", "", card.front),

                    el("p", "", card.back)

                );

                panel.append(item);

            });

        // QUIZ

        } else {

            m.content.questions.forEach(q => {

                const item = el(
                    "article",
                    "lq-ai-result-card"
                );

                item.append(el("strong", "", q.question));

                if (q.type === "multiple") {

                    q.choices.forEach((choice, i) => {

                        item.append(

                            el(
                                "p",
                                "",
                                (i === q.correct ? "✓ " : "○ ") +
                                choice
                            )

                        );

                    });

                } else {

                    item.append(

                        el(

                            "p",
                            "",

                            "Antwort: " +

                            (
                                q.type === "boolean"

                                    ? (q.answer ? "Richtig" : "Falsch")

                                    : q.answer
                            )

                        )

                    );

                }

                if (q.explanation) {

                    item.append(
                        el("p", "", q.explanation)
                    );

                }

                panel.append(item);

            });

        }

        panel.append(

            el(

                "p",

                "lq-ai-status",

                "Prüfe die Inhalte vor dem Speichern auf Fehler."

            )

        );

        const action = button(

            result.saved

                ? "Gespeichert ✓"

                : "In Bibliothek speichern",

            "lq-ai-primary",

            () => save(ctx, result)

        );

        action.disabled = result.saved || ctx.busy;

        panel.append(action);

        root.append(panel);

    }

    // KI-OBERFLÄCHE ANZEIGEN

    function render(ctx) {

        if (!valid(ctx) || root.hidden) return;

        root.replaceChildren();

        // STARTBEREICH

        const hero = el("div", "lq-ai-hero");

        const copy = el("div");

        copy.append(

            el("h2", "", "Deine Lern-KI"),

            el(
                "p",
                "",
                "Stelle Fragen oder verwandle deinen Lernstoff in Lernmaterialien."
            )

        );

        const art = el(
            "span",
            "lq-ai-sparkles",
            "✧"
        );

        art.setAttribute("aria-hidden", "true");

        hero.append(copy, art);

        root.append(hero);

        // FUNKTIONSKARTEN

        const modes = el("div", "lq-ai-modes");

        MODES.forEach(([id, icon, label, description]) => {

            const tile = button(

                "",

                "lq-ai-mode" +
                    (ctx.mode === id ? " active" : ""),

                () => {

                    ctx.mode = id;

                    ctx.message = "";

                    ctx.error = false;

                    render(ctx);

                }

            );

            tile.append(

                el("span", "lq-ai-mode-icon", icon),

                el("strong", "", label),

                el("small", "", description)

            );

            tile.disabled = ctx.busy;

            tile.setAttribute(

                "aria-pressed",

                String(ctx.mode === id)

            );

            modes.append(tile);

        });

        root.append(modes);

        // EINGABEBEREICH

        const panel = el("form", "lq-ai-panel");

        const isChat = ctx.mode === "chat";

        panel.append(

            el(
                "h3",
                "",
                MODES.find(mode => mode[0] === ctx.mode)[2]
            )

        );

        // LERNASSISTENT

        if (isChat) {

            const chat = el("div", "lq-ai-chat");

            if (!ctx.chat.length) {

                chat.append(

                    el(
                        "p",
                        "lq-ai-status",
                        "Deine Fragen und Antworten erscheinen hier."
                    )

                );

            }

            ctx.chat.forEach(item => {

                chat.append(

                    el(
                        "div",
                        "lq-ai-message " + item.role,
                        item.content
                    )

                );

            });

            panel.append(chat);

            chat.scrollTop = chat.scrollHeight;

            const input = field(

                panel,

                "Deine Frage",

                "textarea",

                ctx.prompt,

                {

                    max: 4000,

                    placeholder: "Was möchtest du verstehen?",

                    update: value => ctx.prompt = value

                }

            );

            input.required = true;

            input.disabled = ctx.busy;

            const reset = button(

                "Neuer Chat",

                "lq-ai-secondary",

                () => {

                    ctx.chat = [];

                    ctx.prompt = "";

                    ctx.message = "";

                    render(ctx);

                }

            );

            reset.disabled = ctx.busy;

            panel.append(reset);

        // KI-LERNMATERIALIEN

        } else {

            const draft = ctx.drafts[ctx.mode];

            const meta = el("div", "lq-ai-options");

            field(

                meta,

                "Titel (optional)",

                "input",

                draft.title,

                {

                    max: 100,

                    update: v => draft.title = v

                }

            );

            field(

                meta,

                "Fach (optional)",

                "input",

                draft.subject,

                {

                    max: 80,

                    update: v => draft.subject = v

                }

            );

            panel.append(meta);

            const source = field(

                panel,

                "Dein Lernstoff oder Thema",

                "textarea",

                draft.source,

                {

                    max: 12000,

                    placeholder: "Füge deine Notizen ein oder beschreibe das Thema …",

                    update: v => draft.source = v

                }

            );

            source.required = true;

mountUploader(panel, value => {

    if (!valid(ctx) ||
        root.hidden ||
        ctx.busy ||
        !source.isConnected) return false;

    if (draft.source.trim() &&
        draft.source.trim() !== value &&
        !confirm("Vorhandenen Lerntext ersetzen?")) {

        return false;

    }

    draft.source = value;

    source.value = value;

    return true;

});

            const options = el(
                "div",
                "lq-ai-options"
            );

            // ZUSAMMENFASSUNGEN

            if (ctx.mode === "summary") {

                field(

                    options,

                    "Länge",

                    "select",

                    draft.length,

                    {

                        options: [
                            "kurz",
                            "mittel",
                            "ausführlich"
                        ],

                        update: v => draft.length = v

                    }

                );

                field(

                    options,

                    "Format",

                    "select",

                    draft.format,

                    {

                        options: [
                            "Stichpunkte",
                            "Fließtext",
                            "Lernzettel"
                        ],

                        update: v => draft.format = v

                    }

                );

            // KARTEIKARTEN UND QUIZZE

            } else {

                field(

                    options,

                    ctx.mode === "quiz"
                        ? "Anzahl Fragen"
                        : "Anzahl Karten",

                    "select",

                    draft.count,

                    {

                        options: [
                            "5",
                            "10",
                            "15",
                            "20",
                            "30"
                        ],

                        update: v => draft.count = v

                    }

                );

                field(

                    options,

                    "Schwierigkeit",

                    "select",

                    draft.difficulty,

                    {

                        options: [

                            "leicht",

                            "mittel",

                            "schwer"

                        ],

                        update: v => draft.difficulty = v

                    }

                );

            }

            panel.append(options);

            // QUIZ-FRAGETYPEN

            if (ctx.mode === "quiz") {

                const choices = el(
                    "div",
                    "lq-ai-checkboxes"
                );

                [

                    ["multiple", "Multiple Choice"],

                    ["boolean", "Richtig oder falsch"],

                    ["open", "Offene Fragen"]

                ].forEach(([id, label]) => {

                    const wrapper = el("label");

                    const input = el("input");

                    input.type = "checkbox";

                    input.checked = draft.types.includes(id);

                    input.addEventListener("change", () => {

                        draft.types = draft.types.filter(
                            type => type !== id
                        );

                        if (input.checked) {

                            draft.types.push(id);

                        }

                    });

                    wrapper.append(

                        input,

                        el("span", "", label)

                    );

                    choices.append(wrapper);

                });

                panel.append(

                    el("p", "", "Fragetypen"),

                    choices

                );

            }

        }

        // DATENSCHUTZHINWEIS

        panel.append(

            el(

                "p",

                "lq-ai-status",

                "Bitte füge keine privaten Informationen wie Passwörter, Adressen oder persönliche Daten ein."

            )

        );

        // GENERIEREN-BUTTON

        const submit = el(

            "button",

            "lq-ai-primary",

            isChat

                ? "Frage senden →"

                : "✦ Mit KI erstellen"

        );

        submit.type = "submit";

        submit.disabled = !connected || ctx.busy;

        panel.append(submit);

        if (!connected) {

            panel.append(

                el(

                    "p",

                    "lq-ai-status",

                    "Die Oberfläche ist bereit. Ein KI-Dienst ist noch nicht verbunden."

                )

            );

        }

        // LADESTATUS

        if (ctx.busy) {

            panel.append(

                el(
                    "p",
                    "lq-ai-loading",
                    "Bitte warten …"
                )

            );

        }

        if (ctx.message) {

            const message = el(

                "p",

                "lq-ai-status" +
                    (ctx.error ? " error" : ""),

                ctx.message

            );

            message.setAttribute("role", "status");

            panel.append(message);

        }

        panel.addEventListener("submit", event => {

            event.preventDefault();

            void run(ctx);

        });

        root.append(panel);

        if (!isChat && ctx.results[ctx.mode]) {

            drawResult(ctx, ctx.results[ctx.mode]);

        }

    }

    // KI-BEREICH IM DASHBOARD VERBINDEN

    function update() {

        const id = dashboard.hidden

            ? null

            : getUser()?.id || null;

        const page = document.querySelector(

            ".workspace-nav.active"

        )?.dataset.page;

        const visible = !!id &&
            !subpage.hidden &&
            page === "ai";

        const wasVisible = !root.hidden;

        if (state?.id !== id) {

            state = id

                ? fresh(id)

                : null;

            root.replaceChildren();

        }

        root.hidden = !visible;

        if (!visible) {

            root.replaceChildren();

            return;

        }

        if (!wasVisible || !root.children.length) {

            render(state);

        }

    }
// KI-MODUS AUS ANDEREN LERNBEREICHEN ÖFFNEN

document.addEventListener("learnique:ai-mode", event => {

    const target = event.detail?.mode;

    if (!["flashcards", "summary", "quiz"].includes(target)) {
        return;
    }

    if (event.detail.userId !== getUser()?.id) {
        return;
    }

    update();

    if (!valid(state) || root.hidden || state.busy) {
        return;
    }

    state.mode = target;
    state.message = "";
    state.error = false;

    render(state);

});
    const observer = new MutationObserver(update);

    observer.observe(dashboard, {

        attributes: true,

        attributeFilter: ["hidden"]

    });

    observer.observe(subpage, {

        attributes: true,

        attributeFilter: ["hidden"]

    });

    observer.observe(

        document.getElementById("subpageTitle"),

        { childList: true }

    );

    update();

}