import { supabase } from "./supabase.js";

const TABLE = "learnique_planner_events";

const COLUMNS = "id,title,subject,event_date,event_time,category,notes,completed";

const CATEGORIES = {
    exam: "Prüfung / Test",
    study: "Lerneinheit",
    homework: "Hausaufgabe",
    other: "Sonstiges"
};

// DATUM

function dateKey(date) {
    return date.getFullYear() + "-" +
        String(date.getMonth() + 1).padStart(2, "0") + "-" +
        String(date.getDate()).padStart(2, "0");
}

function parseDate(value) {
    return new Date(value + "T12:00:00");
}

function dateLabel(value) {
    return parseDate(value).toLocaleDateString("de-AT", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    });
}

function sorted(events) {
    return [...events].sort((a, b) =>
        a.event_date.localeCompare(b.event_date) ||
        (a.event_time || "99:99").localeCompare(
            b.event_time || "99:99"
        ) ||
        a.title.localeCompare(b.title, "de")
    );
}

// LERNPLAN INITIALISIEREN

export function initPlanner(getUser) {

    const dashboard = document.getElementById("dashboard");
    const subpage = document.getElementById("subpage");

    if (document.getElementById("plannerArea")) return;

    const style = document.createElement("link");

    style.rel = "stylesheet";
    style.href = new URL("./planner.css", import.meta.url).href;

    document.head.append(style);

    function el(tag, cls, value) {
        const node = document.createElement(tag);

        if (cls) node.className = cls;

        if (value !== undefined) node.textContent = value;

        return node;
    }

    function button(label, cls, action) {
        const node = el("button", cls, label);

        node.type = "button";
        node.addEventListener("click", action);

        return node;
    }

    const root = el("section");

    root.id = "plannerArea";
    root.hidden = true;

    subpage.append(root);

    let state = null;

    // BENUTZERKONTO

    function fresh(userId) {

        const today = new Date();

        return {

            userId,

            month: new Date(
                today.getFullYear(),
                today.getMonth(),
                1,
                12
            ),

            selected: dateKey(today),

            events: [],

            draft: null,

            ready: false,

            loading: false,

            busy: false,

            message: ""

        };
    }

    function valid(ctx) {

        return !!ctx &&
            state === ctx &&
            ctx.userId === getUser()?.id &&
            !dashboard.hidden;

    }

    function refresh(ctx) {

        if (valid(ctx) && !root.hidden) {
            render(ctx);
        }

    }

    // TERMINE AUS SUPABASE LADEN

    async function load(ctx) {

        if (!valid(ctx) || ctx.loading || ctx.busy) return;

        ctx.loading = true;
        ctx.ready = false;
        ctx.message = "Termine werden geladen …";

        refresh(ctx);

        try {

            const found = [];

            for (let start = 0; ; start += 200) {

                if (!valid(ctx)) return;

                const { data, error } = await supabase
                    .from(TABLE)
                    .select(COLUMNS)
                    .eq("user_id", ctx.userId)
                    .order("event_date", { ascending: true })
                    .order("id", { ascending: true })
                    .range(start, start + 199);

                if (error) throw error;

                found.push(...(data || []));

                if (!data || data.length < 200) break;

            }

            if (!valid(ctx)) return;

            ctx.events = sorted(found);
            ctx.ready = true;
            ctx.message = "";

        } catch (error) {

            console.error("Learnique Lernplan:", error.message);

            if (valid(ctx)) {
                ctx.message = "Termine konnten nicht geladen werden.";
            }

        } finally {

            ctx.loading = false;
            refresh(ctx);

        }

    }

    // DATUM AUSWÄHLEN

    function selectDate(ctx, key) {

        const date = parseDate(key);

        ctx.selected = key;

        ctx.month = new Date(
            date.getFullYear(),
            date.getMonth(),
            1,
            12
        );

        render(ctx);

    }

    function moveMonth(ctx, amount) {

        const date = new Date(
            ctx.month.getFullYear(),
            ctx.month.getMonth() + amount,
            1,
            12
        );

        if (date.getFullYear() < 1900 ||
            date.getFullYear() > 2100) return;

        selectDate(ctx, dateKey(date));

    }

    // TERMIN ERSTELLEN ODER BEARBEITEN

    function openEditor(ctx, event = null) {

        if (!valid(ctx) || !ctx.ready || ctx.busy) return;

        ctx.draft = event

            ? {

                ...event,

                event_time: (event.event_time || "").slice(0, 5),

                editing: true

            }

            : {

                id: crypto.randomUUID(),

                title: "",

                subject: "",

                event_date: ctx.selected,

                event_time: "",

                category: "study",

                notes: "",

                completed: false,

                editing: false

            };

        ctx.message = "";

        render(ctx);

    }

    // EINGABEFELDER

    function field(parent, label, tag, value, config = {}) {

        const wrapper = el("label", "lq-planner-field");

        wrapper.append(el("span", "", label));

        const input = el(tag);

        if (config.type) {
            input.type = config.type;
        }

        if (config.options) {

            config.options.forEach(([key, name]) => {

                const option = el("option", "", name);

                option.value = key;

                input.append(option);

            });

        }

        input.value = value;

        if (config.maxLength) {
            input.maxLength = config.maxLength;
        }

        if (config.min) input.min = config.min;

        if (config.max) input.max = config.max;

        input.required = !!config.required;

        input.disabled = !!config.disabled;

        input.addEventListener(

            tag === "select" ? "change" : "input",

            () => config.update(input.value)

        );

        wrapper.append(input);
        parent.append(wrapper);

        return input;

    }

    // TERMIN SPEICHERN

    async function save(ctx) {

        if (!valid(ctx) ||
            !ctx.ready ||
            ctx.busy ||
            !ctx.draft) return;

        const draft = ctx.draft;

        const title = draft.title.trim();

        if (!title ||
            !draft.event_date ||
            !Object.hasOwn(CATEGORIES, draft.category)) {

            ctx.message =
                "Bitte gib einen Titel, ein Datum und eine Kategorie an.";

            refresh(ctx);

            return;

        }

        const data = {

            title,

            subject: draft.subject.trim(),

            event_date: draft.event_date,

            event_time: draft.event_time || null,

            category: draft.category,

            notes: draft.notes.trim(),

            completed: draft.completed

        };

        ctx.busy = true;

        ctx.message = "Termin wird gespeichert …";

        refresh(ctx);

        try {

            const query = draft.editing

                ? supabase
                    .from(TABLE)
                    .update(data)
                    .eq("id", draft.id)
                    .eq("user_id", ctx.userId)

                : supabase
                    .from(TABLE)
                    .upsert({

                        ...data,

                        id: draft.id,

                        user_id: ctx.userId

                    }, {

                        onConflict: "id"

                    });

            const { data: row, error } = await query
                .select(COLUMNS)
                .single();

            if (error) throw error;

            if (!valid(ctx)) return;

            ctx.events = sorted([

                ...ctx.events.filter(e => e.id !== row.id),

                row

            ]);

            ctx.draft = null;

            ctx.message = "Termin gespeichert.";

            const selected = parseDate(row.event_date);

            ctx.selected = row.event_date;

            ctx.month = new Date(
                selected.getFullYear(),
                selected.getMonth(),
                1,
                12
            );

        } catch (error) {

            console.error("Learnique Termin:", error.message);

            if (valid(ctx)) {

                ctx.message =
                    "Termin konnte nicht gespeichert werden.";

            }

        } finally {

            ctx.busy = false;

            refresh(ctx);

        }

    }

    // TERMIN ERLEDIGEN ODER LÖSCHEN

    async function changeEvent(ctx, event, remove = false) {

        if (!valid(ctx) || !ctx.ready || ctx.busy) return;

        if (remove && !confirm(
            "Diesen Termin wirklich löschen?"
        )) return;

        ctx.busy = true;

        ctx.message = remove

            ? "Termin wird gelöscht …"

            : "Termin wird aktualisiert …";

        refresh(ctx);

        try {

            const query = remove

                ? supabase.from(TABLE).delete()

                : supabase.from(TABLE).update({

                    completed: !event.completed

                });

            const { data, error } = await query

                .eq("id", event.id)

                .eq("user_id", ctx.userId)

                .select(COLUMNS)

                .single();

            if (error) throw error;

            if (!valid(ctx)) return;

            ctx.events = sorted(

                ctx.events.filter(e => e.id !== event.id)

                    .concat(remove ? [] : [data])

            );

            if (ctx.draft?.id === event.id) {

                if (remove) {

                    ctx.draft = null;

                } else {

                    ctx.draft.completed = data.completed;

                }

            }

            ctx.message = remove

                ? "Termin gelöscht."

                : "Termin aktualisiert.";

        } catch (error) {

            console.error("Learnique Termin:", error.message);

            if (valid(ctx)) {

                ctx.message = "Änderung fehlgeschlagen.";

            }

        } finally {

            ctx.busy = false;

            refresh(ctx);

        }

    }

    // TERMINFORMULAR

    function editor(ctx) {

        const d = ctx.draft;

        const form = el("form", "lq-planner-form");

        form.append(

            el(

                "h3",

                "",

                d.editing ? "Termin bearbeiten" : "Neuer Termin"

            )

        );

        const make = (
            parent, label, tag, key, config = {}
        ) => field(parent, label, tag, d[key], {

            ...config,

            disabled: ctx.busy,

            update: v => d[key] = v

        });

        make(form, "Titel", "input", "title", {

            maxLength: 150,

            required: true

        });

        make(form, "Fach (optional)", "input", "subject", {

            maxLength: 80

        });

        const fields = el("div", "lq-planner-fields");

        make(fields, "Datum", "input", "event_date", {

            type: "date",

            min: "1900-01-01",

            max: "2100-12-31",

            required: true

        });

        make(fields, "Uhrzeit (optional)", "input", "event_time", {

            type: "time"

        });

        make(fields, "Kategorie", "select", "category", {

            options: Object.entries(CATEGORIES)

        });

        form.append(fields);

        make(form, "Notizen (optional)", "textarea", "notes", {

            maxLength: 3000

        });

        const actions = el("div", "lq-planner-actions");

        const submit = el(

            "button",

            "lq-planner-primary",

            "Termin speichern"

        );

        submit.type = "submit";

        submit.disabled = ctx.busy || !ctx.ready;

        const cancel = button(

            "Abbrechen",

            "lq-planner-secondary",

            () => {

                ctx.draft = null;

                ctx.message = "";

                render(ctx);

            }

        );

        cancel.disabled = ctx.busy;

        actions.append(submit, cancel);

        form.append(actions);

        form.addEventListener("submit", event => {

            event.preventDefault();

            void save(ctx);

        });

        root.append(form);

    }

    // TERMINKARTEN

    function eventCard(ctx, event, upcoming = false) {

        const card = el(

            "article",

            "lq-planner-event " +

                event.category +

                (event.completed ? " completed" : "")

        );

        card.append(

            el("strong", "", event.title),

            el(

                "small",

                "",

                CATEGORIES[event.category] +

                (event.subject ? " · " + event.subject : "")

            )

        );

        if (upcoming || event.event_time) {

            card.append(

                el(

                    "small",

                    "",

                    (upcoming ? dateLabel(event.event_date) : "") +

                    (event.event_time

                        ? (upcoming ? " · " : "") +

                            event.event_time.slice(0, 5) + " Uhr"

                        : "")

                )

            );

        }

        if (event.notes && !upcoming) {

            card.append(el("p", "", event.notes));

        }

        const actions = el("div", "lq-planner-actions");

        if (upcoming) {

            actions.append(

                button(

                    "Zum Termin",

                    "lq-planner-secondary",

                    () => selectDate(ctx, event.event_date)

                )

            );

        } else {

            actions.append(

                button(

                    event.completed
                        ? "Wieder öffnen"
                        : "✓ Erledigen",

                    "lq-planner-secondary",

                    () => changeEvent(ctx, event)

                ),

                button(

                    "Bearbeiten",

                    "lq-planner-secondary",

                    () => openEditor(ctx, event)

                ),

                button(

                    "Löschen",

                    "lq-planner-secondary",

                    () => changeEvent(ctx, event, true)

                )

            );

            actions.querySelectorAll("button").forEach(b => {

                b.disabled = ctx.busy || !ctx.ready;

            });

        }

        card.append(actions);

        return card;

    }

    // MONATSKALENDER

    function calendar(ctx) {

        const panel = el("section", "lq-planner-calendar");

        const header = el("div", "lq-planner-header");

        header.append(

            el(

                "h2",

                "",

                ctx.month.toLocaleDateString("de-AT", {

                    month: "long",

                    year: "numeric"

                })

            )

        );

        const nav = el("div", "lq-planner-nav");

        const prev = button(

            "‹",

            "lq-planner-arrow",

            () => moveMonth(ctx, -1)

        );

        prev.setAttribute(
            "aria-label",
            "Vorheriger Monat"
        );

        const next = button(

            "›",

            "lq-planner-arrow",

            () => moveMonth(ctx, 1)

        );

        next.setAttribute(
            "aria-label",
            "Nächster Monat"
        );

        nav.append(

            prev,

            button(

                "Heute",

                "lq-planner-secondary",

                () => selectDate(ctx, dateKey(new Date()))

            ),

            next

        );

        header.append(nav);

        panel.append(header);

        // WOCHENTAGE

        const weekdays = el("div", "lq-planner-weekdays");

        ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"]
            .forEach(day => {

                weekdays.append(el("span", "", day));

            });

        panel.append(weekdays);

        const grid = el("div", "lq-planner-grid");

        const start = new Date(ctx.month);

        start.setDate(
            1 - ((start.getDay() + 6) % 7)
        );

        const today = dateKey(new Date());

        // KALENDERTAGE ERSTELLEN

        for (let i = 0; i < 42; i++) {

            const date = new Date(start);

            date.setDate(start.getDate() + i);

            const key = dateKey(date);

            const events = ctx.events.filter(
                e => e.event_date === key
            );

            const day = button(

                "",

                "lq-planner-day" +

                    (key === ctx.selected ? " selected" : "") +

                    (key === today ? " today" : "") +

                    (
                        date.getMonth() !== ctx.month.getMonth()
                            ? " outside"
                            : ""
                    ),

                () => selectDate(ctx, key)

            );

            day.setAttribute(

                "aria-label",

                dateLabel(key) + ", " + events.length + " Termine"

            );

            day.setAttribute(

                "aria-pressed",

                String(key === ctx.selected)

            );

            day.append(

                el("span", "lq-planner-number", date.getDate())

            );

            const dots = el("div", "lq-planner-dots");

            events.slice(0, 4).forEach(event => {

                dots.append(

                    el("span", "lq-planner-dot " + event.category)

                );

            });

            if (events.length > 4) {

                dots.append(

                    el("small", "", "+" + (events.length - 4))

                );

            }

            day.append(dots);

            grid.append(day);

        }

        panel.append(grid);

        // FARBENLEGENDE

        const legend = el("div", "lq-planner-actions");

        Object.entries(CATEGORIES).forEach(([key, label]) => {

            const item = el("small");

            item.append(

                el("span", "lq-planner-dot " + key),

                document.createTextNode(" " + label)

            );

            legend.append(item);

        });

        legend.style.marginTop = "14px";

        legend.querySelectorAll(".lq-planner-dot")
            .forEach(dot => {

                dot.style.display = "inline-block";

            });

        panel.append(legend);

        return panel;

    }

    // LERNPLAN ANZEIGEN

    function render(ctx) {

        if (!valid(ctx) || root.hidden) return;

        root.replaceChildren();

        if (ctx.message) {

            const msg = el(

                "p",

                "lq-planner-message",

                ctx.message

            );

            msg.setAttribute("role", "status");

            root.append(msg);

        }

        if (!ctx.ready && !ctx.loading && !ctx.busy) {

            root.append(

                button(

                    "Erneut laden",

                    "lq-planner-secondary",

                    () => load(ctx)

                )

            );

        }

        if (ctx.draft) {

            editor(ctx);

        }

        const layout = el("div", "lq-planner-layout");

        const side = el("aside", "lq-planner-sidebar");

        side.append(

            el("h3", "", dateLabel(ctx.selected))

        );

        const add = button(

            "＋ Termin hinzufügen",

            "lq-planner-primary",

            () => openEditor(ctx)

        );

        add.disabled = !ctx.ready || ctx.busy;

        side.append(add);

        const dayEvents = ctx.events.filter(

            e => e.event_date === ctx.selected

        );

        if (!dayEvents.length && ctx.ready) {

            side.append(

                el(

                    "p",

                    "lq-planner-empty",

                    "Keine Termine an diesem Tag."

                )

            );

        }

        dayEvents.forEach(event => {

            side.append(eventCard(ctx, event));

        });

        layout.append(calendar(ctx), side);

        root.append(layout);

        // ANSTEHENDE TERMINE

        const upcoming = el(

            "section",

            "lq-planner-upcoming"

        );

        upcoming.append(

            el("h3", "", "Anstehende Termine")

        );

        const list = ctx.events.filter(

            e => e.event_date >= dateKey(new Date()) &&
                !e.completed

        ).slice(0, 10);

        if (!list.length && ctx.ready) {

            upcoming.append(

                el(

                    "p",

                    "lq-planner-empty",

                    "Keine anstehenden Termine."

                )

            );

        }

        list.forEach(event => {

            upcoming.append(eventCard(ctx, event, true));

        });

        root.append(upcoming);

    }

    // DASHBOARD VERBINDEN

    function update() {

        const userId = dashboard.hidden

            ? null

            : getUser()?.id || null;

        const page = document.querySelector(

            ".workspace-nav.active"

        )?.dataset.page;

        const visible = !!userId &&

            !subpage.hidden &&

            page === "planner";

        const wasVisible = !root.hidden;

        if (state?.userId !== userId) {

            state = userId

                ? fresh(userId)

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