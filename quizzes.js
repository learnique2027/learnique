import { supabase } from "./supabase.js";

const TABLE = "learnique_materials";

export function createQuizTools(api) {

    const {
        root, el, button, editorField, scope,
        current, getAccount, beginView,
        showList, loadMaterials
    } = api;

    // GESPEICHERTE FRAGEN

    function questionsOf(material) {

        const questions = material?.content?.questions;

        if (!Array.isArray(questions)) return [];

        return questions.filter(q => {

            if (typeof q?.question !== "string") return false;

            if (q.type === "multiple") {
                return Array.isArray(q.choices) &&
                    q.choices.length >= 2 &&
                    q.choices.every(c => typeof c === "string") &&
                    Number.isInteger(q.correct) &&
                    q.correct >= 0 &&
                    q.correct < q.choices.length;
            }

            if (q.type === "boolean") {
                return typeof q.answer === "boolean";
            }

            return q.type === "open" &&
                typeof q.answer === "string";

        });

    }

    // AUSWAHLFELDER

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

        const header = el("div", "lq-material-editor-top");

        header.append(

            el("h3", "",
                material ? "Quiz bearbeiten" : "Neues Quiz"
            ),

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

        // NEUE FRAGE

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

            // ANTWORTEN JE NACH FRAGETYP

            function renderAnswers(saved = null) {

                answers.replaceChildren();

                // MULTIPLE CHOICE

                if (type.value === "multiple") {

                    answers.append(

                        el(
                            "p",
                            "lq-quiz-hint",
                            "Gib 2–4 unterschiedliche Antworten ein und markiere die richtige Antwort."
                        )

                    );

                    const inputs = [];
                    const radio = [];

                    const name = "correct-" +
                        crypto.randomUUID();

                    for (let i = 0; i < 4; i++) {

                        const row = el(
                            "div",
                            "lq-quiz-choice-editor"
                        );

                        const check = el("input", "");

                        check.type = "radio";
                        check.name = name;
                        check.checked =
                            (saved?.correct ?? 0) === i;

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
                        radio.push(check);

                    }

                    fields = { inputs, radio };

                // RICHTIG ODER FALSCH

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

                // OFFENE FRAGE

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

            type.addEventListener("change", () => {
                renderAnswers();
            });

            // EINGABEN SAMMELN

            function collect() {

                const question = prompt.value.trim();

                if (!question) {

                    throw new Error(
                        "Bitte gib jede Frage ein."
                    );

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

                    const chosen = fields.radio.findIndex(
                        radio => radio.checked
                    );

                    const included = choices.map(
                        (text, index) => ({ text, index })
                    ).filter(choice => choice.text);

                    if (included.length < 2 || !choices[chosen]) {

                        throw new Error(
                            "Jede Multiple-Choice-Frage braucht mindestens zwei Antworten und eine markierte richtige Antwort."
                        );

                    }

                    const unique = new Set(
                        included.map(
                            c => c.text.toLocaleLowerCase("de")
                        )
                    );

                    if (unique.size !== included.length) {

                        throw new Error(
                            "Die Antworten einer Frage müssen unterschiedlich sein."
                        );

                    }

                    return {

                        ...base,

                        choices: included.map(c => c.text),

                        correct: included.findIndex(
                            c => c.index === chosen
                        )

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
                        "Bitte gib eine Musterantwort ein."
                    );

                }

                return { ...base, answer };

            }

            rows.push({
                card,
                label,
                remove,
                collect
            });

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

        // QUIZ SPEICHERN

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

                    result = await supabase
                        .from(TABLE)
                        .update(data)
                        .eq("id", id)
                        .eq("user_id", user)
                        .eq("kind", "quiz")
                        .select("id");

                    if (!result.error && !result.data?.length) {

                        throw new Error("Quiz nicht gefunden.");

                    }

                } else {

                    result = await supabase
                        .from(TABLE)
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

    // RICHTIGE ANTWORT

    function answerLabel(question) {

        if (question.type === "multiple") {

            return question.choices[question.correct];

        }

        if (question.type === "boolean") {

            return question.answer ? "Richtig" : "Falsch";

        }

        return question.answer;

    }

    // QUIZ STARTEN

    function openQuiz(material, review = null) {

        if (!scope() || root.hidden) return;

        beginView("quiz");

        const questions = review || questionsOf(material);

        let index = 0;
        let results = [];
        let selected = null;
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

            selected = null;
            typed = "";
            stage = "answer";

            draw();

        }

        function draw() {

            root.replaceChildren();

            const panel = el("section", "lq-quiz-play");

            const header = el(
                "div",
                "lq-material-editor-top"
            );

            header.append(

                button(
                    "← Zurück",
                    "lq-material-secondary",
                    showList
                ),

                el(
                    "h3",
                    "lq-material-heading",
                    material.title
                )

            );

            panel.append(header);

            // AUSWERTUNG

            if (index >= questions.length) {

                const count = results.filter(
                    result => result.correct
                ).length;

                const mistakes = results.filter(
                    result => !result.correct
                );

                const score = el("div", "lq-quiz-result");

                score.append(

                    el("p", "", "Quiz abgeschlossen"),

                    el(
                        "strong",
                        "",
                        count + " / " + questions.length
                    ),

                    el(
                        "p",
                        "",
                        questions.length
                            ? Math.round(
                                count / questions.length * 100
                            ) + " % richtig"
                            : "Dieses Quiz enthält noch keine Fragen."
                    )

                );

                panel.append(score);

                // FALSCHE FRAGEN WIEDERHOLEN

                if (mistakes.length) {

                    panel.append(

                        el(
                            "h3",
                            "lq-material-heading",
                            "Diese Fragen kannst du wiederholen"
                        )

                    );

                    mistakes.forEach(entry => {

                        const item = el("div", "lq-quiz-review");

                        item.append(

                            el(
                                "strong",
                                "",
                                entry.question.question
                            ),

                            el(
                                "p",
                                "",
                                "Deine Antwort: " + entry.answer
                            ),

                            el(
                                "p",
                                "",
                                "Richtige Antwort: " +
                                answerLabel(entry.question)
                            )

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

            // AKTUELLE FRAGE

            const q = questions[index];

            const progress = el(
                "progress",
                "lq-study-progress"
            );

            progress.max = questions.length;

            progress.value = index +
                (stage === "feedback" ? 1 : 0);

            panel.append(

                el(
                    "p",
                    "",
                    "Frage " + (index + 1) +
                    " von " + questions.length
                ),

                progress

            );

            const card = el("div", "lq-quiz-card");

            card.append(

                el(

                    "small",
                    "",

                    q.type === "multiple"

                        ? "Multiple Choice"

                        : q.type === "boolean"

                            ? "Richtig oder falsch"

                            : "Offene Frage"

                ),

                el("h3", "", q.question)

            );

            // MULTIPLE CHOICE UND RICHTIG/FALSCH

            if (q.type !== "open") {

                const options = q.type === "multiple"

                    ? q.choices

                    : ["Richtig", "Falsch"];

                const correctIndex = q.type === "multiple"

                    ? q.correct

                    : q.answer ? 0 : 1;

                options.forEach((text, i) => {

                    let cls = "lq-quiz-option";

                    if (stage === "feedback") {

                        if (i === correctIndex) {

                            cls += " correct";

                        } else if (i === selected) {

                            cls += " incorrect";

                        }

                    }

                    const choice = button(

                        text,
                        cls,

                        () => {

                            if (stage !== "answer") return;

                            selected = i;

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

                    "Vergleiche deine Antwort anschließend mit der Musterantwort."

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

                    el("p", "lq-quiz-hint", "Deine Antwort"),

                    el("p", "lq-quiz-response", typed),

                    el("p", "lq-quiz-hint", "Musterantwort"),

                    el("p", "lq-quiz-response", q.answer)

                );

                if (stage === "self-check") {

                    const self = el(
                        "div",
                        "lq-material-actions"
                    );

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

            // FEEDBACK NACH DER ANTWORT

            if (stage === "feedback") {

                const last = results[results.length - 1];

                const feedback = el(

                    "div",

                    "lq-quiz-feedback " +
                    (last.correct ? "correct" : "incorrect")

                );

                feedback.setAttribute("role", "status");

                feedback.append(

                    el(
                        "strong",
                        "",
                        last.correct
                            ? "Richtig!"
                            : "Noch nicht ganz."
                    ),

                    el(
                        "p",
                        "",
                        "Richtige Antwort: " + answerLabel(q)
                    )

                );

                if (q.explanation) {

                    feedback.append(
                        el("p", "", q.explanation)
                    );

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