import { supabase } from "./supabase.js";

const FAVORITES = "learnique_method_favorites";
const RESULTS = "learnique_method_results";

// LERNMETHODEN

const METHODS = [
    {
        id: "active-recall",
        name: "Active Recall",
        symbol: "↺",
        category: "Merken",
        subjects: ["Alle Fächer"],
        description: "Rufe Wissen aus dem Gedächtnis ab, statt den Text erneut zu lesen.",
        steps: [
            "Lerne einen kleinen Abschnitt.",
            "Decke deine Unterlagen ab.",
            "Beantworte Fragen aus dem Kopf.",
            "Kontrolliere deine Antworten und wiederhole Lücken."
        ],
        example: "Biologie: Erkläre ohne Lernzettel die Phasen der Mitose."
    },
    {
        id: "spaced-repetition",
        name: "Spaced Repetition",
        symbol: "◷",
        category: "Merken",
        subjects: ["Alle Fächer"],
        description: "Verteile Wiederholungen über mehrere Tage, statt alles auf einmal zu lernen.",
        steps: [
            "Lerne einen kleinen Inhalt.",
            "Wiederhole ihn am nächsten Tag.",
            "Vergrößere bei sicheren Antworten den Abstand.",
            "Wiederhole unsichere Inhalte früher."
        ],
        example: "Latein: Wiederhole Vokabeln heute, morgen und einige Tage später."
    },
    {
        id: "flashcards",
        name: "Karteikarten",
        symbol: "▤",
        category: "Merken",
        subjects: ["Sprachen", "Biologie", "Geschichte", "Geografie"],
        description: "Trainiere Begriffe und Fakten mit einer Frage pro Karte.",
        steps: [
            "Schreibe eine Frage auf die Vorderseite.",
            "Notiere die Antwort hinten.",
            "Antworte, bevor du umdrehst.",
            "Wiederhole besonders unsichere Karten."
        ],
        example: "Geschichte: Vorderseite „Was ist eine Polis?“, Rückseite „Ein griechischer Stadtstaat.“"
    },
    {
        id: "feynman",
        name: "Feynman-Methode",
        symbol: "✧",
        category: "Verstehen",
        subjects: ["Alle Fächer"],
        description: "Erkläre einen Sachverhalt in einfachen Worten und erkenne dabei Wissenslücken.",
        steps: [
            "Wähle ein Thema.",
            "Erkläre es in eigenen Worten.",
            "Prüfe unklare Stellen in deinen Unterlagen.",
            "Verbessere deine Erklärung mit einem Beispiel."
        ],
        example: "Mathematik: Erkläre, was die Steigung einer Geraden bedeutet."
    },
    {
        id: "mindmap",
        name: "Mindmapping",
        symbol: "✳",
        category: "Verstehen",
        subjects: ["Biologie", "Geschichte", "Geografie", "Sprachen"],
        description: "Ordne Zusammenhänge in einer verzweigten Übersicht.",
        steps: [
            "Schreibe das Hauptthema in die Mitte.",
            "Ergänze wichtige Nebenbegriffe.",
            "Verbinde zusammenhängende Ideen.",
            "Erkläre die Verbindungen aus dem Kopf."
        ],
        example: "Biologie: Erstelle eine Mindmap zur Zelle mit Organellen und ihren Aufgaben."
    },
    {
        id: "blurting",
        name: "Blurting",
        symbol: "≋",
        category: "Merken",
        subjects: ["Alle Fächer"],
        description: "Notiere aus dem Gedächtnis, was du zu einem Thema weißt.",
        steps: [
            "Lies einen kurzen Lernabschnitt.",
            "Lege die Unterlagen weg.",
            "Schreibe auf, woran du dich erinnerst.",
            "Ergänze fehlende Punkte nach der Kontrolle."
        ],
        example: "Geschichte: Schreibe alles auf, was du über die athenische Demokratie weißt."
    },
    {
        id: "practice",
        name: "Übungsaufgaben",
        symbol: "✓",
        category: "Anwenden",
        subjects: ["Mathematik", "Sprachen", "Informatik", "Biologie"],
        description: "Wende dein Wissen eigenständig auf Aufgaben an und überprüfe den Lösungsweg.",
        steps: [
            "Wähle Aufgaben passend zum Lernstoff.",
            "Löse sie ohne Musterlösung.",
            "Vergleiche danach deine Lösung.",
            "Übe ähnliche Aufgaben zu deinen Fehlern."
        ],
        example: "Mathematik: Löse mehrere Bruchgleichungen und kontrolliere deine Definitionsmengen."
    },
    {
        id: "interleaving",
        name: "Interleaving",
        symbol: "⇄",
        category: "Anwenden",
        subjects: ["Mathematik", "Sprachen", "Informatik"],
        description: "Mische verwandte Aufgabentypen, um die passende Vorgehensweise auswählen zu üben.",
        steps: [
            "Übe zunächst die Grundverfahren.",
            "Mische verschiedene Aufgabentypen.",
            "Entscheide selbst, welches Verfahren passt.",
            "Kontrolliere die Ergebnisse."
        ],
        example: "Französisch: Mische Aufgaben zum Passé composé und Imparfait."
    },
    {
        id: "cornell",
        name: "Cornell-Methode",
        symbol: "▥",
        category: "Organisieren",
        subjects: ["Alle Fächer"],
        description: "Gliedere Notizen in Stichworte, Lerninhalt und eine kurze Zusammenfassung.",
        steps: [
            "Teile eine Seite in Fragen, Notizen und Zusammenfassung.",
            "Notiere die wichtigsten Informationen.",
            "Formuliere links Fragen zum Inhalt.",
            "Decke die Notizen ab und beantworte die Fragen."
        ],
        example: "Geografie: Notiere Merkmale der Klimazonen und passende Fragen."
    },
    {
        id: "pomodoro",
        name: "Pomodoro-Technik",
        symbol: "◴",
        category: "Organisieren",
        subjects: ["Alle Fächer"],
        description: "Plane überschaubare Lernabschnitte mit regelmäßigen Pausen.",
        steps: [
            "Wähle eine konkrete Aufgabe.",
            "Stelle einen passenden Timer, zum Beispiel 25 Minuten.",
            "Arbeite bis zum Ende der Einheit.",
            "Mache eine kurze Pause und passe die Dauer bei Bedarf an."
        ],
        example: "Lerne einen Abschnitt für den nächsten Test und lege anschließend eine Pause ein."
    },
    {
        id: "self-test",
        name: "Selbsttests",
        symbol: "?",
        category: "Anwenden",
        subjects: ["Alle Fächer"],
        description: "Teste dein Wissen mit Quizzen oder prüfungsähnlichen Fragen.",
        steps: [
            "Erstelle passende Fragen.",
            "Beantworte sie ohne nachzusehen.",
            "Kontrolliere die Lösungen.",
            "Wiederhole die Themen, bei denen du unsicher warst."
        ],
        example: "Erstelle in Learnique ein Quiz und wiederhole die falsch beantworteten Fragen."
    },
    {
        id: "dual-coding",
        name: "Dual Coding",
        symbol: "◇",
        category: "Verstehen",
        subjects: ["Biologie", "Geografie", "Geschichte", "Mathematik"],
        description: "Verbinde eine schriftliche Erklärung mit einer passenden Abbildung.",
        steps: [
            "Wähle einen Prozess oder Zusammenhang.",
            "Zeichne eine einfache Skizze.",
            "Beschrifte sie mit den wichtigsten Begriffen.",
            "Erkläre anschließend die Skizze ohne Vorlage."
        ],
        example: "Biologie: Zeichne eine Pflanzenzelle und beschrifte ihre Organellen."
    }
];

// FRAGEN FÜR DEN LERNMETHODEN-TEST

const QUESTIONS = [
    {
        question: "Was möchtest du gerade lernen?",
        choices: [
            ["Vokabeln, Begriffe und Fakten", ["flashcards", "active-recall", "spaced-repetition"]],
            ["Ein schwieriges Thema verstehen", ["feynman", "mindmap", "dual-coding"]],
            ["Aufgaben selbstständig lösen", ["practice", "interleaving", "self-test"]],
            ["Meine Unterlagen ordnen", ["cornell", "mindmap", "pomodoro"]]
        ]
    },
    {
        question: "Was fällt dir gerade schwer?",
        choices: [
            ["Ich vergesse Gelerntes schnell.", ["spaced-repetition", "active-recall", "flashcards"]],
            ["Ich kann Zusammenhänge noch nicht erklären.", ["feynman", "dual-coding", "mindmap"]],
            ["Ich weiß nicht, welche Lösungsmethode passt.", ["practice", "interleaving", "self-test"]],
            ["Ich verliere beim Lernen den Überblick.", ["cornell", "pomodoro", "mindmap"]]
        ]
    },
    {
        question: "Wie viel Zeit hast du bis zur nächsten Überprüfung?",
        choices: [
            ["Heute nur eine kurze Lerneinheit", ["active-recall", "blurting", "pomodoro"]],
            ["Einige Tage", ["spaced-repetition", "practice", "self-test"]],
            ["Eine Woche oder länger", ["spaced-repetition", "interleaving", "cornell"]]
        ]
    },
    {
        question: "Welche Unterlagen hast du?",
        choices: [
            ["Vokabellisten oder Fachbegriffe", ["flashcards", "spaced-repetition", "active-recall"]],
            ["Lange Texte und Lernzettel", ["cornell", "blurting", "feynman"]],
            ["Formeln und Übungsaufgaben", ["practice", "interleaving", "self-test"]],
            ["Abbildungen und Diagramme", ["dual-coding", "mindmap", "feynman"]]
        ]
    },
    {
        question: "Woran möchtest du deinen Fortschritt erkennen?",
        choices: [
            ["Ich kann Fragen ohne Hilfe beantworten.", ["active-recall", "self-test", "flashcards"]],
            ["Ich kann ein Thema verständlich erklären.", ["feynman", "dual-coding", "blurting"]],
            ["Ich kann neue Aufgaben richtig lösen.", ["practice", "interleaving", "self-test"]],
            ["Ich habe einen guten Überblick und klare Notizen.", ["cornell", "mindmap", "pomodoro"]]
        ]
    }
];

const findMethod = id => METHODS.find(method => method.id === id);

// LERNMETHODEN INITIALISIEREN

export function initMethods(getUser) {

    const dashboard = document.getElementById("dashboard");
    const subpage = document.getElementById("subpage");

    if (document.getElementById("methodsArea")) return;

    const style = document.createElement("link");

    style.rel = "stylesheet";

    style.href = new URL(
        "./methods.css",
        import.meta.url
    ).href;

    document.head.append(style);

    function el(tag, cls, text) {

        const node = document.createElement(tag);

        if (cls) node.className = cls;

        if (text !== undefined) node.textContent = text;

        return node;

    }

    function button(text, cls, action) {

        const node = el("button", cls, text);

        node.type = "button";

        node.addEventListener("click", action);

        return node;

    }

    const root = el("section");

    root.id = "methodsArea";

    root.hidden = true;

    subpage.append(root);

    let state = null;

    // BENUTZERKONTO

    function valid(ctx) {

        return state === ctx &&
            ctx.userId === getUser()?.id &&
            !dashboard.hidden;

    }

    function renderIfVisible(ctx) {

        if (valid(ctx) && !root.hidden) {

            render(ctx);

        }

    }

    function makeState(userId) {

        return {

            userId,

            tab: "discover",

            detail: null,

            category: "",

            subject: "",

            search: "",

            favorites: new Set(),

            history: [],

            ready: false,

            loading: false,

            busy: false,

            message: "",

            question: 0,

            scores: {},

            result: null

        };

    }

    // GESPEICHERTE DATEN LADEN

    async function load(ctx) {

        if (!valid(ctx) || ctx.loading || ctx.busy) return;

        ctx.loading = true;
        ctx.ready = false;

        ctx.message =
            "Deine gespeicherten Methoden werden geladen …";

        renderIfVisible(ctx);

        try {

            const [favorites, results] = await Promise.all([

                supabase
                    .from(FAVORITES)
                    .select("method_id")
                    .eq("user_id", ctx.userId),

                supabase
                    .from(RESULTS)
                    .select("id,recommendations,created_at")
                    .eq("user_id", ctx.userId)
                    .order("created_at", { ascending: false })
                    .limit(30)

            ]);

            if (favorites.error) throw favorites.error;

            if (results.error) throw results.error;

            if (!valid(ctx)) return;

            ctx.favorites = new Set(
                (favorites.data || []).map(row => row.method_id)
            );

            ctx.history = results.data || [];

            ctx.ready = true;

            ctx.message = "";

        } catch (error) {

            console.error(
                "Learnique Methoden:",
                error.message
            );

            if (valid(ctx)) {

                ctx.message =
                    "Speicher konnte nicht geladen werden.";

            }

        } finally {

            ctx.loading = false;

            renderIfVisible(ctx);

        }

    }

    // FAVORITEN SPEICHERN UND ENTFERNEN

    async function changeFavorite(ctx, method) {

        if (!valid(ctx) || !ctx.ready || ctx.busy) return;

        const remove = ctx.favorites.has(method.id);

        ctx.busy = true;

        ctx.message = "Favoriten werden gespeichert …";

        renderIfVisible(ctx);

        try {

            const result = remove

                ? await supabase
                    .from(FAVORITES)
                    .delete()
                    .eq("user_id", ctx.userId)
                    .eq("method_id", method.id)

                : await supabase
                    .from(FAVORITES)
                    .insert({
                        user_id: ctx.userId,
                        method_id: method.id
                    });

            if (result.error &&
                (remove || result.error.code !== "23505")) {

                throw result.error;

            }

            if (!valid(ctx)) return;

            if (remove) {

                ctx.favorites.delete(method.id);

            } else {

                ctx.favorites.add(method.id);

            }

            ctx.message = remove

                ? "Aus Favoriten entfernt."

                : "Als Favorit gespeichert.";

        } catch (error) {

            console.error(
                "Learnique Favoriten:",
                error.message
            );

            if (valid(ctx)) {

                ctx.message =
                    "Favorit konnte nicht geändert werden.";

            }

        } finally {

            ctx.busy = false;

            renderIfVisible(ctx);

        }

    }

    // TESTERGEBNIS SPEICHERN

    async function saveResult(ctx) {

        if (!valid(ctx) ||
            !ctx.ready ||
            ctx.busy ||
            !ctx.result ||
            ctx.result.saved) return;

        const result = ctx.result;

        ctx.busy = true;

        ctx.message = "Ergebnis wird gespeichert …";

        renderIfVisible(ctx);

        try {

            const response = await supabase
                .from(RESULTS)
                .insert({

                    user_id: ctx.userId,

                    recommendations: result.ids

                })
                .select("id,recommendations,created_at")
                .single();

            if (response.error) throw response.error;

            if (!valid(ctx)) return;

            result.saved = true;

            ctx.history = [
                response.data,
                ...ctx.history
            ].slice(0, 30);

            ctx.message = "Testergebnis gespeichert.";

        } catch (error) {

            console.error(
                "Learnique Methoden-Test:",
                error.message
            );

            if (valid(ctx)) {

                ctx.message =
                    "Testergebnis konnte nicht gespeichert werden.";

            }

        } finally {

            ctx.busy = false;

            renderIfVisible(ctx);

        }

    }

    // TESTERGEBNIS LÖSCHEN

    async function deleteResult(ctx, id) {

        if (!valid(ctx) ||
            !ctx.ready ||
            ctx.busy ||
            !confirm("Dieses Testergebnis löschen?")) return;

        ctx.busy = true;

        ctx.message = "";

        renderIfVisible(ctx);

        try {

            const response = await supabase
                .from(RESULTS)
                .delete()
                .eq("user_id", ctx.userId)
                .eq("id", id);

            if (response.error) throw response.error;

            if (!valid(ctx)) return;

            ctx.history = ctx.history.filter(
                row => row.id !== id
            );

            ctx.message = "Testergebnis gelöscht.";

        } catch (error) {

            console.error(
                "Learnique Verlauf:",
                error.message
            );

            if (valid(ctx)) {

                ctx.message = "Löschen fehlgeschlagen.";

            }

        } finally {

            ctx.busy = false;

            renderIfVisible(ctx);

        }

    }

    // FAVORITEN-BUTTON

    function favoriteButton(ctx, method) {

        const active = ctx.favorites.has(method.id);

        const control = button(

            active ? "♥" : "♡",

            "lq-method-favorite" +
                (active ? " active" : ""),

            () => changeFavorite(ctx, method)

        );

        control.disabled = !ctx.ready || ctx.busy;

        control.setAttribute(

            "aria-label",

            active
                ? "Favorit entfernen"
                : "Als Favorit speichern"

        );

        control.setAttribute(
            "aria-pressed",
            String(active)
        );

        return control;

    }

    // METHODEN-KARTEN

    function methodCard(ctx, method) {

        const card = el(
            "article",
            "lq-method-card"
        );

        const top = el(
            "div",
            "lq-method-card-top"
        );

        top.append(

            el("span", "lq-method-symbol", method.symbol),

            favoriteButton(ctx, method)

        );

        const subjects = el(
            "div",
            "lq-method-subjects"
        );

        method.subjects.forEach(subject => {

            subjects.append(el("span", "", subject));

        });

        card.append(

            top,

            el("span", "lq-method-category", method.category),

            el("h3", "", method.name),

            el("p", "", method.description),

            subjects,

            button(

                "Methode entdecken →",

                "lq-method-primary",

                () => {

                    ctx.detail = method.id;

                    render(ctx);

                }

            )

        );

        return card;

    }

    // DETAILANSICHT EINER METHODE

    function detail(ctx) {

        const method = findMethod(ctx.detail);

        if (!method) {

            ctx.detail = null;

            render(ctx);

            return;

        }

        const panel = el(
            "article",
            "lq-method-detail"
        );

        const top = el(
            "div",
            "lq-method-card-top"
        );

        top.append(

            button(

                "← Zurück",

                "lq-method-secondary",

                () => {

                    ctx.detail = null;

                    render(ctx);

                }

            ),

            favoriteButton(ctx, method)

        );

        const steps = el("ol");

        method.steps.forEach(step => {

            steps.append(el("li", "", step));

        });

        panel.append(

            top,

            el("span", "lq-method-symbol", method.symbol),

            el("h2", "", method.name),

            el("p", "", method.description),

            el("h3", "", "So funktioniert es"),

            steps,

            el("h3", "", "Beispiel"),

            el("p", "lq-method-example", method.example)

        );

        root.append(panel);

    }

    // FILTER

    function select(label, values, value) {

        const field = el("select");

        field.setAttribute("aria-label", label);

        const first = el("option", "", label);

        first.value = "";

        field.append(first);

        values.forEach(text => {

            const option = el("option", "", text);

            option.value = text;

            field.append(option);

        });

        field.value = value;

        return field;

    }

    // METHODEN ENTDECKEN

    function catalog(ctx) {

        const filters = el(
            "div",
            "lq-method-filters"
        );

        const grid = el(
            "div",
            "lq-method-grid"
        );

        const search = el("input");

        search.type = "search";

        search.placeholder = "Lernmethode suchen …";

        search.setAttribute(
            "aria-label",
            "Lernmethode suchen"
        );

        search.value = ctx.search;

        const category = select(

            "Alle Kategorien",

            [
                "Merken",
                "Verstehen",
                "Anwenden",
                "Organisieren"
            ],

            ctx.category

        );

        const subject = select(

            "Alle Fächer",

            [
                "Mathematik",
                "Sprachen",
                "Biologie",
                "Geschichte",
                "Geografie",
                "Informatik"
            ],

            ctx.subject

        );

        function updateCards() {

            grid.replaceChildren();

            const found = METHODS.filter(method =>

                (!ctx.category ||
                    method.category === ctx.category)

                &&

                (!ctx.subject ||
                    method.subjects.includes(ctx.subject) ||
                    method.subjects.includes("Alle Fächer"))

                &&

                (
                    method.name + " " +
                    method.description + " " +
                    method.category
                ).toLocaleLowerCase("de").includes(
                    ctx.search.trim().toLocaleLowerCase("de")
                )

            );

            if (!found.length) {

                grid.append(

                    el(
                        "p",
                        "lq-method-empty",
                        "Keine passenden Methoden gefunden."
                    )

                );

            } else {

                found.forEach(method => {

                    grid.append(methodCard(ctx, method));

                });

            }

        }

        search.addEventListener("input", () => {

            ctx.search = search.value;

            updateCards();

        });

        category.addEventListener("change", () => {

            ctx.category = category.value;

            updateCards();

        });

        subject.addEventListener("change", () => {

            ctx.subject = subject.value;

            updateCards();

        });

        filters.append(search, category, subject);

        root.append(filters, grid);

        updateCards();

    }

    // FAVORITEN ANZEIGEN

    function favoritesView(ctx) {

        if (!ctx.ready) return;

        const found = METHODS.filter(
            method => ctx.favorites.has(method.id)
        );

        if (!found.length) {

            root.append(

                el(
                    "p",
                    "lq-method-empty",
                    "Noch keine Lieblingsmethoden gespeichert."
                )

            );

            return;

        }

        const grid = el(
            "div",
            "lq-method-grid"
        );

        found.forEach(method => {

            grid.append(methodCard(ctx, method));

        });

        root.append(grid);

    }

    // LERNMETHODEN-TEST STARTEN

    function startTest(ctx) {

        ctx.tab = "test";

        ctx.detail = null;

        ctx.question = 0;

        ctx.scores = {};

        ctx.result = null;

        render(ctx);

    }

    // TEST UND AUSWERTUNG

    function testView(ctx) {

        if (ctx.result) {

            const result = el(
                "section",
                "lq-method-result"
            );

            result.append(

                el(
                    "h2",
                    "",
                    "Deine passenden Lernmethoden"
                ),

                el(
                    "p",
                    "",
                    "Diese Vorschläge passen zu deinen aktuellen Antworten. Probiere aus, was dir bei der Aufgabe hilft."
                )

            );

            root.append(result);

            const grid = el(
                "div",
                "lq-method-grid"
            );

            ctx.result.ids

                .map(findMethod)

                .filter(Boolean)

                .forEach(method => {

                    grid.append(
                        methodCard(ctx, method)
                    );

                });

            root.append(grid);

            const actions = el(
                "div",
                "lq-method-tabs"
            );

            const save = button(

                ctx.result.saved

                    ? "Ergebnis gespeichert ✓"

                    : "Ergebnis speichern",

                "lq-method-primary",

                () => saveResult(ctx)

            );

            save.disabled =
                !ctx.ready ||
                ctx.busy ||
                ctx.result.saved;

            actions.append(

                save,

                button(

                    "Test erneut starten",

                    "lq-method-secondary",

                    () => startTest(ctx)

                )

            );

            root.append(actions);

            return;

        }

        const q = QUESTIONS[ctx.question];

        const panel = el(
            "section",
            "lq-method-test"
        );

        const progress = el("progress");

        progress.max = QUESTIONS.length;

        progress.value = ctx.question;

        panel.append(

            el(
                "p",
                "",
                "Frage " + (ctx.question + 1) +
                " von " + QUESTIONS.length
            ),

            progress,

            el("h3", "", q.question)

        );

        q.choices.forEach(([label, ids]) => {

            panel.append(

                button(

                    label,

                    "lq-method-test-option",

                    () => {

                        ids.forEach((id, index) => {

                            ctx.scores[id] =
                                (ctx.scores[id] || 0) +
                                (index === 0 ? 2 : 1);

                        });

                        ctx.question++;

                        if (ctx.question === QUESTIONS.length) {

                            const recommended = Object
                                .entries(ctx.scores)
                                .sort((a, b) => b[1] - a[1])
                                .slice(0, 3)
                                .map(([id]) => id);

                            ctx.result = {

                                ids: recommended,

                                saved: false

                            };

                        }

                        render(ctx);

                    }

                )

            );

        });

        panel.append(

            button(

                "Neu beginnen",

                "lq-method-secondary",

                () => startTest(ctx)

            )

        );

        root.append(panel);

    }

    // TESTVERLAUF

    function historyView(ctx) {

        if (!ctx.ready) return;

        if (!ctx.history.length) {

            root.append(

                el(
                    "p",
                    "lq-method-empty",
                    "Noch keine Testergebnisse gespeichert."
                )

            );

            return;

        }

        const grid = el(
            "div",
            "lq-method-grid"
        );

        ctx.history.forEach(row => {

            const ids = Array.isArray(row.recommendations)

                ? row.recommendations.filter(id => findMethod(id))

                : [];

            const card = el(
                "article",
                "lq-method-card"
            );

            card.append(

                el(
                    "small",
                    "",
                    new Date(row.created_at)
                        .toLocaleDateString("de-AT")
                ),

                el("h3", "", "Methoden-Test"),

                el(
                    "p",
                    "",
                    ids.map(id => findMethod(id).name)
                        .join(" · ")
                )

            );

            const view = button(

                "Ergebnis ansehen",

                "lq-method-primary",

                () => {

                    ctx.result = {

                        ids,

                        saved: true

                    };

                    ctx.tab = "test";

                    ctx.detail = null;

                    render(ctx);

                }

            );

            view.disabled = !ids.length;

            const remove = button(

                "Löschen",

                "lq-method-secondary",

                () => deleteResult(ctx, row.id)

            );

            remove.disabled = ctx.busy;

            card.append(view, remove);

            grid.append(card);

        });

        root.append(grid);

    }

    // GESAMTEN BEREICH ANZEIGEN

    function render(ctx) {

        if (!valid(ctx) || root.hidden) return;

        root.replaceChildren();

        // STARTBEREICH

        if (ctx.tab === "discover" && !ctx.detail) {

            const hero = el(
                "div",
                "lq-method-hero"
            );

            const copy = el("div");

            copy.append(

                el(
                    "h2",
                    "",
                    "Entdecke deine Lernmöglichkeiten."
                ),

                el(
                    "p",
                    "",
                    "Finde Methoden, die dich beim Verstehen, Merken und Üben unterstützen."
                ),

                button(

                    "Methoden-Test starten →",

                    "lq-method-primary",

                    () => startTest(ctx)

                )

            );

            const art = el(
                "span",
                "lq-method-hero-art",
                "✧"
            );

            art.setAttribute("aria-hidden", "true");

            hero.append(copy, art);

            root.append(hero);

        }

        // NAVIGATION

        const tabs = el(
            "div",
            "lq-method-tabs"
        );

        [

            ["discover", "Entdecken"],

            ["test", "Methoden-Test"],

            ["favorites", "Favoriten"],

            ["history", "Testverlauf"]

        ].forEach(([id, label]) => {

            const tab = button(

                label,

                "lq-method-tab" +

                    (ctx.tab === id ? " active" : ""),

                () => {

                    ctx.tab = id;

                    ctx.detail = null;

                    render(ctx);

                }

            );

            tab.setAttribute(
                "aria-pressed",
                String(ctx.tab === id)
            );

            tabs.append(tab);

        });

        root.append(tabs);

        // STATUSMELDUNGEN

        if (ctx.message) {

            const message = el(
                "p",
                "lq-method-message",
                ctx.message
            );

            message.setAttribute("role", "status");

            root.append(message);

        }

        if (!ctx.ready && !ctx.loading && !ctx.busy) {

            root.append(

                button(

                    "Speicher erneut laden",

                    "lq-method-secondary",

                    () => load(ctx)

                )

            );

        }

        // BEREICH AUSWÄHLEN

        if (ctx.detail) {

            detail(ctx);

        } else if (ctx.tab === "discover") {

            catalog(ctx);

        } else if (ctx.tab === "test") {

            testView(ctx);

        } else if (ctx.tab === "favorites") {

            favoritesView(ctx);

        } else {

            historyView(ctx);

        }

    }

    // DASHBOARD UND ANMELDUNG ÜBERPRÜFEN

    function update() {

        const userId = dashboard.hidden

            ? null

            : getUser()?.id || null;

        const page = document.querySelector(
            ".workspace-nav.active"
        )?.dataset.page;

        const visible = !!userId &&
            !subpage.hidden &&
            page === "methods";

        const wasVisible = !root.hidden;

        if (state?.userId !== userId) {

            state = userId

                ? makeState(userId)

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

            if (!state.busy && !state.loading) {

                void load(state);

            }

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

    observer.observe(
        document.getElementById("subpageTitle"),
        { childList: true }
    );

    update();

}