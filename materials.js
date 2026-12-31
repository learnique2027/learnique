
import { supabase } from "./supabase.js";
import { createQuizTools } from "./quizzes.js";

const TABLE = "learnique_materials";

export function initMaterials(getUser) {

    const $ = id => document.getElementById(id);

    const dashboard = $("dashboard");
    const subpage = $("subpage");
    const description = $("subpageDescription");

    // DESIGN-DATEIEN LADEN

    const stylesheet = document.createElement("link");

    stylesheet.rel = "stylesheet";
    stylesheet.href = new URL(
        "./materials.css", import.meta.url
    ).href;

    document.head.append(stylesheet);

    const summaryStyles = document.createElement("link");

    summaryStyles.rel = "stylesheet";
    summaryStyles.href = new URL(
        "./summaries.css", import.meta.url
    ).href;

    document.head.append(summaryStyles);

    const root = document.createElement("div");

    root.id = "materialsArea";
    root.hidden = true;

    subpage.append(root);

    let account = null;
    let page = "";
    let mode = "list";
    let items = [];
    let loading = false;
    let loadError = "";
    let revision = 0;
    let view = 0;

const quizStyles = document.createElement("link");

quizStyles.rel = "stylesheet";

quizStyles.href = new URL(
    "./quizzes.css",
    import.meta.url
).href;

document.head.append(quizStyles);

const quizzes = createQuizTools({

    root,
    el,
    button,
    editorField,
    scope,
    current,

    getAccount: () => account,

    beginView(nextMode) {

        mode = nextMode;

        return ++view;

    },

    showList,
    loadMaterials

});

    // HILFSFUNKTIONEN

    function el(tag, cls, text) {

        const node = document.createElement(tag);

        if (cls) node.className = cls;

        if (text !== undefined) {
            node.textContent = text;
        }

        return node;
    }

    function button(text, cls, action) {

        const node = el("button", cls, text);

        node.type = "button";

        if (action) {
            node.addEventListener("click", action);
        }

        return node;
    }

    function scope() {

        return account === getUser()?.id &&
            !dashboard.hidden;

    }

    function current(token, user) {

        return view === token &&
            account === user &&
            scope();

    }

    function cardsOf(material) {

        const cards = material.content?.cards;

        if (!Array.isArray(cards)) return [];

        return cards.filter(card =>
            typeof card?.front === "string" &&
            typeof card?.back === "string"
        );

    }

    // DASHBOARD AKTUALISIEREN

    function updateOverview() {

        const recent = document.querySelector(
            ".material-copy > span"
        );

        if (recent) {

            recent.textContent = items.length

                ? items[0].title

                : "Noch keine Lernmaterialien vorhanden.";

        }

    }

    // LERNMATERIALIEN LADEN

    async function loadMaterials() {

        const user = account;
        const request = ++revision;

        loading = true;
        loadError = "";

        if (mode === "list") renderList();

        try {

            const found = [];

            for (let start = 0; ; start += 100) {

                if (
                    request !== revision ||
                    account !== user ||
                    !scope()
                ) return;

                const { data, error } = await supabase

                    .from(TABLE)

                    .select(
                        "id,title,subject,kind,content,created_at,updated_at"
                    )

                    .eq("user_id", user)

                    .order("updated_at", {
                        ascending: false
                    })

                    .order("id", {
                        ascending: true
                    })

                    .range(start, start + 99);

                if (error) throw error;

                found.push(...(data || []));

                if (!data || data.length < 100) break;

            }

            if (
                request !== revision ||
                account !== user ||
                !scope()
            ) return;

            items = found;

            updateOverview();

        } catch (error) {

            if (
                request !== revision ||
                account !== user ||
                !scope()
            ) return;

            console.error(
                "Learnique Materialien:",
                error.message
            );

            loadError =
                "Deine Lernmaterialien konnten nicht geladen werden.";

        } finally {

            if (
                request === revision &&
                account === user &&
                scope()
            ) {

                loading = false;

                if (mode === "list") renderList();

            }

        }

    }

    function showList() {

        view++;

        mode = "list";

        renderList();

    }

    // ÜBERSICHT UND BIBLIOTHEK

   function renderList() {

    if (root.hidden || !scope()) return;

    root.replaceChildren();

    const isCards = page === "cards";
    const isSummaries = page === "summaries";
    const isQuiz = page === "quiz";
    const isLibrary = page === "library";

    const banner = el("div", "lq-material-banner");

    const copy = el("div", "lq-material-banner-copy");

    copy.append(el("p", "",

        isCards

          ? "Erstelle eigene Karteikarten oder generiere sie mithilfe der Lern-KI."

            : isSummaries

              ? "Schreibe eigene Lernzettel oder lasse deine Lernunterlagen von der KI zusammenfassen."

                : isQuiz

                    ? "Erstelle Quizze mit verschiedenen Fragetypen und teste dein Wissen."

                    : "Hier findest du deine gespeicherten Karteikarten, Zusammenfassungen und Quizze."

    ));

    const actions = el("div", "lq-material-actions");

    // KARTEIKARTEN

    if (isCards || isLibrary) {

        actions.append(

            button(
                "＋ Set erstellen",
                "lq-material-primary",
                () => openEditor()
            )

        );

    }

    // ZUSAMMENFASSUNGEN

    if (isSummaries || isLibrary) {

        actions.append(

            button(
                isSummaries
                    ? "Selbst schreiben"
                    : "＋ Zusammenfassung",

                "lq-material-primary",

                () => openSummaryEditor()
            )

        );

    }

    // QUIZZE

    if (isQuiz || isLibrary) {

        actions.append(

            button(
                "＋ Quiz erstellen",
                "lq-material-primary",
                () => quizzes.openEditor()
            )

        );

    }

    // KI

   if (!isLibrary) {

    const ai = button(
        "✦ Mit KI erstellen",
        "lq-material-secondary",

        () => {

            const target = isCards
                ? "flashcards"
                : isSummaries
                    ? "summary"
                    : "quiz";

            const nav = document.querySelector(
                '.workspace-nav[data-page="ai"]'
            );

            if (!nav) return;

            nav.click();

            document.dispatchEvent(

                new CustomEvent("learnique:ai-mode", {

                    detail: {
                        mode: target,
                        userId: account
                    }

                })

            );

        }
    );

    actions.append(ai);

}

    copy.append(actions);

    const art = el(

        "div",

        "lq-card-art" +

        (
            isSummaries
                ? " lq-note-art"
                : isQuiz
                    ? " lq-quiz-art"
                    : ""
        )

    );

    art.setAttribute("aria-hidden", "true");

    art.append(

        el("span", "", isSummaries ? "≡" : "?"),

        el("i", "", "✧")

    );

    banner.append(copy, art);

    root.append(banner);

    // ÜBERSCHRIFT

    root.append(

        el(

            "h3",

            "lq-material-heading",

            isCards
                ? "Meine Sets"

                : isSummaries
                    ? "Meine Lernzettel"

                    : isQuiz
                        ? "Meine Quizze"

                        : "Meine Lernmaterialien"

        )

    );

    // LADESTATUS

    if (loading) {

        root.append(

            el(
                "p",
                "lq-material-empty",
                "Lernmaterialien werden geladen …"
            )

        );

        return;

    }

    if (loadError) {

        const error = el(
            "div",
            "lq-material-empty",
            loadError
        );

        error.append(

            button(
                "Erneut versuchen",
                "lq-material-secondary",
                loadMaterials
            )

        );

        root.append(error);

        return;

    }

    // MATERIALIEN FILTERN

    const visible = isCards

        ? items.filter(item => item.kind === "flashcards")

        : isSummaries

            ? items.filter(item => item.kind === "summary")

            : isQuiz

                ? items.filter(item => item.kind === "quiz")

                : items;

    // LEERER BEREICH

    if (!visible.length) {

        const empty = el("div", "lq-material-empty");

        empty.append(

            el(
                "span",
                "lq-empty-symbol",
                isSummaries ? "≡" : isQuiz ? "?" : "▤"
            ),

            el(

                "strong",
                "",

                isCards
                    ? "Noch keine Karteikartensets"

                    : isSummaries
                        ? "Noch keine Zusammenfassungen"

                        : isQuiz
                            ? "Noch keine Quizze"

                            : "Noch keine Lernmaterialien"

            ),

            el(

                "p",
                "",

                isCards
                    ? "Erstelle dein erstes Set."

                    : isSummaries
                        ? "Erstelle deinen ersten Lernzettel."

                        : isQuiz
                            ? "Erstelle dein erstes Quiz."

                            : "Erstelle dein erstes Lernmaterial."

            )

        );

        root.append(empty);

        return;

    }

    // GESPEICHERTE MATERIALIEN

    const grid = el("div", "lq-material-grid");

    visible.forEach(material => {

        const card = el("article", "lq-set");

        const summary = material.kind === "summary";

        const quiz = material.kind === "quiz";

        card.append(

            el(

                "div",

                "lq-set-art" +

                (
                    summary
                        ? " lq-summary-art"

                        : quiz
                            ? " lq-quiz-set-art"
                            : ""
                ),

                summary ? "≡" : quiz ? "?" : "▤"

            ),

            el("small", "", material.subject || "Ohne Fach"),

            el("h3", "", material.title)

        );

        const controls = el(
            "div",
            "lq-material-actions"
        );

        // KARTEIKARTEN ANZEIGEN

        if (material.kind === "flashcards") {

            const count = cardsOf(material).length;

            card.append(

                el(
                    "p",
                    "",
                    count + (count === 1 ? " Karte" : " Karten")
                )

            );

            controls.append(

                button(
                    "Lernen →",
                    "lq-material-primary",
                    () => openStudy(material)
                ),

                button(
                    "Bearbeiten",
                    "lq-material-secondary",
                    () => openEditor(material)
                )

            );

        // ZUSAMMENFASSUNGEN ANZEIGEN

        } else if (summary) {

            card.append(el("p", "", "Zusammenfassung"));

            controls.append(

                button(
                    "Lesen →",
                    "lq-material-primary",
                    () => openSummary(material)
                ),

                button(
                    "Bearbeiten",
                    "lq-material-secondary",
                    () => openSummaryEditor(material)
                )

            );

        // QUIZZE ANZEIGEN

        } else if (quiz) {

            const count = quizzes.questionsOf(material).length;

            card.append(

                el(
                    "p",
                    "",
                    count + (count === 1 ? " Frage" : " Fragen")
                )

            );

            controls.append(

                button(
                    "Quiz starten →",
                    "lq-material-primary",
                    () => quizzes.openQuiz(material)
                ),

                button(
                    "Bearbeiten",
                    "lq-material-secondary",
                    () => quizzes.openEditor(material)
                )

            );

        }

        // LÖSCHEN

        controls.append(

            button(
                "Löschen",
                "lq-material-delete",
                () => removeMaterial(material)
            )

        );

        card.append(controls);

        grid.append(card);

    });

    root.append(grid);

}
    function editorField(
        parent,
        labelText,
        tag,
        value,
        max,
        required
    ) {

        const label = el(
            "label", "lq-material-field"
        );

        label.append(
            el("span", "", labelText)
        );

        const input = el(tag, "");

        input.value = value || "";
        input.maxLength = max;
        input.required = required;

        if (tag === "textarea") input.rows = 3;

        label.append(input);

        parent.append(label);

        return input;

    }

    // KARTEIKARTEN ERSTELLEN UND BEARBEITEN

    function openEditor(material = null) {

        if (!scope() || root.hidden) return;

        mode = "editor";

        const token = ++view;
        const user = account;
        const id = material?.id || crypto.randomUUID();

        root.replaceChildren();

        const form = el(
            "form", "lq-material-editor"
        );

        const top = el(
            "div", "lq-material-editor-top"
        );

        top.append(

            el(

                "h3",

                "",

                material
                    ? "Set bearbeiten"
                    : "Neues Karteikartenset"

            ),

            button(

                "Abbrechen",

                "lq-material-secondary",

                showList

            )

        );

        form.append(top);

        const title = editorField(

            form,

            "Titel",

            "input",

            material?.title,

            100,

            true

        );

        title.placeholder = "z. B. Zellbiologie";

        const subject = editorField(

            form,

            "Fach (optional)",

            "input",

            material?.subject,

            80,

            false

        );

        subject.placeholder = "z. B. Biologie";

        const list = el(
            "div", "lq-card-rows"
        );

        form.append(list);

        let rows = [];

        function addCard(front = "", back = "") {

            if (rows.length >= 100) return;

            const row = el(
                "div", "lq-editor-card"
            );

            const heading = el(
                "div", "lq-editor-card-top"
            );

            const number = el(

                "strong",

                "",

                "Karte " + (rows.length + 1)

            );

            const remove = button(

                "Entfernen",

                "lq-material-delete",

                () => {

                    if (rows.length <= 1) return;

                    rows = rows.filter(
                        entry => entry.row !== row
                    );

                    row.remove();

                    updateNumbers();

                }

            );

            heading.append(number, remove);

            row.append(heading);

            const question = editorField(

                row,

                "Vorderseite – Frage",

                "textarea",

                front,

                2000,

                true

            );

            const answer = editorField(

                row,

                "Rückseite – Antwort",

                "textarea",

                back,

                4000,

                true

            );

            rows.push({

                row,

                number,

                remove,

                question,

                answer

            });

            list.append(row);

            updateNumbers();

        }

        function updateNumbers() {

            rows.forEach((entry, index) => {

                entry.number.textContent =
                    "Karte " + (index + 1);

                entry.remove.disabled =
                    rows.length <= 1;

            });

            add.disabled = rows.length >= 100;

        }

        const add = button(

            "＋ Weitere Karte hinzufügen",

            "lq-material-secondary",

            () => addCard()

        );

        form.append(add);

        const previous = material
            ? cardsOf(material)
            : [];

        if (previous.length) {

            previous.slice(0, 100).forEach(card => {

                addCard(card.front, card.back);

            });

        } else {

            addCard();

        }

        const message = el(
            "p", "lq-material-message"
        );

        message.setAttribute("role", "status");

        const save = el(

            "button",

            "lq-material-primary",

            "Set speichern"

        );

        save.type = "submit";

        form.append(save, message);

        let saving = false;

        // KARTEIKARTEN SPEICHERN

        form.addEventListener("submit", async event => {

            event.preventDefault();

            if (
                saving ||
                !current(token, user)
            ) return;

            const name = title.value.trim();

            const cards = rows.map(entry => ({

                front: entry.question.value.trim(),

                back: entry.answer.value.trim()

            }));

            if (

                !name ||

                cards.some(
                    card => !card.front || !card.back
                )

            ) {

                message.textContent =
                    "Bitte gib einen Titel und für jede Karte eine Frage und Antwort ein.";

                return;

            }

            saving = true;

            save.disabled = true;

            message.textContent = "Wird gespeichert …";

            const data = {

                title: name,

                subject: subject.value.trim(),

                content: { cards },

                updated_at: new Date().toISOString()

            };

            try {

                let result;

                if (material) {

                    result = await supabase

                        .from(TABLE)

                        .update(data)

                        .eq("id", id)

                        .eq("user_id", user)

                        .select("id");

                    if (
                        !result.error &&
                        !result.data?.length
                    ) {

                        throw new Error(
                            "Set nicht gefunden."
                        );

                    }

                } else {

                    result = await supabase

                        .from(TABLE)

                        .upsert({

                            ...data,

                            id,

                            user_id: user,

                            kind: "flashcards"

                        }, {

                            onConflict: "id"

                        });

                }

                if (result.error) {
                    throw result.error;
                }

                if (account === user && scope()) {

                    if (current(token, user)) {
                        showList();
                    }

                    await loadMaterials();

                }

            } catch (error) {

                console.error(
                    "Learnique Speichern:",
                    error.message
                );

                if (current(token, user)) {

                    message.textContent =
                        "Speichern fehlgeschlagen. Prüfe deine Verbindung und versuche es erneut.";

                }

            } finally {

                saving = false;

                save.disabled = false;

            }

        });

        root.append(form);

        title.focus();

    }

    // LERNMATERIAL LÖSCHEN

    async function removeMaterial(material) {

        const user = account;

        if (

            !scope() ||

            !confirm(

                "Möchtest du „" +

                material.title +

                "“ wirklich löschen?"

            )

        ) return;

        try {

            const { error } = await supabase

                .from(TABLE)

                .delete()

                .eq("id", material.id)

                .eq("user_id", user);

            if (error) throw error;

            if (account === user && scope()) {

                await loadMaterials();

            }

        } catch (error) {

            console.error(
                "Learnique Löschen:",
                error.message
            );

            if (account === user && scope()) {

                alert(
                    "Das Set konnte nicht gelöscht werden. Bitte versuche es erneut."
                );

            }

        }

    }

    // KARTEIKARTEN LERNMODUS

    function openStudy(material) {

        if (!scope() || root.hidden) return;

        mode = "study";

        view++;

        const cards = cardsOf(material);

        const queue = [...cards];

        let learned = 0;

       let flipped = false;

const gardenUserId = account;
const gardenView = view;
const gardenRunId = crypto.randomUUID();

let gardenCounted = false;

        function draw() {

            root.replaceChildren();

            const panel = el(
                "section", "lq-study-panel"
            );

            panel.append(

                button(

                    "← Zu meinen Sets",

                    "lq-material-secondary",

                    showList

                ),

                el(

                    "h3",

                    "lq-material-heading",

                    material.title

                ),

                el(

                    "p",

                    "",

                    learned + " von " +
                    cards.length + " gewusst"

                )

            );

            const progress = el(
                "progress", "lq-study-progress"
            );

            progress.max = cards.length || 1;

            progress.value = learned;

            panel.append(progress);

          if (!queue.length) {

    if (
        cards.length > 0 &&
        learned === cards.length &&
        !gardenCounted &&
        current(gardenView, gardenUserId)
    ) {

        gardenCounted = true;

        document.dispatchEvent(
            new CustomEvent("learnique-learning-completed", {
                detail: {
                    userId: gardenUserId,
                    id: gardenRunId
                }
            })
        );
    }

                panel.append(

                    el(

                        "div",

                        "lq-study-finished",

                        cards.length

                            ? "Super! Du hast alle Karten gelernt."

                            : "Dieses Set enthält noch keine Karten."

                    ),

                    button(

                        "Noch einmal lernen",

                        "lq-material-primary",

                        () => openStudy(material)

                    ),

                    button(

                        "Zurück zu meinen Sets",

                        "lq-material-secondary",

                        showList

                    )

                );

                root.append(panel);

                return;

            }

            const card = button(

                "",

                "lq-study-card",

                () => {

                    flipped = !flipped;

                    draw();

                }

            );

            card.append(

                el(

                    "small",

                    "",

                    flipped ? "ANTWORT" : "FRAGE"

                ),

                el(

                    "strong",

                    "",

                    flipped

                        ? queue[0].back

                        : queue[0].front

                ),

                el(

                    "span",

                    "",

                    "Klicke zum Umdrehen"

                )

            );

            panel.append(card);

            const actions = el(

                "div",

                "lq-material-actions lq-study-actions"

            );

            const again = button(

                "Nochmal lernen",

                "lq-material-secondary",

                () => {

                    queue.push(queue.shift());

                    flipped = false;

                    draw();

                }

            );

            const known = button(

                "Gewusst ✓",

                "lq-material-primary",

                () => {

                    queue.shift();

                    learned++;

                    flipped = false;

                    draw();

                }

            );

            again.disabled = !flipped;

            known.disabled = !flipped;

            actions.append(again, known);

            panel.append(actions);

            root.append(panel);

        }

        draw();

    }

    // ========================================
    // ZUSAMMENFASSUNGEN
    // ========================================

    function summaryText(material) {

        return typeof material?.content?.text === "string"

            ? material.content.text

            : "";

    }

    // FETTSCHRIFT UND MARKIERUNGEN

    function inlineFormat(parent, text) {

        const pattern = /\*\*([^*]+)\*\*|==([^=]+)==/g;

        let start = 0;

        for (const match of text.matchAll(pattern)) {

            if (match.index > start) {

                parent.append(

                    document.createTextNode(
                        text.slice(start, match.index)
                    )

                );

            }

            parent.append(

                el(

                    match[1] !== undefined
                        ? "strong"
                        : "mark",

                    "",

                    match[1] ?? match[2]

                )

            );

            start = match.index + match[0].length;

        }

        if (start < text.length) {

            parent.append(

                document.createTextNode(
                    text.slice(start)
                )

            );

        }

    }

    // FORMATIERTE VORSCHAU

    function renderFormatted(target, text) {

        target.replaceChildren();

        if (!text.trim()) {

            target.append(

                el(

                    "p",

                    "lq-summary-placeholder",

                    "Dein Lernzettel erscheint hier."

                )

            );

            return;

        }

        let bulletList = null;

        text.split(/\r?\n/).forEach(line => {

            const heading =
                line.match(/^(#{1,2})\s+(.+)$/);

            const bullet =
                line.match(/^\s*[-*]\s+(.+)$/);

            if (bullet) {

                if (!bulletList) {

                    bulletList = el("ul", "");

                    target.append(bulletList);

                }

                const entry = el("li", "");

                inlineFormat(entry, bullet[1]);

                bulletList.append(entry);

                return;

            }

            bulletList = null;

            if (!line.trim()) {

                target.append(

                    el("div", "lq-summary-space")

                );

                return;

            }

            const node = el(

                heading

                    ? (
                        heading[1].length === 1
                            ? "h2"
                            : "h3"
                    )

                    : "p",

                ""

            );

            inlineFormat(

                node,

                heading ? heading[2] : line

            );

            target.append(node);

        });

    }

    // ZUSAMMENFASSUNG ERSTELLEN

    function openSummaryEditor(material = null) {

        if (!scope() || root.hidden) return;

        mode = "editor";

        const token = ++view;
        const user = account;
        const id = material?.id || crypto.randomUUID();

        root.replaceChildren();

        const form = el(
            "form", "lq-material-editor"
        );

        const top = el(
            "div", "lq-material-editor-top"
        );

        top.append(

            el(

                "h3",

                "",

                material

                    ? "Lernzettel bearbeiten"

                    : "Neue Zusammenfassung"

            ),

            button(

                "Abbrechen",

                "lq-material-secondary",

                showList

            )

        );

        form.append(top);

        // TITEL UND FACH

        const title = editorField(

            form,

            "Titel",

            "input",

            material?.title,

            100,

            true

        );

        title.placeholder =
            "z. B. Antikes Griechenland";

        const subject = editorField(

            form,

            "Fach (optional)",

            "input",

            material?.subject,

            80,

            false

        );

        subject.placeholder =
            "z. B. Geschichte";

        // EDITOR UND VORSCHAU

        const toolbar = el(
            "div", "lq-summary-toolbar"
        );

        const columns = el(
            "div", "lq-summary-columns"
        );

        const writing = el(
            "div", "lq-summary-writing"
        );

        const editor = editorField(

            writing,

            "Dein Lernzettel",

            "textarea",

            summaryText(material),

            50000,

            true

        );

        editor.rows = 15;

        editor.placeholder =
            "Schreibe hier deine Zusammenfassung …";

        const previewColumn = el(

            "div",

            "lq-summary-preview-column"

        );

        previewColumn.append(
            el("strong", "", "Vorschau")
        );

        const preview = el(

            "article",

            "lq-summary-paper"

        );

        previewColumn.append(preview);

        columns.append(writing, previewColumn);

        function refreshPreview() {

            renderFormatted(
                preview,
                editor.value
            );

        }

        editor.addEventListener(
            "input",
            refreshPreview
        );

        // TEXT FORMATIEREN

        function wrap(prefix, suffix, example) {

            const start = editor.selectionStart;

            const end = editor.selectionEnd;

            const text =

                editor.value.slice(start, end)

                || example;

            const replacement =
                prefix + text + suffix;

            if (

                editor.value.length -
                (end - start) +
                replacement.length >

                editor.maxLength

            ) return;

            editor.setRangeText(

                replacement,

                start,

                end,

                "end"

            );

            editor.focus();

            editor.setSelectionRange(

                start + prefix.length,

                start + prefix.length + text.length

            );

            refreshPreview();

        }

        // ÜBERSCHRIFTEN UND STICHPUNKTE

        function formatLines(prefix, example) {

            const start = editor.selectionStart;

            const end = editor.selectionEnd;

            const first = start === 0

                ? 0

                : editor.value.lastIndexOf(
                    "\n", start - 1
                ) + 1;

            const nextBreak =
                editor.value.indexOf("\n", end);

            const last = nextBreak === -1

                ? editor.value.length

                : nextBreak;

            const text =

                editor.value.slice(first, last)

                || example;

            const replacement = text

                .split("\n")

                .map(line => prefix + line)

                .join("\n");

            if (

                editor.value.length -
                (last - first) +
                replacement.length >

                editor.maxLength

            ) return;

            editor.setRangeText(

                replacement,

                first,

                last,

                "end"

            );

            editor.focus();

            refreshPreview();

        }

        // FORMATIERUNGS-BUTTONS

        toolbar.append(

            button(

                "Überschrift",

                "lq-material-secondary",

                () => formatLines("# ", "Überschrift")

            ),

            button(

                "Untertitel",

                "lq-material-secondary",

                () => formatLines("## ", "Untertitel")

            ),

            button(

                "Fett",

                "lq-material-secondary lq-bold-tool",

                () => wrap("**", "**", "Fetter Text")

            ),

            button(

                "Markieren",

                "lq-material-secondary lq-highlight-tool",

                () => wrap("==", "==", "Wichtig")

            ),

            button(

                "• Stichpunkte",

                "lq-material-secondary",

                () => formatLines("- ", "Stichpunkt")

            )

        );

        form.append(toolbar, columns);

        const message = el(
            "p", "lq-material-message"
        );

        message.setAttribute("role", "status");

        const save = el(

            "button",

            "lq-material-primary",

            "Lernzettel speichern"

        );

        save.type = "submit";

        form.append(save, message);

        let saving = false;

        // ZUSAMMENFASSUNG SPEICHERN

        form.addEventListener("submit", async event => {

            event.preventDefault();

            if (
                saving ||
                !current(token, user)
            ) return;

            const name = title.value.trim();

            const text = editor.value.trim();

            if (
                !name ||
                !text ||
                text.length > 50000
            ) {

                message.textContent =
                    "Bitte gib einen Titel und eine Zusammenfassung ein (maximal 50.000 Zeichen).";

                return;

            }

            saving = true;

            save.disabled = true;

            message.textContent = "Wird gespeichert …";

            try {

                const data = {

                    title: name,

                    subject: subject.value.trim(),

                    content: { text },

                    updated_at: new Date().toISOString()

                };

                let result;

                // BESTEHENDEN LERNZETTEL BEARBEITEN

                if (material) {

                    result = await supabase

                        .from(TABLE)

                        .update(data)

                        .eq("id", id)

                        .eq("user_id", user)

                        .eq("kind", "summary")

                        .select("id");

                    if (
                        !result.error &&
                        !result.data?.length
                    ) {

                        throw new Error(
                            "Lernzettel nicht gefunden."
                        );

                    }

                // NEUEN LERNZETTEL ERSTELLEN

                } else {

                    result = await supabase

                        .from(TABLE)

                        .upsert({

                            ...data,

                            id,

                            user_id: user,

                            kind: "summary"

                        }, {

                            onConflict: "id"

                        });

                }

                if (result.error) {
                    throw result.error;
                }

                if (account === user && scope()) {

                    if (current(token, user)) {

                        showList();

                    }

                    await loadMaterials();

                }

            } catch (error) {

                console.error(

                    "Learnique Lernzettel:",

                    error.message

                );

                if (current(token, user)) {

                    message.textContent =
                        "Speichern fehlgeschlagen. Prüfe die Verbindung und versuche es erneut.";

                }

            } finally {

                saving = false;

                save.disabled = false;

            }

        });

        root.append(form);

        refreshPreview();

        title.focus();

    }

    // ZUSAMMENFASSUNG LESEN

    function openSummary(material) {

        if (!scope() || root.hidden) return;

        mode = "reader";

        view++;

        root.replaceChildren();

        const top = el(

            "div",

            "lq-material-editor-top"

        );

        top.append(

            button(

                "← Zurück",

                "lq-material-secondary",

                showList

            ),

            button(

                "Bearbeiten",

                "lq-material-primary",

                () => openSummaryEditor(material)

            )

        );

        const paper = el(

            "article",

            "lq-summary-paper lq-summary-reader"

        );

        const title = el(

            "h2",

            "lq-summary-title",

            material.title

        );

        paper.append(title);

        if (material.subject) {

            paper.append(

                el("small", "", material.subject)

            );

        }

        const body = el(
            "div", "lq-summary-body"
        );

        renderFormatted(

            body,

            summaryText(material)

        );

        paper.append(body);

       root.append(top, paper);

const gardenUserId = account;
const gardenView = view;
const gardenRunId = crypto.randomUUID();

let gardenCounted = false;

const learnedBtn = button(
    "✓ Als gelernt markieren",
    "lq-material-primary",
    () => {

        if (
            gardenCounted ||
            !current(gardenView, gardenUserId) ||
            root.hidden
        ) return;

        gardenCounted = true;

        learnedBtn.disabled = true;

        learnedBtn.textContent =
            "✓ Lerneinheit abgeschlossen";

        document.dispatchEvent(
            new CustomEvent("learnique-learning-completed", {
                detail: {
                    userId: gardenUserId,
                    id: gardenRunId
                }
            })
        );

    }
);

learnedBtn.disabled = !summaryText(material).trim();

const gardenActions = el(
    "div",
    "lq-material-actions"
);

gardenActions.append(learnedBtn);

root.append(gardenActions);

    }

    // ========================================
    // DASHBOARD VERBINDUNG
    // ========================================

    function update() {

        const nextUser = dashboard.hidden

            ? null

            : getUser()?.id || null;

        const nextPage = !nextUser || subpage.hidden

            ? ""

            : document.querySelector(

                ".workspace-nav.active"

            )?.dataset.page || "";

        const accountChanged =
            nextUser !== account;

        if (accountChanged) {

            account = nextUser;

            revision++;

            view++;

            items = [];

            loading = false;

            loadError = "";

            mode = "list";

            updateOverview();

        }

        if (accountChanged || nextPage !== page) {

            page = nextPage;

            view++;

            mode = "list";

            const visible =

                !!account &&

                (

                    page === "cards" ||

                    page === "library" ||

                 page === "summaries" ||
page === "quiz"

                );

            root.hidden = !visible;

            description.hidden = visible;

            root.replaceChildren();

            if (visible) renderList();

        }

        if (accountChanged && account) {

            void loadMaterials();

        }

    }

    const observer = new MutationObserver(update);

    observer.observe(dashboard, {

        attributes: true,

        attributeFilter: ["hidden"]

    });

    observer.observe(subpage, {

        attributes: true,

        attributeFilter: ["hidden"]

    });

    observer.observe($("subpageTitle"), {

        childList: true

    });

       update();

    document.addEventListener(
        "learnique-materials-changed",
        () => {

            if (account && scope()) {

                void loadMaterials();

            }

        }
    );

}