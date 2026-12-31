import { supabase } from "./supabase.js";

const TABLE = "learnique_materials";

export function createQuizTools(api) {

    const {
        root, el, button, editorField, scope, current,
        getAccount, beginView, showList, loadMaterials
    } = api;


    // RICHTIGE ANTWORTEN LADEN

    function correctIndices(question) {

        const values = Array.isArray(question?.correct_indices)
            ? question.correct_indices
            : [question?.correct];

        if (
            !Array.isArray(question?.choices) ||
            !values.length ||
            values.some(i =>
                !Number.isInteger(i) ||
                i < 0 ||
                i >= question.choices.length
            )
        ) {
            return [];
        }

        return [...new Set(values)].sort((a, b) => a - b);
    }


    function questionsOf(material) {

        const questions = material?.content?.questions;

        if (!Array.isArray(questions)) return [];

        return questions.filter(q => {

            if (typeof q?.question !== "string") {
                return false;
            }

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


    function selectField(parent, labelText, options, value) {

        const label = el("label", "lq-material-field");

        label.append(el("span", "", labelText));

        const select = el("select", "");

        options.forEach(([key, text]) => {

            const option = el("option", "", text);

            option.value = key;

            select.append(option);
        });

        select.value = value;

        label.append(select);

        parent.append(label);

        return select;
    }


    // QUIZ ERSTELLEN UND BEARBEITEN

    function openEditor(material = null) {

        if (!scope() || root.hidden) return;

        const token = beginView("editor");

        const user = getAccount();

        const id = material?.id || crypto.randomUUID();

        root.replaceChildren();

        const form = el(
            "form",
            "lq-material-editor lq-quiz-editor"
        );

        const header = el(
            "div",
            "lq-material-editor-top"
        );

        header.append(

            el("h3", "",
                material
                    ? "Quiz bearbeiten"
                    : "Neues Quiz"),

            button(
                "Abbrechen",
                "lq-material-secondary",
                showList
            )
        );

        form.append(header);

        const title = editorField(
            form, "Titel", "input",
            material?.title, 100, true
        );

        title.placeholder = "z. B. Antikes Griechenland";

        const subject = editorField(
            form, "Fach (optional)", "input",
            material?.subject, 80, false
        );

        subject.placeholder = "z. B. Geschichte";

        const list = el("div", "lq-card-rows");

        form.append(list);

        let rows = [];


        function addQuestion(original = null) {

            if (rows.length >= 50) return;

            const card = el(
                "section",
                "lq-editor-card lq-quiz-question"
            );

            const top = el("div", "lq-editor-card-top");

            const label = el("strong", "", "");

            const remove = button(

                "Entfernen",

                "lq-material-delete",

                () => {

                    if (rows.length <= 1) return;

                    rows = rows.filter(
                        row => row.card !== card
                    );

                    card.remove();

                    updateNumbers();
                }
            );

            top.append(label, remove);

            card.append(top);

            const type = selectField(

                card,

                "Fragetyp",

                [
                    ["multiple", "Multiple Choice"],
                    ["boolean", "Richtig oder falsch"],
                    ["open", "Offene Frage"]
                ],

                original?.type || "multiple"
            );

            const prompt = editorField(

                card, "Frage", "textarea",
                original?.question, 2000, true

            );

            const answers = el("div", "lq-quiz-answers");

            card.append(answers);

            const explanation = editorField(

                card, "Erklärung (optional)", "textarea",
                original?.explanation, 3000, false

            );

            let fields;


            // ANTWORTMÖGLICHKEITEN

            function renderAnswers(saved = null) {

                answers.replaceChildren();

                if (type.value === "multiple") {

                    answers.append(

                        el("p", "lq-quiz-hint",
                            "Gib 2–4 unterschiedliche Antworten ein. Markiere alle richtigen Antworten.")

                    );

                    const inputs = [];

                    const checks = [];

                    const marked = saved
                        ? correctIndices(saved)
                        : [0];


                    for (let i = 0; i < 4; i++) {

                        const row = el(
                            "div", "lq-quiz-choice-editor"
                        );

                        const check = el("input", "");

                        check.type = "checkbox";

                        check.checked = marked.includes(i);

                        check.setAttribute(

                            "aria-label",

                            "Antwort " + (i + 1) + " ist richtig"

                        );

                        const input = el("input", "");

                        input.type = "text";

                        input.value = saved?.choices?.[i] || "";

                        input.placeholder = "Antwort " + (i + 1);

                        input.maxLength = 1000;

                        input.setAttribute(
                            "aria-label",
                            "Antwort " + (i + 1)
                        );

                        row.append(check, input);

                        answers.append(row);

                        inputs.push(input);

                        checks.push(check);
                    }

                    fields = { inputs, checks };

                } else if (type.value === "boolean") {

                    fields = {

                        answer: selectField(

                            answers,

                            "Richtige Antwort",

                            [
                                ["true", "Richtig"],
                                ["false", "Falsch"]
                            ],

                            saved?.answer === false
                                ? "false"
                                : "true"
                        )
                    };

                } else {

                    fields = {

                        answer: editorField(

                            answers,

                            "Musterantwort",

                            "textarea",

                            saved?.answer,

                            4000,

                            true
                        )
                    };
                }
            }

            renderAnswers(original);

            type.addEventListener(
                "change",
                () => renderAnswers()
            );


            // FRAGE SPEICHERN

            function collect() {

                const question = prompt.value.trim();

                if (!question) {
                    throw new Error("Bitte gib jede Frage ein.");
                }

                const base = {

                    type: type.value,

                    question,

                    explanation: explanation.value.trim()

                };

                if (type.value === "multiple") {

                    const choices = fields.inputs.map(
                        input => input.value.trim()
                    );

                    const chosen = fields.checks

                        .map((check, index) =>
                            check.checked ? index : -1
                        )

                        .filter(i => i >= 0);

                    const included = choices

                        .map((text, index) => ({ text, index }))

                        .filter(c => c.text);

                    if (
                        included.length < 2 ||
                        !chosen.length ||
                        chosen.some(i => !choices[i])
                    ) {

                        throw new Error(
                            "Gib mindestens zwei Antworten ein und markiere mindestens eine richtige, ausgefüllte Antwort."
                        );
                    }

                    if (

                        new Set(
                            included.map(c =>
                                c.text.toLocaleLowerCase("de")
                            )
                        ).size !== included.length

                    ) {

                        throw new Error(
                            "Die Antworten einer Frage müssen unterschiedlich sein."
                        );
                    }

                    const correct = included

                        .map((c, index) =>
                            chosen.includes(c.index)
                                ? index
                                : -1
                        )

                        .filter(i => i >= 0);

                    return {

                        ...base,

                        choices: included.map(c => c.text),

                        correct: correct[0],

                        correct_indices: correct

                    };
                }

                if (type.value === "boolean") {

                    return {

                        ...base,

                        answer: fields.answer.value === "true"

                    };
                }

                const answer = fields.answer.value.trim();

                if (!answer) {

                    throw new Error(
                        "Bitte gib eine Musterantwort für jede offene Frage ein."
                    );
                }

                return { ...base, answer };
            }

            rows.push({ card, label, remove, collect });

            list.append(card);

            updateNumbers();
        }


        function updateNumbers() {

            rows.forEach((row, index) => {

                row.label.textContent = "Frage " + (index + 1);

                row.remove.disabled = rows.length <= 1;

            });

            add.disabled = rows.length >= 50;
        }


        const add = button(

            "＋ Weitere Frage",

            "lq-material-secondary",

            () => addQuestion()

        );

        form.append(add);

        const existing = questionsOf(material);

        if (existing.length) {

            existing.slice(0, 50).forEach(addQuestion);

        } else {

            addQuestion();

        }


        const save = el(
            "button",
            "lq-material-primary",
            "Quiz speichern"
        );

        save.type = "submit";

        const status = el("p", "lq-material-message");

        status.setAttribute("role", "status");

        form.append(save, status);

        let saving = false;


        form.addEventListener("submit", async event => {

            event.preventDefault();

            if (saving || !current(token, user)) return;

            const name = title.value.trim();

            let questions;

            try {

                if (!name) {

                    throw new Error(
                        "Bitte gib deinem Quiz einen Titel."
                    );
                }

                questions = rows.map(row => row.collect());

            } catch (error) {

                status.textContent = error.message;

                return;
            }

            saving = true;

            save.disabled = true;

            status.textContent = "Quiz wird gespeichert …";

            try {

                const data = {

                    title: name,

                    subject: subject.value.trim(),

                    content: { questions },

                    updated_at: new Date().toISOString()

                };

                let result;

                if (material) {

                    result = await supabase.from(TABLE)

                        .update(data)

                        .eq("id", id)

                        .eq("user_id", user)

                        .eq("kind", "quiz")

                        .select("id");


                    if (!result.error && !result.data?.length) {

                        throw new Error("Quiz nicht gefunden.");

                    }

                } else {

                    result = await supabase.from(TABLE)

                        .upsert({

                            ...data,

                            id,

                            user_id: user,

                            kind: "quiz"

                        }, {

                            onConflict: "id"

                        });
                }

                if (result.error) throw result.error;

                if (getAccount() === user && scope()) {

                    if (current(token, user)) showList();

                    await loadMaterials();
                }

            } catch (error) {

                console.error("Learnique Quiz:", error.message);

                if (current(token, user)) {

                    status.textContent =
                        "Speichern fehlgeschlagen. Bitte versuche es erneut.";

                }

            } finally {

                saving = false;

                save.disabled = false;
            }
        });

        root.append(form);

        title.focus();
    }


    // RICHTIGE ANTWORT ANZEIGEN

    function answerLabel(question) {

        if (question.type === "multiple") {

            return correctIndices(question)

                .map(i => question.choices[i])

                .join(", ");

        }

        if (question.type === "boolean") {

            return question.answer ? "Richtig" : "Falsch";

        }

        return question.answer;
    }


    // QUIZ SPIELEN

    function openQuiz(material, review = null) {

        if (!scope() || root.hidden) return;

       const gardenView = beginView("quiz");
const gardenUserId = getAccount();
const gardenRunId = crypto.randomUUID();

let gardenCounted = false;

        const questions = review || questionsOf(material);

        let index = 0;

        let results = [];

        let selected = [];

        let typed = "";

        let stage = "answer";


        function record(correct, answer) {

            results.push({

                question: questions[index],

                correct,

                answer

            });

            stage = "feedback";

            draw();
        }


        function next() {

            index++;

            selected = [];

            typed = "";

            stage = "answer";

            draw();
        }


        function draw() {

            root.replaceChildren();

            const panel = el("section", "lq-quiz-play");

            const header = el(
                "div", "lq-material-editor-top"
            );

            header.append(

                button(
                    "← Zurück",
                    "lq-material-secondary",
                    showList
                ),

                el("h3", "lq-material-heading", material.title)

            );

            panel.append(header);


            // AUSWERTUNG

           if (index >= questions.length) {

    if (
        review === null &&
        questions.length > 0 &&
        results.length === questions.length &&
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

                const count = results.filter(r => r.correct).length;

                const mistakes = results.filter(r => !r.correct);

                const score = el("div", "lq-quiz-result");

                score.append(

                    el("p", "", "Quiz abgeschlossen"),

                    el("strong", "",
                        count + " / " + questions.length),

                    el("p", "", questions.length

                        ? Math.round(count / questions.length * 100) +
                            " % richtig"

                        : "Dieses Quiz enthält noch keine Fragen.")

                );

                panel.append(score);


                if (mistakes.length) {

                    panel.append(

                        el("h3", "lq-material-heading",
                            "Diese Fragen kannst du wiederholen")

                    );

                    mistakes.forEach(entry => {

                        const item = el("div", "lq-quiz-review");

                        item.append(

                            el("strong", "",
                                entry.question.question),

                            el("p", "",
                                "Deine Antwort: " + entry.answer),

                            el("p", "",
                                "Richtige Antwort: " +
                                answerLabel(entry.question))

                        );

                        panel.append(item);
                    });

                    panel.append(

                        button(

                            "Falsche Antworten wiederholen",

                            "lq-material-primary",

                            () => openQuiz(
                                material,
                                mistakes.map(r => r.question)
                            )

                        )
                    );
                }

                panel.append(

                    button(

                        "Quiz erneut starten",

                        "lq-material-secondary",

                        () => openQuiz(material)

                    ),

                    button(

                        "Zur Übersicht",

                        "lq-material-secondary",

                        showList

                    )

                );

                root.append(panel);

                return;
            }


            const q = questions[index];

            const progress = el(
                "progress", "lq-study-progress"
            );

            progress.max = questions.length;

            progress.value = index +
                (stage === "feedback" ? 1 : 0);

            panel.append(

                el("p", "",
                    "Frage " + (index + 1) +
                    " von " + questions.length),

                progress

            );

            const card = el("div", "lq-quiz-card");

            card.append(

                el("small", "", q.type === "multiple"

                    ? "Multiple Choice"

                    : q.type === "boolean"

                        ? "Richtig oder falsch"

                        : "Offene Frage"),

                el("h3", "", q.question)

            );


            // MULTIPLE CHOICE – MEHRERE ANTWORTEN

            if (q.type === "multiple") {

                const correct = correctIndices(q);

                card.append(

                    el("p", "lq-quiz-hint",

                        "Wähle alle Antworten aus, die deiner Meinung nach richtig sind.")

                );

                q.choices.forEach((text, i) => {

                    let cls = "lq-quiz-option";

                    const marked = selected.includes(i);

                    if (stage === "answer" && marked) {

                        cls += " selected";
                    }

                    if (stage === "feedback") {

                        if (correct.includes(i)) {

                            cls += " correct";

                        } else if (marked) {

                            cls += " incorrect";
                        }
                    }

                    const choice = button(

                        (marked ? "✓ " : "") + text,

                        cls,

                        () => {

                            if (stage !== "answer") return;

                            selected = marked

                                ? selected.filter(n => n !== i)

                                : [...selected, i];

                            draw();
                        }
                    );

                    choice.setAttribute(

                        "aria-pressed",

                        String(marked)

                    );

                    choice.disabled = stage !== "answer";

                    card.append(choice);
                });


                if (stage === "answer") {

                    const check = button(

                        "Antwort prüfen",

                        "lq-material-primary",

                        () => {

                            if (
                                !selected.length ||
                                stage !== "answer"
                            ) return;

                            const right =

                                selected.length === correct.length &&

                                selected.every(i =>
                                    correct.includes(i)
                                );

                            record(

                                right,

                                selected.map(i =>
                                    q.choices[i]
                                ).join(", ")

                            );
                        }
                    );

                    check.disabled = !selected.length;

                    card.append(check);
                }


            // RICHTIG ODER FALSCH

            } else if (q.type === "boolean") {

                const correctIndex = q.answer ? 0 : 1;

                ["Richtig", "Falsch"].forEach((text, i) => {

                    let cls = "lq-quiz-option";

                    if (stage === "feedback") {

                        if (i === correctIndex) {

                            cls += " correct";

                        } else if (selected.includes(i)) {

                            cls += " incorrect";
                        }
                    }

                    const choice = button(

                        text,

                        cls,

                        () => {

                            if (stage !== "answer") return;

                            selected = [i];

                            record(i === correctIndex, text);
                        }
                    );

                    choice.disabled = stage !== "answer";

                    card.append(choice);
                });


            // OFFENE FRAGEN

            } else if (stage === "answer") {

                const response = editorField(

                    card,

                    "Deine Antwort",

                    "textarea",

                    typed,

                    4000,

                    true

                );

                const note = el(

                    "p",

                    "lq-quiz-hint",

                    "Bei offenen Fragen vergleichst du deine Antwort selbst mit der Musterantwort."

                );

                const reveal = button(

                    "Musterantwort anzeigen",

                    "lq-material-primary",

                    () => {

                        typed = response.value.trim();

                        if (!typed) {

                            response.focus();

                            return;
                        }

                        stage = "self-check";

                        draw();
                    }
                );

                card.append(note, reveal);

            } else {

                card.append(

                    el("p", "lq-quiz-hint",
                        "Deine Antwort"),

                    el("p", "lq-quiz-response", typed),

                    el("p", "lq-quiz-hint",
                        "Musterantwort"),

                    el("p", "lq-quiz-response", q.answer)

                );

                if (stage === "self-check") {

                    const self = el("div", "lq-material-actions");

                    self.append(

                        button(

                            "Nochmal lernen",

                            "lq-material-secondary",

                            () => record(false, typed)

                        ),

                        button(

                            "Gewusst ✓",

                            "lq-material-primary",

                            () => record(true, typed)

                        )

                    );

                    card.append(self);
                }
            }


            // FEEDBACK

            if (stage === "feedback") {

                const last = results[results.length - 1];

                const feedback = el(

                    "div",

                    "lq-quiz-feedback " +

                        (last.correct
                            ? "correct"
                            : "incorrect")

                );

                feedback.setAttribute("role", "status");

                feedback.append(

                    el("strong", "", last.correct

                        ? "Richtig!"

                        : "Noch nicht ganz."),

                    el("p", "",
                        "Richtige Antwort: " + answerLabel(q))

                );

                if (q.explanation) {

                    feedback.append(el("p", "", q.explanation));
                }

                card.append(

                    feedback,

                    button(

                        index === questions.length - 1

                            ? "Auswertung anzeigen"

                            : "Nächste Frage →",

                        "lq-material-primary",

                        next

                    )
                );
            }

            panel.append(card);

            root.append(panel);
        }

        draw();
    }

    return {
        questionsOf,
        openEditor,
        openQuiz
    };
}