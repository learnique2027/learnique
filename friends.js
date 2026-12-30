import { supabase } from "./supabase.js";

export function initFriends(getUser) {

    const dashboard = document.getElementById("dashboard");
    const subpage = document.getElementById("subpage");

    if (document.getElementById("friendsArea")) return;

    const style = document.createElement("link");

    style.rel = "stylesheet";
    style.href = new URL("./friends.css", import.meta.url).href;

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

    root.id = "friendsArea";
    root.hidden = true;

    subpage.append(root);

    let state = null;

    // BENUTZERDATEN

    function fresh(user) {

        const name = (
            user.user_metadata?.username || ""
        ).toLowerCase();

        return {
            userId: user.id,
            profile: null,
            connections: [],
            blocked: [],
            ready: false,
            loading: false,
            busy: false,
            message: "",
            tab: "friends",
            search: "",
            editing: false,

            draft: {
                username: /^[a-z0-9_]{3,24}$/.test(name)
                    ? name
                    : "",

                discoverable: false
            }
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

    // FREUNDESDATEN LADEN

    async function fetchState(ctx) {

        const { data, error } = await supabase.rpc(
            "learnique_social_state"
        );

        if (error) throw error;

        if (!valid(ctx)) return false;

        if (!data || typeof data !== "object") {
            throw new Error("Ungültige Freundesdaten.");
        }

        ctx.profile = data.profile || null;

        ctx.connections = Array.isArray(data.connections)
            ? data.connections
            : [];

        ctx.blocked = Array.isArray(data.blocked)
            ? data.blocked
            : [];

        ctx.ready = true;

        return true;
    }

    async function load(ctx) {

        if (!valid(ctx) || ctx.loading || ctx.busy) return;

        ctx.loading = true;
        ctx.ready = false;
        ctx.message = "Freundesbereich wird geladen …";

        refresh(ctx);

        try {

            if (await fetchState(ctx)) {
                ctx.message = "";
            }

        } catch (error) {

            console.error("Learnique Freunde:", error.message);

            if (valid(ctx)) {
                ctx.message =
                    "Freundesdaten konnten nicht geladen werden.";
            }

        } finally {

            ctx.loading = false;

            refresh(ctx);
        }
    }

    // AKTIONEN SPEICHERN

    async function perform(ctx, name, args, onSuccess) {

        if (!valid(ctx) || !ctx.ready || ctx.busy) return;

        ctx.busy = true;
        ctx.message = "Änderung wird gespeichert …";

        refresh(ctx);

        try {

            const { data, error } =
                await supabase.rpc(name, args);

            if (error) throw error;

            if (!valid(ctx)) return;

            if (!data?.ok) {

                ctx.message = data?.message ||
                    "Die Aktion konnte nicht ausgeführt werden.";

                return;
            }

            ctx.message = data.message ||
                "Änderung gespeichert.";

            if (onSuccess) onSuccess();

            try {

                await fetchState(ctx);

            } catch (error) {

                console.error(
                    "Learnique Freunde laden:",
                    error.message
                );

                if (valid(ctx)) {

                    ctx.ready = false;

                    ctx.message =
                        "Änderung gespeichert. Bitte lade die Freundesdaten erneut.";
                }
            }

        } catch (error) {

            console.error("Learnique Freunde:", error.message);

            if (valid(ctx)) {

                ctx.message =
                    "Die Änderung konnte nicht gespeichert werden.";
            }

        } finally {

            ctx.busy = false;

            refresh(ctx);
        }
    }

    // FREUNDESPROFIL ERSTELLEN

    function profileForm(ctx) {

        const form = el("form", "lq-friends-profile");

        form.append(

            el("h3", "", ctx.profile
                ? "Freundesprofil bearbeiten"
                : "Dein Freundesprofil erstellen"),

            el("p", "",
                "Wähle einen eindeutigen Namen, den du mit Personen teilen kannst, die du kennst.")
        );

        const label = el("label", "lq-friends-field");

        label.append(el("span", "", "Benutzername"));

        const username = el("input");

        username.type = "text";
        username.value = ctx.draft.username;
        username.maxLength = 24;
        username.minLength = 3;
        username.pattern = "[A-Za-z0-9_]{3,24}";
        username.required = true;
        username.disabled = ctx.busy;
        username.autocomplete = "off";

        username.placeholder =
            "3–24 Buchstaben, Zahlen oder _";

        username.addEventListener("input", () => {
            ctx.draft.username = username.value;
        });

        label.append(username);

        const privacy = el("label");

        const discoverable = el("input");

        discoverable.type = "checkbox";
        discoverable.checked = ctx.draft.discoverable;
        discoverable.disabled = ctx.busy;

        discoverable.addEventListener("change", () => {
            ctx.draft.discoverable = discoverable.checked;
        });

        privacy.append(

            discoverable,

            document.createTextNode(
                " Freundschaftsanfragen über meinen Benutzernamen erlauben"
            )
        );

        const actions = el("div", "lq-friends-actions");

        const submit = el(
            "button",
            "lq-friends-primary",
            "Profil speichern"
        );

        submit.type = "submit";
        submit.disabled = ctx.busy || !ctx.ready;

        actions.append(submit);

        if (ctx.profile) {

            const cancel = button(
                "Abbrechen",
                "lq-friends-secondary",
                () => {

                    ctx.editing = false;
                    ctx.message = "";

                    render(ctx);
                }
            );

            cancel.disabled = ctx.busy;

            actions.append(cancel);
        }

        form.append(
            label,
            privacy,

            el("small", "",
                "Deine E-Mail-Adresse wird im Freundesbereich nicht angezeigt. Verwende möglichst keinen echten vollständigen Namen."),

            actions
        );

        form.addEventListener("submit", event => {

            event.preventDefault();

            void perform(
                ctx,
                "learnique_social_profile",
                {
                    p_username:
                        ctx.draft.username.trim().toLowerCase(),

                    p_discoverable:
                        ctx.draft.discoverable
                },

                () => {
                    ctx.editing = false;
                }
            );
        });

        root.append(form);
    }

    // EIGENES PROFIL ANZEIGEN

    function profileSummary(ctx) {

        const panel = el("section", "lq-friends-profile");

        panel.append(

            el("strong", "",
                "Dein Freundesname: @" + ctx.profile.username),

            el("small", "", ctx.profile.discoverable
                ? "Freundschaftsanfragen aktiviert"
                : "Nicht über den Namen auffindbar")
        );

        const edit = button(
            "Profil & Privatsphäre",
            "lq-friends-secondary",
            () => {

                ctx.editing = true;

                ctx.draft = {
                    username: ctx.profile.username,
                    discoverable: ctx.profile.discoverable
                };

                render(ctx);
            }
        );

        edit.disabled = ctx.busy;

        panel.append(edit);

        root.append(panel);
    }

    // FREUNDE HINZUFÜGEN

    function hero(ctx) {

        const panel = el("div", "lq-friends-hero");

        const copy = el("div", "lq-friends-hero-copy");

        copy.append(el("h2", "", "Freunde hinzufügen"));

        const form = el("form", "lq-friends-search");

        const input = el("input");

        input.type = "search";
        input.placeholder = "Genauen Benutzernamen eingeben";

        input.setAttribute(
            "aria-label",
            "Benutzername eines Freundes"
        );

        input.autocomplete = "off";
        input.value = ctx.search;
        input.maxLength = 24;
        input.required = true;
        input.disabled = ctx.busy;

        input.addEventListener("input", () => {
            ctx.search = input.value;
        });

        const send = el(
            "button",
            "lq-friends-primary",
            "Anfrage senden"
        );

        send.type = "submit";
        send.disabled = ctx.busy || !ctx.ready;

        form.append(input, send);

        form.addEventListener("submit", event => {

            event.preventDefault();

            void perform(
                ctx,
                "learnique_social_request",
                {
                    p_username:
                        ctx.search.trim().toLowerCase()
                },

                () => {

                    ctx.search = "";
                    ctx.tab = "requests";
                }
            );
        });

        copy.append(form);

        // KREATIVE ILLUSTRATION

        const art = el("div", "lq-friends-art");

        art.setAttribute("aria-hidden", "true");

        [
            "lq-friends-art-card",
            "lq-friends-art-card second"

        ].forEach(cls => {

            const card = el("div", cls);

            card.append(
                el("span", "lq-friends-art-person")
            );

            art.append(card);
        });

        art.append(
            el("span", "lq-friends-sparkle", "✧")
        );

        panel.append(copy, art);

        root.append(panel);
    }

    // FREUNDSCHAFTEN VERWALTEN

    function act(ctx, person, action) {

        if (ctx.busy || !ctx.ready) return;

        if (
            action === "remove" &&
            !confirm("Diese Freundschaft entfernen?")
        ) return;

        if (
            action === "block" &&
            !confirm(
                "Diesen Nutzer blockieren? Damit wird auch die Verbindung entfernt."
            )
        ) return;

        void perform(
            ctx,
            "learnique_social_action",
            {
                p_action: action,
                p_id: person.id
            }
        );
    }

    function actionButton(
        ctx,
        person,
        label,
        action,
        danger = false
    ) {

        const control = button(

            label,

            danger
                ? "lq-friends-danger"
                : "lq-friends-secondary",

            () => act(ctx, person, action)
        );

        control.disabled = ctx.busy || !ctx.ready;

        return control;
    }

    function avatar(person) {

        return el(
            "span",
            "lq-friend-avatar",
            (person.username?.[0] || "?").toUpperCase()
        );
    }

    // MEINE FREUNDE

    function friendsView(ctx) {

        const friends = ctx.connections.filter(
            c => c.status === "accepted"
        );

        if (!friends.length) {

            root.append(
                el("p", "lq-friends-empty",
                    "Noch keine Freunde hinzugefügt.")
            );

            return;
        }

        const grid = el("div", "lq-friends-grid");

        friends.forEach(person => {

            const card = el("article", "lq-friend-card");

            card.append(
                avatar(person),
                el("h3", "", person.username)
            );

            const actions = el("div", "lq-friends-actions");

            actions.append(

                actionButton(
                    ctx, person, "Entfernen", "remove"
                ),

                actionButton(
                    ctx, person, "Blockieren", "block", true
                )
            );

            card.append(actions);

            grid.append(card);
        });

        root.append(grid);
    }

    // FREUNDSCHAFTSANFRAGEN

    function requestsView(ctx) {

        const requests = ctx.connections.filter(
            c => c.status === "pending"
        );

        if (!requests.length) {

            root.append(
                el("p", "lq-friends-empty",
                    "Keine offenen Freundschaftsanfragen.")
            );

            return;
        }

        const list = el("div", "lq-friends-requests");

        requests.forEach(person => {

            const incoming =
                person.direction === "incoming";

            const row = el(
                "article",
                "lq-friend-request"
            );

            const info = el(
                "div",
                "lq-friend-request-info"
            );

            info.append(

                el("strong", "", person.username),

                el("div", "", incoming
                    ? "Möchte mit dir befreundet sein"
                    : "Anfrage gesendet")
            );

            row.append(avatar(person), info);

            const actions = el("div", "lq-friends-actions");

            if (incoming) {

                const accept = button(
                    "Annehmen",
                    "lq-friends-primary",
                    () => act(ctx, person, "accept")
                );

                accept.disabled = ctx.busy || !ctx.ready;

                actions.append(

                    accept,

                    actionButton(
                        ctx, person, "Ablehnen", "decline"
                    )
                );

            } else {

                actions.append(
                    actionButton(
                        ctx, person, "Zurückziehen", "cancel"
                    )
                );
            }

            actions.append(
                actionButton(
                    ctx, person, "Blockieren", "block", true
                )
            );

            row.append(actions);

            list.append(row);
        });

        root.append(list);
    }

    // BLOCKIERTE NUTZER

    function blockedView(ctx) {

        if (!ctx.blocked.length) {

            root.append(
                el("p", "lq-friends-empty",
                    "Du hast keine Nutzer blockiert.")
            );

            return;
        }

        const list = el("div", "lq-friends-requests");

        ctx.blocked.forEach(person => {

            const row = el("article", "lq-friend-request");

            const info = el("div", "lq-friend-request-info");

            info.append(

                el("strong", "", person.username),

                el("div", "", "Blockiert")
            );

            row.append(

                avatar(person),

                info,

                actionButton(
                    ctx,
                    person,
                    "Blockierung aufheben",
                    "unblock"
                )
            );

            list.append(row);
        });

        root.append(list);
    }

    // LERNGRUPPEN

    function groupsPanel(ctx) {

        const panel = el("div", "lq-friends-groups");

        const copy = el("div", "lq-friends-groups-copy");

        copy.append(

            el("h3", "", "Meine Lerngruppen"),

            el("p", "",
                "Gemeinsam lernen und Materialien teilen.")
        );

        panel.append(

            el("span", "lq-friends-groups-icon", "♧"),

            copy,

            button(
                "Öffnen →",
                "lq-friends-secondary",
                () => {

                    const nav = document.querySelector(
                        '.workspace-nav[data-page="groups"]'
                    );

                    if (nav) nav.click();
                }
            )
        );

        root.append(panel);
    }

    // FREUNDESBEREICH ANZEIGEN

    function render(ctx) {

        if (!valid(ctx) || root.hidden) return;

        root.replaceChildren();

        if (ctx.message) {

            const msg = el(
                "p",
                "lq-friends-message",
                ctx.message
            );

            msg.setAttribute("role", "status");

            root.append(msg);
        }

        if (!ctx.ready) {

            if (!ctx.loading && !ctx.busy) {

                root.append(
                    button(
                        "Erneut laden",
                        "lq-friends-secondary",
                        () => load(ctx)
                    )
                );
            }

            return;
        }

        if (!ctx.profile) {

            profileForm(ctx);

            return;
        }

        if (ctx.editing) {

            profileForm(ctx);

        } else {

            profileSummary(ctx);
        }

        hero(ctx);

        const tabs = el("div", "lq-friends-tabs");

        const count = ctx.connections.filter(
            c => c.status === "pending" &&
                 c.direction === "incoming"
        ).length;

        [
            ["friends", "Meine Freunde"],

            ["requests", "Anfragen" +
                (count ? " (" + count + ")" : "")],

            ["blocked", "Blockiert"]

        ].forEach(([id, label]) => {

            const tab = button(

                label,

                "lq-friends-tab" +
                    (ctx.tab === id ? " active" : ""),

                () => {

                    ctx.tab = id;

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

        if (ctx.tab === "friends") {

            friendsView(ctx);

        } else if (ctx.tab === "requests") {

            requestsView(ctx);

        } else {

            blockedView(ctx);
        }

        const reload = button(

            "Aktualisieren",

            "lq-friends-secondary",

            () => load(ctx)
        );

        reload.disabled = ctx.busy || ctx.loading;

        root.append(reload);

        groupsPanel(ctx);
    }

    // NAVIGATION UND ANMELDESTATUS

    function update() {

        const user = dashboard.hidden ? null : getUser();

        const userId = user?.id || null;

        const page = document.querySelector(
            ".workspace-nav.active"
        )?.dataset.page;

        const visible =
            !!userId &&
            !subpage.hidden &&
            page === "friends";

        const wasVisible = !root.hidden;

        if (state?.userId !== userId) {

            state = userId ? fresh(user) : null;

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