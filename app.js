
// LEARNIQUE – Bedienung und Dashboard

const $ = id => document.getElementById(id);
const modal = $("authModal");

$("startBtn").addEventListener("click", () => {
    if (!modal.open) modal.showModal();
});

$("closeAuth").addEventListener("click", () => modal.close());

modal.addEventListener("click", event => {
    if (event.target === modal) modal.close();
});

// ICONS

const icons = {
    home: '<path d="m3 10 9-7 9 7v11h-6v-7H9v7H3z"/>',
    sparkles: '<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5zM4 3v4M2 5h4M20 17v4M18 19h4"/>',
    folder: '<path d="M3 5h6l2 3h10v12H3z"/>',
    layers: '<path d="m12 3 10 5-10 5L2 8zm-10 9 10 5 10-5M2 16l10 5 10-5"/>',
    file: '<path d="M6 3h8l5 5v13H6zM14 3v6h5M9 13h7M9 17h7"/>',
    brain: '<path d="M12 5C8 0 3 5 5 9c-5 3-3 10 1 10 1 4 6 3 6-1V5Zm0 0c4-5 9 0 7 4 5 3 3 10-1 10-1 4-6 3-6-1M5 9c2-1 4 0 4 2m10-2c-2-1-4 0-4 2M8 17c0-2 2-3 4-3m4 3c0-2-2-3-4-3"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v5M17 3v5M3 10h18"/>',
    bulb: '<path d="M9 18h6M10 22h4M8 15a7 7 0 1 1 8 0l-1 3H9z"/>',
    users: '<circle cx="9" cy="8" r="3"/><path d="M2 21v-2a7 7 0 0 1 14 0v2M17 5a3 3 0 0 1 0 6m5 10v-2a6 6 0 0 0-4-5"/>',
    chat: '<path d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10l-6 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/><path d="M7 11h.01M12 11h.01M17 11h.01"/>',
    user: '<circle cx="12" cy="8" r="4" fill="currentColor" stroke="none"/><path d="M4 21a8 8 0 0 1 16 0z" fill="currentColor" stroke="none"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="m10 2 4 0 1 3 3 1 3 2-1 4 1 4-3 2-3 1-1 3h-4l-1-3-3-1-3-2 1-4-1-4 3-2 3-1z"/>',
    logout: '<path d="M10 3H4v18h6M10 12h11m-4-4 4 4-4 4"/>',
    search: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
    left: '<path d="m15 6-6 6 6 6"/>',
    right: '<path d="m9 6 6 6-6 6"/>',
    'arrow-right': '<path d="M4 12h16m-7-7 7 7-7 7"/>',
    'check-circle': '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
    'check-square': '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m7 12 4 4 7-9"/>',
    square: '<rect x="4" y="4" width="16" height="16" rx="3"/>',
    plus: '<path d="M12 4v16M4 12h16"/>',
    book: '<path d="M12 6C8 3 4 3 2 4v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-4-1-7 0-10 2zm0 0v15"/>',
    timer: '<path d="M6 3h12M6 21h12M7 3c0 5 1 7 5 9-4 2-5 4-5 9M17 3c0 5-1 7-5 9 4 2 5 4 5 9"/>',
    play: '<path d="m7 4 14 8-14 8z" fill="currentColor" stroke="none"/>',
    pause: '<path d="M9 5v14M15 5v14" stroke-width="4"/>',
    reset: '<path d="M3 12a9 9 0 1 1 3 7M3 12V5m0 7h7"/>',
    leaf: '<path d="M12 21v-8M12 13C4 13 3 8 3 4c6 0 9 4 9 9Zm0 0c0-6 4-9 9-10 0 6-3 10-9 10Z"/>'
};

function setIcon(element, name) {
    element.innerHTML =
        '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'
        + (icons[name] || '') +
        '</svg>';
}

document.querySelectorAll("[data-icon]").forEach(el => {
    setIcon(el, el.dataset.icon);
});

// NAVIGATION

const pages = {
    overview: ["Übersicht", ""],
    ai: ["Lern-KI", "Der KI-Lernassistent wird in einem späteren Schritt verbunden."],
    library: ["Bibliothek", "Hier werden deine gespeicherten Lernmaterialien erscheinen. Die Bibliothek wird als Nächstes programmiert."],
    cards: ["Karteikarten", "Hier wird der Karteikarten-Editor mit Lernmodus entstehen."],
    summaries: ["Zusammenfassungen", "Hier wirst du Zusammenfassungen schreiben, speichern und später mit KI erstellen können."],
    quiz: ["Quiz", "Hier wird die Quiz-Funktion entstehen."],
    planner: ["Lernplan", "Der vollständige Lernplan mit eigenen Terminen wird später ergänzt. Deine aktuelle Woche und Aufgaben findest du bereits in der Übersicht."],
    methods: ["Lernmethoden", "Hier werden Lernmethoden nach Kategorien und Fächern erklärt."],
    friends: ["Freunde", ""],
     groups: ["Lerngruppen", ""],
    profile: ["Mein Profil", "Deine aktuellen Kontodaten."]
};

let currentUser = null;

function openPage(page) {

    if (!currentUser || !Object.hasOwn(pages, page)) return;

    $("overviewPage").hidden = page !== "overview";
    $("subpage").hidden = page === "overview";
    $("profileDetails").hidden = page !== "profile";

    $("subpageTitle").textContent = pages[page][0];
    $("subpageDescription").textContent = pages[page][1];

    document.querySelectorAll(".workspace-nav").forEach(button => {

        const active = button.dataset.page === page;

        button.classList.toggle("active", active);

        if (active) {
            button.setAttribute("aria-current", "page");
        } else {
            button.removeAttribute("aria-current");
        }

    });

    window.scrollTo(0, 0);
}

document.querySelectorAll("[data-page]").forEach(button => {
    button.addEventListener("click", () => {
        openPage(button.dataset.page);
    });
});

// SUCHFUNKTION

const searchDialog = $("searchDialog");

function renderSearch() {

    const query = $("searchInput").value.toLocaleLowerCase("de").trim();
    const results = $("searchResults");

    results.replaceChildren();

    for (const [id, info] of Object.entries(pages)) {

        if (!info[0].toLocaleLowerCase("de").includes(query)) continue;

        const button = document.createElement("button");

        button.type = "button";
        button.textContent = info[0];

        button.addEventListener("click", () => {

            searchDialog.close();
            openPage(id);

        });

        results.append(button);
    }

    if (!results.children.length) {
        results.textContent = "Keine passenden Lernbereiche.";
    }
}

$("searchBtn").addEventListener("click", () => {

    if (!currentUser) return;

    $("searchInput").value = "";

    renderSearch();

    searchDialog.showModal();

    $("searchInput").focus();

});

$("closeSearch").addEventListener("click", () => {
    searchDialog.close();
});

$("searchInput").addEventListener("input", renderSearch);

// WOCHENKALENDER

const dateFormat = new Intl.DateTimeFormat("de-AT", {
    weekday: "long",
    day: "numeric",
    month: "long"
});

const fullDate = new Intl.DateTimeFormat("de-AT", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
});

function dateKey(d) {
    return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
}

function addDays(d, number) {

    const result = new Date(d);

    result.setDate(result.getDate() + number);

    return result;
}

function mondayOf(d) {
    return addDays(d, -((d.getDay() + 6) % 7));
}

let weekStart = mondayOf(new Date());
let selectedDate = new Date();

function renderWeek() {

    const today = new Date();

    $("currentDate").textContent = dateFormat.format(today);

    const row = $("weekDays");

    row.replaceChildren();

    ["M", "D", "M", "D", "F", "S", "S"].forEach((letter, index) => {

        const date = addDays(weekStart, index);

        const button = document.createElement("button");

        button.type = "button";
        button.className = "week-day";

        button.classList.toggle(
            "today",
            dateKey(date) === dateKey(today)
        );

        button.classList.toggle(
            "selected",
            dateKey(date) === dateKey(selectedDate)
        );

        button.setAttribute("aria-label", fullDate.format(date));

        button.setAttribute(
            "aria-pressed",
            String(dateKey(date) === dateKey(selectedDate))
        );

        const day = document.createElement("span");
        day.textContent = letter;

        const number = document.createElement("span");
        number.className = "week-number";
        number.textContent = date.getDate();

        button.append(day, number);

        button.addEventListener("click", () => {

            selectedDate = date;

            renderWeek();

        });

        row.append(button);

    });

    void loadWeekAppointments();
}

function moveWeek(delta) {

    weekStart = addDays(weekStart, delta * 7);

    selectedDate = addDays(selectedDate, delta * 7);

    renderWeek();
}

$("weekPrev").addEventListener("click", () => moveWeek(-1));

$("weekNext").addEventListener("click", () => moveWeek(1));

// SUPABASE – DAUERHAFTE SPEICHERUNG

let cloud = null;
let workspace = null;

let state = {
    tasks: [],
    sessions: 0
};

const TASKS = "learnique_tasks";
const FOCUS = "learnique_focus_sessions";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isCurrent(ctx) {
    return workspace === ctx && currentUser?.id === ctx?.userId;
}

function legacyKey(ctx) {
    return "learnique.workspace.v1." + ctx.userId;
}

function pendingKey(ctx) {
    return "learnique.pending-learning.v1." + ctx.userId;
}

function notice(message, retry = false) {

    const element = $("localNotice");

    element.textContent = message;

    if (retry && workspace) {

        const button = document.createElement("button");

        button.type = "button";
        button.className = "back-link";
        button.style.margin = "0 0 0 10px";
        button.textContent = "Erneut synchronisieren";

        button.addEventListener("click", () => {

            if (workspace) {
                void syncWorkspace(workspace);
            }

        });

        element.append(button);
    }
}

function cloudError(ctx, error, message) {

    console.error("Learnique Cloud:", error?.message || error);

    if (!isCurrent(ctx)) return;

    notice(
        message + " Prüfe deine Verbindung oder die Supabase-Tabellen.",
        true
    );
}

function checked(result) {

    if (result.error) throw result.error;

    return result;
}

function newId() {
    return crypto.randomUUID();
}

async function stableId(value) {

    const bytes = new Uint8Array(
        await crypto.subtle.digest(
            "SHA-256",
            new TextEncoder().encode(value)
        )
    );

    bytes[6] = (bytes[6] & 15) | 80;
    bytes[8] = (bytes[8] & 63) | 128;

    const hex = [...bytes.slice(0, 16)]
        .map(byte => byte.toString(16).padStart(2, "0"))
        .join("");

    return hex.slice(0, 8) + "-" +
        hex.slice(8, 12) + "-" +
        hex.slice(12, 16) + "-" +
        hex.slice(16, 20) + "-" +
        hex.slice(20);
}

// ALTE BROWSERDATEN ÜBERNEHMEN

async function migrateLegacy(ctx) {

    let raw, marker, device;

    try {

        marker = localStorage.getItem(
            legacyKey(ctx) + ".migrated"
        );

        if (marker === "yes") return;

        const stored = localStorage.getItem(
            legacyKey(ctx)
        );

        if (!stored) return;

        raw = JSON.parse(stored);

        device = localStorage.getItem(
            "learnique.workspace.device.v2"
        );

        if (!device) {

            device = newId();

            localStorage.setItem(
                "learnique.workspace.device.v2",
                device
            );

            device = localStorage.getItem(
                "learnique.workspace.device.v2"
            );
        }

    } catch (error) {

        throw new Error(
            "Alte Browserdaten können nicht sicher importiert werden: "
            + error.message
        );

    }

    const tasks = Array.isArray(raw?.tasks)
        ? raw.tasks.filter(t =>
            t &&
            typeof t.id === "string" &&
            typeof t.text === "string" &&
            t.text.trim()
        )
        : [];

    const sessions =
        Number.isSafeInteger(raw?.sessions) &&
        raw.sessions >= 0
            ? raw.sessions
            : 0;

    if (sessions > 10000) {
        throw new Error(
            "Der lokale Fokusstand ist ungewöhnlich groß. Bitte vor dem Import prüfen."
        );
    }

    const taskRows = [];

    for (const task of tasks) {

        taskRows.push({

            id: UUID.test(task.id)
                ? task.id
                : await stableId(
                    "learnique:task:" + ctx.userId + ":" + task.id
                ),

            user_id: ctx.userId,

            title: task.text.trim().slice(0, 120),

            completed: !!task.done

        });

    }

    for (let i = 0; i < taskRows.length; i += 100) {

        if (!isCurrent(ctx)) return;

        checked(
            await cloud.from(TASKS).upsert(
                taskRows.slice(i, i + 100),
                {
                    onConflict: "id",
                    ignoreDuplicates: true
                }
            )
        );

    }

    for (let i = 0; i < sessions; i += 100) {

        if (!isCurrent(ctx)) return;

        const rows = [];

        for (let j = i; j < Math.min(i + 100, sessions); j++) {

            rows.push({

                id: await stableId(
                    "learnique:legacy-focus:" +
                    ctx.userId + ":" +
                    device + ":" + j
                ),

                user_id: ctx.userId

            });

        }

        if (!isCurrent(ctx)) return;

        checked(
            await cloud.from(FOCUS).upsert(rows, {
                onConflict: "id",
                ignoreDuplicates: true
            })
        );
    }

    if (!isCurrent(ctx)) return;

    localStorage.setItem(
        legacyKey(ctx) + ".migrated",
        "yes"
    );
}

// ZWISCHENSPEICHER FÜR LERNEINHEITEN

function readPending(ctx) {

    try {

        const data = JSON.parse(
            localStorage.getItem(pendingKey(ctx)) || "[]"
        );

        if (Array.isArray(data)) {

            ctx.pending = [
                ...new Set(
                    data.filter(id =>
                        typeof id === "string" &&
                        UUID.test(id)
                    )
                )
            ];

        }

    } catch (error) {

        ctx.pendingStorageFailed = true;

    }
}

function savePending(ctx) {

    try {

        localStorage.setItem(
            pendingKey(ctx),
            JSON.stringify(ctx.pending)
        );

        ctx.pendingStorageFailed = false;

    } catch (error) {

        ctx.pendingStorageFailed = true;

    }
}

// AUFGABEN AUS SUPABASE LADEN

async function fetchTasks(ctx) {

    let rows = [];

    for (let start = 0; ; start += 200) {

        if (!isCurrent(ctx)) return null;

        const result = checked(

            await cloud.from(TASKS)

                .select("id,title,completed,created_at")

                .eq("user_id", ctx.userId)

                .order("created_at", {
                    ascending: true
                })

                .order("id", {
                    ascending: true
                })

                .range(start, start + 199)

        );

        rows.push(...(result.data || []));

        if (!result.data || result.data.length < 200) break;
    }

    return rows.map(t => ({
        id: t.id,
        text: t.title,
        done: t.completed
    }));
}

// ABGESCHLOSSENE FOKUSEINHEITEN LADEN

async function fetchFocusCount(ctx) {

    const result = checked(await cloud.from(FOCUS)
        .select("id", { count: "exact", head: true })
        .eq("user_id", ctx.userId)
        .eq("activity_kind", "learning"));

    if (typeof result.count !== "number") {
        throw new Error("Lerneinheiten konnten nicht gezählt werden.");
    }

    return result.count;
}

// SYNCHRONISIERUNG

function syncStatus(ctx) {

    if (!isCurrent(ctx)) return;

    if (ctx.pending.length) {

        notice(

            ctx.pendingStorageFailed

                ? "Fokusfortschritt noch nicht gespeichert. Bitte synchronisieren, bevor du diese Seite schließt."

                : "Ein Fokusfortschritt wartet noch auf die Synchronisierung.",

            true
        );

    } else if (ctx.pendingStorageFailed) {

        notice(
            "Cloud verbunden. Der lokale Zwischenspeicher ist allerdings nicht verfügbar."
        );

    } else {

        notice(
            "Aufgaben und Gartenfortschritt sind in deinem Konto gespeichert."
        );

    }
}

async function syncWorkspace(ctx) {

    if (
        !isCurrent(ctx) ||
        ctx.loading ||
        ctx.taskBusy ||
        ctx.focusBusy
    ) return;

    ctx.loading = true;
    ctx.ready = false;

    notice("Dein Lernbereich wird synchronisiert …");

    renderTasks();
    renderTimer();

    try {

        await migrateLegacy(ctx);

        if (!isCurrent(ctx)) return;

        await uploadPending(ctx);

        if (!isCurrent(ctx)) return;

        const [tasks, sessions] = await Promise.all([
            fetchTasks(ctx),
            fetchFocusCount(ctx)
        ]);

        if (!isCurrent(ctx) || !tasks) return;

        state = {
            tasks,
            sessions
        };

        ctx.ready = true;

        renderGarden();

        syncStatus(ctx);

    } catch (error) {

        cloudError(
            ctx,
            error,
            "Deine gespeicherten Daten konnten nicht geladen werden."
        );

    } finally {

        if (isCurrent(ctx)) {

            ctx.loading = false;

            renderTasks();
            renderTimer();

            if (ctx.ready && ctx.pending.length) {
                void syncFocus(ctx);
            }

        }

    }
}

// AUFGABENBEREICH

function showTaskForm() {

    if (!workspace?.ready || workspace.taskBusy) return;

    $("taskForm").hidden = false;

    $("taskInput").focus();

}

$("addTaskBtn").addEventListener("click", showTaskForm);

$("emptyTaskBtn").addEventListener("click", showTaskForm);

function renderTasks() {

    const list = $("taskList");

    const enabled =
        !!workspace?.ready && !workspace.taskBusy;

    $("addTaskBtn").disabled = !enabled;
    $("emptyTaskBtn").disabled = !enabled;
    $("taskInput").disabled = !enabled;

    $("taskForm").querySelector("button").disabled =
        !enabled;

    list.replaceChildren();

    $("emptyTaskBtn").hidden =
        state.tasks.length !== 0;

    state.tasks.forEach(task => {

        const item = document.createElement("li");

        item.className =
            "task-row" + (task.done ? " done" : "");

        const label = document.createElement("label");

        const checkbox = document.createElement("input");

        checkbox.type = "checkbox";
        checkbox.checked = task.done;
        checkbox.disabled = !enabled;

        const title = document.createElement("span");

        title.textContent = task.text;

        checkbox.addEventListener("change", () => {

            void changeTask(task.id, checkbox.checked);

        });

        label.append(checkbox, title);

        const remove = document.createElement("button");

        remove.type = "button";
        remove.className = "icon-button";
        remove.textContent = "×";
        remove.disabled = !enabled;

        remove.setAttribute(
            "aria-label",
            "Aufgabe löschen: " + task.text
        );

        remove.addEventListener("click", () => {

            void deleteTask(task.id);

        });

        item.append(label, remove);

        list.append(item);

    });

    const done = state.tasks.filter(t => t.done).length;

    $("taskStatus").textContent =

        workspace?.loading

            ? "Aufgaben werden geladen …"

            : !workspace?.ready

                ? "Noch nicht synchronisiert."

                : state.tasks.length

                    ? done + " von " + state.tasks.length + " erledigt."

                    : "Noch keine Aufgaben.";
}

// AUFGABEN SPEICHERN

async function taskAction(action) {

    const ctx = workspace;

    if (!ctx?.ready || ctx.taskBusy) return;

    ctx.taskBusy = true;

    renderTasks();

    notice("Aufgaben werden gespeichert …");

    try {

        await action(ctx);

        if (!isCurrent(ctx)) return;

        const tasks = await fetchTasks(ctx);

        if (isCurrent(ctx) && tasks) {

            state.tasks = tasks;

            syncStatus(ctx);

        }

    } catch (error) {

        cloudError(
            ctx,
            error,
            "Die Aufgabe konnte nicht zuverlässig synchronisiert werden."
        );

    } finally {

        if (isCurrent(ctx)) {

            ctx.taskBusy = false;

            renderTasks();

        }

    }
}

// AUFGABEN ABHAKEN

async function changeTask(id, completed) {

    await taskAction(async ctx => {

        const result = checked(

            await cloud.from(TASKS)

                .update({ completed })

                .eq("id", id)

                .eq("user_id", ctx.userId)

                .select("id")

        );

        if (!result.data?.length) {

            throw new Error(
                "Die Aufgabe ist nicht mehr verfügbar."
            );

        }

    });
}

// AUFGABEN LÖSCHEN

async function deleteTask(id) {

    await taskAction(async ctx => {

        checked(

            await cloud.from(TASKS)

                .delete()

                .eq("id", id)

                .eq("user_id", ctx.userId)

        );

    });
}

// NEUE AUFGABE ERSTELLEN

$("taskForm").addEventListener("submit", event => {

    event.preventDefault();

    const ctx = workspace;

    const title = $("taskInput").value.trim();

    if (!ctx?.ready || ctx.taskBusy || !title) return;

    if (!ctx.pendingTask || ctx.pendingTask.title !== title) {

        ctx.pendingTask = {
            id: newId(),
            title
        };

    }

    const row = {

        ...ctx.pendingTask,

        user_id: ctx.userId,

        completed: false

    };

    void taskAction(async active => {

        checked(

            await cloud.from(TASKS).upsert(row, {

                onConflict: "id",

                ignoreDuplicates: true

            })

        );

        if (isCurrent(active)) {

            active.pendingTask = null;

            $("taskInput").value = "";

            $("taskForm").hidden = true;

        }

    });

});

// FOKUSEINHEITEN SPEICHERN
async function uploadPending(ctx) {

    const ids = [...ctx.pending];

    for (let i = 0; i < ids.length; i += 100) {

        if (!isCurrent(ctx)) return;

        const batch = ids.slice(i, i + 100);

        checked(await cloud.from(FOCUS).upsert(

            batch.map(id => ({
                id,
                user_id: ctx.userId,
                activity_kind: "learning"
            })),

            {
                onConflict: "id",
                ignoreDuplicates: true
            }

        ));

        if (!isCurrent(ctx)) return;

        ctx.pending = ctx.pending.filter(
            id => !batch.includes(id)
        );

        savePending(ctx);
    }
}

async function syncFocus(ctx) {

    if (
        !isCurrent(ctx) ||
        !ctx.ready ||
        ctx.loading ||
        ctx.focusBusy
    ) return;

    ctx.focusBusy = true;

    try {

        do {

            await uploadPending(ctx);

            if (!isCurrent(ctx)) return;

            const count = await fetchFocusCount(ctx);

            if (!isCurrent(ctx)) return;

            state.sessions = count;

            renderGarden();
            syncStatus(ctx);

        } while (isCurrent(ctx) && ctx.pending.length);

    } catch (error) {

        cloudError(
            ctx,
            error,
            "Deine Lerneinheit wartet auf die Synchronisierung."
        );

    } finally {

        ctx.focusBusy = false;

    }
}

document.addEventListener(
    "learnique-learning-completed",
    event => {

        const ctx = workspace;
        const userId = event.detail?.userId;
        const id = event.detail?.id;

        if (
            !ctx ||
            !isCurrent(ctx) ||
            userId !== ctx.userId ||
            typeof id !== "string" ||
            !UUID.test(id)
        ) return;

        if (!ctx.pending.includes(id)) {

            ctx.pending.push(id);
            savePending(ctx);

        }

        syncStatus(ctx);
        void syncFocus(ctx);

    }
);

// FOCUS SPACE – POMODORO TIMER

const duration = 25 * 60 * 1000;

let remaining = duration;
let deadline = null;
let interval = null;
let finished = false;

function renderTimer() {

    const seconds = Math.max(
        0,
        Math.ceil(remaining / 1000)
    );

    $("focusTime").textContent =

        String(Math.floor(seconds / 60)).padStart(2, "0")

        + ":" +

        String(seconds % 60).padStart(2, "0");

    $("focusRing").style.setProperty(

        "--progress",

        Math.max(0, remaining / duration * 100) + "%"

    );

    $("focusButtonText").textContent =

        deadline !== null

            ? "Pausieren"

            : remaining === 0

                ? "Neu starten"

                : remaining < duration

                    ? "Fortsetzen"

                    : "Fokus starten";

    setIcon(

        $("focusStart").querySelector("[data-icon]"),

        deadline !== null ? "pause" : "play"

    );

    $("focusReset").hidden =
        deadline === null && remaining === duration;

    $("focusStart").disabled =
        deadline === null && !workspace?.ready;

}

function stopInterval() {

    if (interval !== null) {
        clearInterval(interval);
    }

    interval = null;

}

function updateTimer() {

    if (deadline === null || !currentUser) return;

    remaining = Math.max(
        0,
        deadline - Date.now()
    );

    if (!remaining) {

        deadline = null;

        stopInterval();

        if (!finished) {

            finished = true;

         

        }

        $("focusStatus").textContent =

            "Lerneinheit abgeschlossen. Zeit für eine Pause!";

    }

    renderTimer();

}

function resetTimer() {

    stopInterval();

    deadline = null;

    remaining = duration;

    finished = false;

    $("focusStatus").textContent = "";

    renderTimer();

}

$("focusStart").addEventListener("click", () => {

    if (
        !currentUser ||
        (!workspace?.ready && deadline === null)
    ) return;

    if (deadline !== null) {

        updateTimer();

        if (deadline !== null) {

            deadline = null;

            stopInterval();

            $("focusStatus").textContent = "Pausiert";

        }

    } else {

        if (remaining === 0) {

            resetTimer();

        }

        deadline = Date.now() + remaining;

        $("focusStatus").textContent = "";

        interval = setInterval(updateTimer, 200);

    }

    renderTimer();

});

$("focusReset").addEventListener("click", resetTimer);

document.addEventListener(
    "visibilitychange",
    updateTimer
);

// LEARNING GARDEN

function renderGarden() {

    [1, 3, 5].forEach((threshold, index) => {

        document.querySelectorAll(".garden-plant")[index]

            .classList.toggle(

                "grown",

                state.sessions >= threshold

            );

    });

    const next = [1, 3, 5].find(
        threshold => state.sessions < threshold
    );

    $("gardenStatus").textContent =

        state.sessions === 0

            ? "Dein Garten beginnt mit der ersten Lerneinheit."

            : state.sessions +

              " Lerneinheit" +

              (state.sessions === 1 ? "" : "en") +

              " abgeschlossen." +

              (next

                  ? " Nächste Pflanze bei " + next + "."

                  : " Dein Garten blüht!");

}

// BENUTZERKONTEN UND DASHBOARD

function onSession(user) {

    if (!user) {

        workspace = null;

        currentUser = null;

        resetTimer();

        state = {
            tasks: [],
            sessions: 0
        };

        $("taskInput").value = "";

        $("taskForm").hidden = true;

        renderTasks();

        renderGarden();

        if (searchDialog.open) {

            searchDialog.close();

        }

        $("sidebarUsername").textContent = "Mein Konto";

        $("profileUsername").textContent = "";

        return;

    }

    const changed = currentUser?.id !== user.id;

    currentUser = user;

    const username =

        user.user_metadata?.username ||

        "Learnique-Nutzer";

    $("sidebarUsername").textContent = username;

    $("profileUsername").textContent = username;

    if (changed) {

        const ctx = {

            userId: user.id,

            ready: false,

            loading: false,

            taskBusy: false,

            focusBusy: false,

            pending: [],

            pendingTask: null,

            pendingStorageFailed: false

        };

        workspace = ctx;

        state = {
            tasks: [],
            sessions: 0
        };

        resetTimer();

        weekStart = mondayOf(new Date());

        selectedDate = new Date();

        $("taskInput").value = "";

        $("taskForm").hidden = true;

        readPending(ctx);

        renderWeek();

        renderTasks();

        renderGarden();

        openPage("overview");

        notice("Dein Lernbereich wird geladen …");

        setTimeout(() => {

            void syncWorkspace(ctx);

        }, 0);

    }

}

renderWeek();

renderTimer();

renderGarden();

// ANMELDUNG UND SUPABASE LADEN

Promise.all([

    import("./auth.js"),

    import("./supabase.js")

]).then(([{ initAuth }, { supabase }]) => {

    cloud = supabase;

    initAuth(onSession);

}).catch(error => {

    console.error(
        "Learnique-Authentifizierung:",
        error.message
    );

    $("authMessage").textContent =

        "Die Verbindung zu Supabase konnte nicht geladen werden. Prüfe supabase.js und öffne die Seite mit Live Server.";

    $("authMessage").className = "error";

    $("connectionMessage").textContent =

        "Die Anmeldung ist momentan nicht verfügbar. Bitte prüfe die Supabase-Verbindung.";

    $("submitBtn").disabled = true;

});
import("./materials.js").then(({ initMaterials }) => {
    initMaterials(() => currentUser);
}).catch(error => {
    console.error("Learnique Materialien:", error.message);
});
// LERNMETHODEN VERBINDEN

import("./methods.js").then(({ initMethods }) => {

    initMethods(() => currentUser);

}).catch(error => {

    console.error("Learnique Lernmethoden:", error.message);

});
// LERN-KI VERBINDEN

Promise.all([

    import("./ai.js"),

    import("./ai-engine.js")

]).then(([{ initAI }, { generateLocalAI }]) => {

    initAI(() => currentUser, generateLocalAI);

}).catch(error => {

    console.error("Learnique KI:", error.message);

});
// LERNPLAN VERBINDEN

import("./planner.js").then(({ initPlanner }) => {

    initPlanner(() => currentUser);

}).catch(error => {

    console.error("Learnique Lernplan:", error.message);

});
// FREUNDESBEREICH VERBINDEN

import("./friends.js").then(({ initFriends }) => {

    initFriends(() => currentUser);

}).catch(error => {

    console.error("Learnique Freunde:", error.message);

});
// LERNGRUPPEN VERBINDEN

import("./groups.js").then(({ initGroups }) => {

    initGroups(() => currentUser);

}).catch(error => {

    console.error("Learnique Lerngruppen:", error.message);

});
// TERMINE IN „MEINE WOCHE“

async function loadWeekAppointments() {

    const label = document.getElementById("selectedDateLabel");
    const userId = currentUser?.id;

    const request = (loadWeekAppointments.request || 0) + 1;
    loadWeekAppointments.request = request;

    label.style.whiteSpace = "pre-line";
    label.style.overflowWrap = "anywhere";

    if (!userId || document.getElementById("dashboard").hidden) {
        label.textContent = "";
        return;
    }

    const date = new Date(selectedDate);

    const key = date.getFullYear() + "-" +
        String(date.getMonth() + 1).padStart(2, "0") + "-" +
        String(date.getDate()).padStart(2, "0");

    const heading = dateFormat.format(date);

    const isCurrent = () =>
        request === loadWeekAppointments.request &&
        currentUser?.id === userId &&
        dateKey(selectedDate) === dateKey(date) &&
        !document.getElementById("dashboard").hidden;

    label.textContent = heading + " · Termine werden geladen …";

    try {

        await new Promise(resolve => setTimeout(resolve, 0));

        const { supabase } = await import("./supabase.js");

        if (!isCurrent()) return;

        const events = [];

        for (let start = 0; ; start += 200) {

            const { data, error } = await supabase
                .from("learnique_planner_events")
                .select("title,subject,event_time,completed")
                .eq("user_id", userId)
                .eq("event_date", key)
                .order("event_time", {
                    ascending: true,
                    nullsFirst: false
                })
                .order("id", { ascending: true })
                .range(start, start + 199);

            if (!isCurrent()) return;

            if (error) throw error;

            events.push(...(data || []));

            if (!data || data.length < 200) break;
        }

        if (!events.length) {

            label.textContent =
                heading + " · Keine Termine geplant.";

            return;
        }

        const lines = events.map(event =>
            (event.completed ? "✓ " : "• ") +
            (event.event_time
                ? event.event_time.slice(0, 5) + " Uhr – "
                : "") +
            event.title +
            (event.subject ? " · " + event.subject : "")
        );

        label.textContent = heading + "\n" + lines.join("\n");

    } catch (error) {

        if (!isCurrent()) return;

        console.error(
            "Learnique Wochenübersicht:",
            error.message
        );

        label.textContent =
            heading + " · Termine konnten nicht geladen werden.";
    }
}

const weekAppointmentsObserver = new MutationObserver(() => {

    if (
        document.getElementById("dashboard").hidden ||
        !document.getElementById("overviewPage").hidden
    ) {
        void loadWeekAppointments();
    }

});

weekAppointmentsObserver.observe(
    document.getElementById("overviewPage"),
    {
        attributes: true,
        attributeFilter: ["hidden"]
    }
);

weekAppointmentsObserver.observe(
    document.getElementById("dashboard"),
    {
        attributes: true,
        attributeFilter: ["hidden"]
    }
);