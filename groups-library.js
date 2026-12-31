import { supabase } from "./supabase.js";
import { mountGroupFiles } from "./groups-files.js";
const kinds = {
    flashcards: "Karteikarten",
    summary: "Zusammenfassung",
    quiz: "Quiz"
};

export function mountGroupLibrary(
    parent, group, userId, isCurrent, locked = false
) {
    const section = document.createElement("section");

    section.className = "lq-group-library";
    parent.append(section);

    let materials = [], own = [];
    let mode = "list", filter = "all", selected = "";
    let ready = false, busy = false, message = "";
    let opened = null, index = 0, revealed = false;
    let feedback = null, score = 0, finished = false;

    const active = () =>
        section.isConnected && isCurrent();

    function el(tag, cls, value) {
        const node = document.createElement(tag);

        if (cls) node.className = cls;

        if (value !== undefined) node.textContent = value;

        return node;
    }

    function button(label, cls, action) {
        const b = el("button", cls, label);

        b.type = "button";
        b.disabled = busy || locked;

        b.addEventListener("click", () => {
            if (active() && !busy && !locked) action();
        });

        return b;
    }

    function note(value) {
        const p = el("p", "lq-groups-message", value);

        p.setAttribute("role", "status");

        section.append(p);
    }


    // GETEILTE MATERIALIEN LADEN

    async function readList() {

        const { data, error } = await supabase.rpc(
            "learnique_group_material_list",
            { p_group_id: group.id }
        );

        if (error || !data?.ok) {
            throw Error(
                error?.message ||
                data?.message ||
                "Bibliothek nicht verfügbar."
            );
        }

        if (!active()) return;

        materials = Array.isArray(data.materials)
            ? data.materials
            : [];

        ready = true;
    }

    async function load() {

        if (!active() || busy || locked) return;

        busy = true;
        ready = false;
        opened = null;
        mode = "list";

        message = "Lernmaterialien werden geladen …";

        draw();

        try {

            await readList();

            if (active()) message = "";

        } catch (error) {

            console.error(
                "Learnique Gruppenbibliothek:",
                error.message
            );

            if (active()) {
                message =
                    "Die Gruppenbibliothek konnte nicht geladen werden.";
            }

        } finally {

            busy = false;

            if (active()) draw();
        }
    }


    // EIGENE LERNMATERIALIEN AUSWÄHLEN

    async function chooseMaterial() {

        if (!active() || busy || !ready || locked) return;

        busy = true;
        own = [];
        selected = "";
        mode = "share";

        message = "Deine Bibliothek wird geladen …";

        draw();

        try {

            const found = [];

            for (let start = 0; ; start += 100) {

                if (!active()) return;

                const { data, error } =
                    await supabase.from("learnique_materials")

                        .select("id,title,subject,kind")

                        .eq("user_id", userId)

                        .in("kind", Object.keys(kinds))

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

            if (!active()) return;

            const shared = new Set(
                materials.map(m => m.id)
            );

            own = found.filter(
                m => !shared.has(m.id)
            );

            message = "";

        } catch (error) {

            console.error(
                "Learnique eigene Materialien:",
                error.message
            );

            if (active()) {

                message =
                    "Deine Materialien konnten nicht geladen werden.";

                mode = "list";
            }

        } finally {

            busy = false;

            if (active()) draw();
        }
    }


    // MATERIAL TEILEN ODER FREIGABE AUFHEBEN

    async function change(action, id) {

        if (
            !active() ||
            busy ||
            locked ||
            !ready ||
            !id
        ) return;

        busy = true;
        message = "Änderung wird gespeichert …";

        draw();

        try {

            const { data, error } = await supabase.rpc(

                "learnique_group_material_action",

                {
                    p_action: action,
                    p_group_id: group.id,
                    p_material_id: id
                }

            );

            if (error) throw error;

            if (!active()) return;

            if (!data?.ok) {

                message = data?.message ||
                    "Diese Aktion ist nicht möglich.";

                return;
            }

            message = data.message ||
                "Änderung gespeichert.";

            mode = "list";
            own = [];
            selected = "";
            opened = null;
            ready = false;

            try {

                await readList();

            } catch (error) {

                console.error(
                    "Learnique Materialliste:",
                    error.message
                );

                if (active()) {

                    message =
                        "Änderung gespeichert. Bitte lade die Bibliothek erneut.";
                }
            }

        } catch (error) {

            console.error(
                "Learnique Teilen:",
                error.message
            );

            if (active()) {

                message =
                    "Die Änderung konnte nicht gespeichert werden.";
            }

        } finally {

            busy = false;

            if (active()) draw();
        }
    }


    // MATERIAL ÖFFNEN

    async function openMaterial(id) {

        if (!active() || busy || locked || !ready) return;

        busy = true;

        message = "Lernmaterial wird geöffnet …";

        draw();

        try {

            const { data, error } = await supabase.rpc(

                "learnique_group_material_open",

                {
                    p_group_id: group.id,
                    p_material_id: id
                }

            );

            if (error || !data?.ok || !data.material) {

                throw Error(
                    error?.message ||
                    data?.message ||
                    "Material nicht verfügbar."
                );
            }

            if (!active()) return;

            opened = data.material;
startGardenRound();

            mode = "view";
            index = 0;
            revealed = false;
            feedback = null;
            score = 0;
            finished = false;
            message = "";

        } catch (error) {

            console.error(
                "Learnique Material öffnen:",
                error.message
            );

            if (active()) {

                message =
                    "Dieses Material ist nicht verfügbar.";
            }

        } finally {

            busy = false;

            if (active()) draw();
        }
    }


    // KREATIVE MATERIAL-ILLUSTRATIONEN

    function art(kind) {

        const wrap = el(

            "div",

            "lq-group-material-art " +

                (kind === "flashcards"
                    ? "cards"
                    : kind)

        );

        wrap.setAttribute("aria-hidden", "true");

        const sheet = el(
            "div", "lq-group-sheet front"
        );

        if (kind === "flashcards") {

            wrap.append(

                el("div", "lq-group-sheet back"),

                el("div", "lq-group-sheet middle")

            );
        }

        sheet.append(

            el(

                "span",

                "lq-group-sheet-title",

                kind === "quiz"
                    ? "Quiz"
                    : kind === "summary"
                        ? "Notes"
                        : "Q & A"

            )
        );

        if (kind === "quiz") {

            sheet.append(

                el("span",
                    "lq-group-quiz-option", "○ A"),

                el("span",
                    "lq-group-quiz-option correct", "✓ B")

            );

        } else {

            sheet.append(

                el("span", "lq-group-sheet-line"),

                el("span", "lq-group-sheet-line short")

            );

            if (kind === "summary") {

                sheet.append(
                    el("span", "lq-group-sheet-line")
                );
            }
        }

        wrap.append(

            sheet,

            el("span", "lq-group-sparkle", "✧")

        );

        return wrap;
    }


    // GEMEINSAME BIBLIOTHEK

    function listView() {

        const filters = el("div", "lq-group-filters");

        [

            ["all", "Alle"],

            ["flashcards", "Karteikarten"],

            ["summary", "Zusammenfassungen"],

           ["quiz", "Quizze"],
["files", "Dateien"]

        ].forEach(([key, label]) => {

            const b = button(

                label,

                "lq-group-filter" +
                    (filter === key ? " active" : ""),

                () => {

                    filter = key;

                    draw();
                }
            );

            b.setAttribute(
                "aria-pressed",
                String(filter === key)
            );

            filters.append(b);

        });

        section.append(filters);
        if (filter === "files") return;

        const visible = materials.filter(
            m => filter === "all" || m.kind === filter
        );

        if (!visible.length) {

            const empty = el("div", "lq-group-empty");

            empty.append(

                art("flashcards"),

                el("p", "", materials.length

                    ? "Keine Materialien in diesem Filter."

                    : "Noch keine geteilten Lernmaterialien.")

            );

            section.append(empty);

            return;
        }

        const grid = el(
            "div", "lq-group-material-grid"
        );

        visible.forEach(m => {

            const card = el(
                "article", "lq-group-material-card"
            );

            const copy = el(
                "div", "lq-group-material-content"
            );

            copy.append(

                el("h4", "", m.title),

                el("p", "",
                    kinds[m.kind] || "Lernmaterial")

            );

            if (m.subject) {

                copy.append(
                    el("p", "", m.subject)
                );

            }

            copy.append(

                el("p", "",
                    "Geteilt von @" + m.shared_by_username)

            );

            const actions = el(
                "div", "lq-groups-actions"
            );

            actions.append(

                button(

                    "Öffnen",

                    "lq-groups-primary",

                    () => openMaterial(m.id)

                )

            );

            if (m.can_unshare) {

                actions.append(

                    button(

                        "Freigabe aufheben",

                        "lq-groups-secondary",

                        () => {

                            if (confirm(
                                "Dieses Material aus der Gruppe entfernen? Das Original bleibt erhalten."
                            )) {

                                void change(
                                    "unshare",
                                    m.id
                                );
                            }
                        }
                    )
                );
            }

            copy.append(actions);

            card.append(art(m.kind), copy);

            grid.append(card);
        });

        section.append(grid);
    }


    // FORMULAR ZUM TEILEN

    function shareView() {

        const form = el("form", "lq-groups-form");

        form.append(
            el("h4", "", "Material teilen")
        );

        if (!own.length) {

            form.append(
                el("p", "",
                    "Keine weiteren eigenen Lernmaterialien zum Teilen.")
            );

        } else {

            const label = el(

                "label",

                "lq-groups-field",

                "Material aus deiner Bibliothek"

            );

            const select = el("select");

            select.required = true;
            select.disabled = busy || locked;

            const placeholder = el(
                "option", "", "Material auswählen"
            );

            placeholder.value = "";

            select.append(placeholder);

            own.forEach(m => {

                const option = el(

                    "option",

                    "",

                    m.title + " · " + kinds[m.kind]

                );

                option.value = m.id;

                select.append(option);
            });

            select.value = selected;

            select.addEventListener("change", () => {
                selected = select.value;
            });

            label.append(select);

            form.append(

                label,

                el("p", "",
                    "Alle berechtigten Gruppenmitglieder können dieses Material sehen. Spätere Änderungen am Original werden ebenfalls sichtbar.")

            );

            const submit = el(

                "button",

                "lq-groups-primary",

                "Mit Gruppe teilen"

            );

            submit.type = "submit";
            submit.disabled = busy || locked;

            form.append(submit);
        }

        form.append(

            button(

                "Abbrechen",

                "lq-groups-secondary",

                back

            )

        );

        form.addEventListener("submit", event => {

            event.preventDefault();

            if (own.some(m => m.id === selected)) {

                void change("share", selected);

            }
        });

        section.append(form);
    }


    // ZURÜCK ZUR GRUPPENBIBLIOTHEK

    function back() {

        mode = "list";
        opened = null;
        own = [];
        selected = "";
        message = "";

        void load();
    }

    function addText(parent, value) {

        const p = el(

            "p",

            "lq-group-reading-text",

            typeof value === "string" ? value : ""

        );

        parent.append(p);

        return p;
    }


    // GETEILTE KARTEIKARTEN LERNEN

  let gardenRunId = null;
let gardenCounted = false;

const gardenSeenCards = new Set();

function startGardenRound() {

    gardenRunId = crypto.randomUUID();
    gardenCounted = false;

    gardenSeenCards.clear();
}

function completeGardenRound() {

    if (
        !active() ||
        busy ||
        locked ||
        !opened ||
        !gardenRunId ||
        gardenCounted
    ) return;

    gardenCounted = true;

    document.dispatchEvent(
        new CustomEvent("learnique-learning-completed", {
            detail: {
                userId: userId,
                id: gardenRunId
            }
        })
    );
}

function flashcards(panel) {

    const raw = opened.content?.cards;

    const cards = Array.isArray(raw)
        ? raw.filter(c =>
            typeof c?.front === "string" &&
            typeof c?.back === "string"
        )
        : [];

    if (!cards.length) {

        panel.append(
            el("p", "", "Keine Karteikarten vorhanden.")
        );

        return;
    }

    if (revealed) {
        gardenSeenCards.add(index);
    }

    panel.append(
        el("p", "", "Karte " + (index + 1) + " von " + cards.length)
    );

    const surface = el("div", "lq-group-study-card");

    surface.append(
        el("small", "", revealed ? "Antwort" : "Frage")
    );

    addText(
        surface,
        revealed ? cards[index].back : cards[index].front
    );

    panel.append(surface);

    const actions = el("div", "lq-groups-actions");

    const prev = button(
        "← Zurück",
        "lq-groups-secondary",
        () => {
            index--;
            revealed = false;
            draw();
        }
    );

    prev.disabled = index === 0;

    const next = button(
        "Weiter →",
        "lq-groups-secondary",
        () => {
            index++;
            revealed = false;
            draw();
        }
    );

    next.disabled = index === cards.length - 1;

    actions.append(
        prev,
        button(
            revealed ? "Frage anzeigen" : "Antwort anzeigen",
            "lq-groups-primary",
            () => {
                revealed = !revealed;
                draw();
            }
        ),
        next
    );

    panel.append(actions);

    panel.append(
        el("p", "", gardenSeenCards.size + " von " +
            cards.length + " Antworten angesehen")
    );

    const finishBtn = button(

        gardenCounted
            ? "✓ Lerneinheit abgeschlossen"
            : "✓ Durchgang abschließen",

        "lq-groups-primary",

        () => {

            if (gardenSeenCards.size !== cards.length) return;

            completeGardenRound();
            draw();
        }
    );

    finishBtn.disabled =
        busy ||
        locked ||
        gardenCounted ||
        gardenSeenCards.size !== cards.length;

    panel.append(finishBtn);

    if (gardenCounted) {

        panel.append(
            button(
                "Noch einmal lernen",
                "lq-groups-secondary",
                () => {

                    startGardenRound();

                    index = 0;
                    revealed = false;

                    draw();
                }
            )
        );
    }
}

    function correctIndices(q) {
    const values = Array.isArray(q?.correct_indices)
        ? q.correct_indices
        : [q?.correct];

    if (!Array.isArray(q?.choices) || !values.length ||
        values.some(i => !Number.isInteger(i) ||
            i < 0 || i >= q.choices.length)) {
        return [];
    }

    return [...new Set(values)].sort((a, b) => a - b);
}

function questions() {
    const raw = opened.content?.questions;

    if (!Array.isArray(raw)) return [];

    return raw.filter(q => {
        if (typeof q?.question !== "string") return false;

        if (q.type === "multiple") {
            return Array.isArray(q.choices) &&
                q.choices.length >= 2 &&
                q.choices.every(c => typeof c === "string") &&
                correctIndices(q).length > 0;
        }

        if (q.type === "boolean") {
            return typeof q.answer === "boolean";
        }

        return q.type === "open" &&
            typeof q.answer === "string";
    });
}

function quiz(panel) {
    const items = questions();

    if (!items.length) {
        panel.append(el("p", "", "Keine Quizfragen vorhanden."));
        return;
    }

    if (finished) {
    completeGardenRound();
        panel.append(
            el("h4", "", "Quiz abgeschlossen!"),
            el("p", "", score + " von " + items.length + " richtig"),
           button("Nochmal starten", "lq-groups-primary", () => {
    startGardenRound();
                index = 0;
                score = 0;
                feedback = null;
                revealed = false;
                finished = false;
                draw();
            })
        );
        return;
    }

    const q = items[index];
    const correct = correctIndices(q);

    const answer = q.type === "multiple"
        ? correct.map(i => q.choices[i]).join(", ")
        : q.type === "boolean"
            ? (q.answer ? "Richtig" : "Falsch")
            : q.answer;

    panel.append(
        el("p", "", "Frage " + (index + 1) + " von " + items.length)
    );

    const surface = el("div", "lq-group-study-card");
    addText(surface, q.question);
    panel.append(surface);

    function check(isCorrect) {
        if (feedback !== null) return;

        feedback = isCorrect;

        if (isCorrect) score++;

        draw();
    }

    if (feedback === null) {
        const options = el("div", "lq-groups-actions");

        if (q.type === "multiple") {

            const picked = new Set();

            const verify = button(
                "Antwort prüfen",
                "lq-groups-primary",
                () => {
                    if (!picked.size) return;

                    check(
                        picked.size === correct.length &&
                        [...picked].every(i => correct.includes(i))
                    );
                }
            );

            verify.disabled = true;

            q.choices.forEach((choice, i) => {

                const control = button(
                    choice,
                    "lq-groups-secondary",
                    () => {

                        if (picked.has(i)) {
                            picked.delete(i);
                        } else {
                            picked.add(i);
                        }

                        const marked = picked.has(i);

                        control.textContent =
                            (marked ? "✓ " : "") + choice;

                        control.className =
                            "lq-groups-secondary" +
                            (marked ? " lq-group-answer-selected" : "");

                        control.setAttribute(
                            "aria-pressed",
                            String(marked)
                        );

                        verify.disabled = !picked.size;
                    }
                );

                control.setAttribute("aria-pressed", "false");

                options.append(control);
            });

            options.append(verify);

        } else if (q.type === "boolean") {

            options.append(
                button("Richtig", "lq-groups-secondary",
                    () => check(q.answer)),
                button("Falsch", "lq-groups-secondary",
                    () => check(!q.answer))
            );

        } else if (!revealed) {

            options.append(
                button("Musterantwort anzeigen",
                    "lq-groups-primary", () => {
                        revealed = true;
                        draw();
                    })
            );

        } else {

            addText(panel, answer);

            options.append(
                button("Gewusst", "lq-groups-primary",
                    () => check(true)),
                button("Nochmal lernen", "lq-groups-secondary",
                    () => check(false))
            );

        }

        panel.append(options);

    } else {

        const result = el("div", "lq-groups-message");

        result.append(
            el("strong", "",
                feedback ? "Richtig!" : "Noch nicht ganz."),
            el("p", "", "Richtige Antwort: " + answer)
        );

        if (typeof q.explanation === "string" && q.explanation) {
            addText(result, q.explanation);
        }

        panel.append(
            result,
            button(
                index === items.length - 1
                    ? "Auswertung"
                    : "Nächste Frage →",
                "lq-groups-primary",
                () => {

                    if (index === items.length - 1) {
                        finished = true;
                    } else {
                        index++;
                    }

                    feedback = null;
                    revealed = false;
                    draw();
                }
            )
        );
    }
}

    function view() {

        const panel = el(
            "div", "lq-group-management"
        );

        panel.append(

            button(

                "← Zur Gruppenbibliothek",

                "lq-groups-secondary",

                back

            ),

            el("h4", "", opened.title)

        );

        if (opened.kind === "summary") {

        addText(panel, opened.content?.text);

const learnedBtn = button(

    gardenCounted
        ? "✓ Lerneinheit abgeschlossen"
        : "✓ Als gelernt markieren",

    "lq-groups-primary",

    () => {
        completeGardenRound();
        draw();
    }
);

learnedBtn.disabled =
    busy ||
    locked ||
    gardenCounted ||
    typeof opened.content?.text !== "string" ||
    !opened.content.text.trim();

panel.append(learnedBtn);   

        } else if (opened.kind === "flashcards") {

            flashcards(panel);

        } else if (opened.kind === "quiz") {

            quiz(panel);

        }

        section.append(panel);
    }


    // BIBLIOTHEK ZEICHNEN

    function draw() {

        if (!active()) return;

        section.replaceChildren();

        const heading = el(
            "div", "lq-group-library-heading"
        );

        heading.append(
            el("h4", "", "Gemeinsame Bibliothek")
        );

        if (ready && mode === "list") {

            heading.append(

                button(

                    "+ Material teilen",

                    "lq-groups-primary",

                    chooseMaterial

                )

            );
        }

        section.append(heading);

        if (message) note(message);

        if (locked) return;

        if (busy) return;

        if (!ready) {

            section.append(

                button(

                    "Erneut laden",

                    "lq-groups-secondary",

                    load

                )
            );

            return;
        }

        if (mode === "share") {

            shareView();

        } else if (mode === "view" && opened) {

            view();

        } else {

           listView();

if (filter === "all" || filter === "files") {

    mountGroupFiles(
        section,
        group,
        active,
        locked
    );

}

        }
    }

    queueMicrotask(() => {

        if (!active()) return;

        if (locked) {

            draw();

        } else {

            void load();

        }

    });

}