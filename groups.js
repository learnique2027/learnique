import { supabase } from "./supabase.js";

export function initGroups(getUser) {

    const dashboard = document.getElementById("dashboard");
    const subpage = document.getElementById("subpage");

    if (document.getElementById("groupsArea")) return;

    const style = document.createElement("link");

    style.rel = "stylesheet";
    style.href = new URL("./groups.css", import.meta.url).href;

    document.head.append(style);

    function el(tag, cls, value) {

        const node = document.createElement(tag);

        if (cls) node.className = cls;

        if (value !== undefined) node.textContent = value;

        return node;
    }

    function button(ctx, text, cls, action) {

        const b = el("button", cls, text);

        b.type = "button";
        b.disabled = ctx.busy || ctx.loading;

        b.addEventListener("click", action);

        return b;
    }

    function go(page) {

        document.querySelector(
            '.workspace-nav[data-page="' + page + '"]'
        )?.click();
    }

    const root = el("section");

    root.id = "groupsArea";
    root.hidden = true;

    subpage.append(root);

    let state = null;


    // BENUTZERDATEN

    function fresh(user) {

        return {

            userId: user.id,

            profile: null,
            groups: [],
            invites: [],
            friends: [],

            selected: null,
            creating: false,
            name: "",

            management: false,
            inviteName: "",

            ready: false,
            loading: false,
            busy: false,
            message: ""

        };
    }

    function valid(ctx) {

        return !!ctx &&
            state === ctx &&
            getUser()?.id === ctx.userId &&
            !dashboard.hidden;
    }

    function refresh(ctx) {

        if (valid(ctx) && !root.hidden) {
            render(ctx);
        }
    }


    // LERNGRUPPEN LADEN

    async function fetchState(ctx) {

        const { data, error } = await supabase.rpc(
            "learnique_group_state"
        );

        if (error) throw error;

        if (!valid(ctx)) return false;

        if (!data || typeof data !== "object") {
            throw new Error("Ungültige Gruppendaten.");
        }

        ctx.profile = data.profile || null;

        ctx.groups = Array.isArray(data.groups)
            ? data.groups
            : [];

        ctx.invites = Array.isArray(data.invites)
            ? data.invites
            : [];

        ctx.friends = Array.isArray(data.friends)
            ? data.friends
            : [];

        if (!ctx.groups.some(g => g.id === ctx.selected)) {

            ctx.selected = ctx.groups[0]?.id || null;
            ctx.management = false;
            ctx.inviteName = "";

        }

        ctx.ready = true;

        return true;
    }

    async function load(ctx) {

        if (!valid(ctx) || ctx.loading || ctx.busy) return;

        ctx.loading = true;
        ctx.ready = false;
        ctx.message = "Lerngruppen werden geladen …";

        refresh(ctx);

        try {

            if (await fetchState(ctx)) {
                ctx.message = "";
            }

        } catch (error) {

            console.error(
                "Learnique Lerngruppen:",
                error.message
            );

            if (valid(ctx)) {
                ctx.message =
                    "Lerngruppen konnten nicht geladen werden.";
            }

        } finally {

            ctx.loading = false;

            refresh(ctx);
        }
    }


    // AKTIONEN SPEICHERN

    async function perform(ctx, name, args, success) {

        if (
            !valid(ctx) ||
            !ctx.ready ||
            ctx.busy ||
            ctx.loading
        ) return;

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
                    "Diese Aktion ist nicht möglich.";

                return;
            }

            ctx.message =
                data.message || "Änderung gespeichert.";

            if (success) success(data);

            try {

                await fetchState(ctx);

            } catch (error) {

                console.error(
                    "Learnique Gruppen laden:",
                    error.message
                );

                if (valid(ctx)) {

                    ctx.ready = false;

                    ctx.message =
                        "Änderung gespeichert. Bitte lade die Gruppen erneut.";

                }
            }

        } catch (error) {

            console.error(
                "Learnique Lerngruppen:",
                error.message
            );

            if (valid(ctx)) {
                ctx.message =
                    "Die Änderung konnte nicht gespeichert werden.";
            }

        } finally {

            ctx.busy = false;

            refresh(ctx);
        }
    }

    function act(
        ctx,
        action,
        groupId,
        username = null,
        memberId = null,
        success
    ) {

        void perform(

            ctx,

            "learnique_group_action",

            {
                p_action: action,
                p_group_id: groupId,
                p_username: username,
                p_member_id: memberId
            },

            success

        );
    }


    // NEUE LERNGRUPPE ERSTELLEN

    function newGroup(ctx) {

        const form = el("form", "lq-groups-form");

        form.append(
            el("h3", "", "Neue Lerngruppe")
        );

        const label = el(
            "label",
            "lq-groups-field",
            "Gruppenname"
        );

        const input = el("input");

        input.type = "text";
        input.placeholder = "Name deiner Lerngruppe";
        input.maxLength = 60;
        input.required = true;
        input.value = ctx.name;
        input.disabled = ctx.busy;

        input.addEventListener("input", () => {
            ctx.name = input.value;
        });

        label.append(input);

        form.append(label);

        const actions = el("div", "lq-groups-actions");

        const save = el(
            "button",
            "lq-groups-primary",
            "Gruppe erstellen"
        );

        save.type = "submit";
        save.disabled = ctx.busy;

        actions.append(

            save,

            button(
                ctx,
                "Abbrechen",
                "lq-groups-secondary",

                () => {

                    ctx.creating = false;
                    ctx.name = "";

                    render(ctx);
                }
            )
        );

        form.append(actions);

        form.addEventListener("submit", event => {

            event.preventDefault();

            const name = ctx.name.trim();

            if (!name) {

                ctx.message =
                    "Gib deiner Lerngruppe einen Namen.";

                refresh(ctx);

                return;
            }

            void perform(

                ctx,

                "learnique_group_create",

                {
                    p_name: name
                },

                data => {

                    ctx.creating = false;
                    ctx.name = "";
                    ctx.selected = data.id;
                    ctx.management = false;
                    ctx.inviteName = "";

                }

            );
        });

        root.append(form);
    }


    // GRUPPENEINLADUNGEN

    function invitations(ctx) {

        if (!ctx.invites.length) return;

        const panel = el("section", "lq-group-invites");

        panel.append(
            el("h3", "",
                "Einladungen (" + ctx.invites.length + ")")
        );

        ctx.invites.forEach(invite => {

            const row = el("div", "lq-group-person");

            const info = el("div", "lq-group-person-info");

            info.append(

                el("strong", "", invite.group_name),

                el("small", "",
                    "Einladung von @" + invite.owner_username)
            );

            row.append(

                info,

                button(
                    ctx,
                    "Annehmen",
                    "lq-groups-primary",

                    () => act(
                        ctx,
                        "accept",
                        invite.group_id,
                        null,
                        null,

                        () => {

                            ctx.selected = invite.group_id;
                            ctx.management = false;
                            ctx.inviteName = "";

                        }
                    )
                ),

                button(
                    ctx,
                    "Ablehnen",
                    "lq-groups-secondary",

                    () => act(
                        ctx,
                        "decline",
                        invite.group_id
                    )
                )
            );

            panel.append(row);
        });

        root.append(panel);
    }


    // MITGLIEDER

    function members(group) {

        return [

            {
                username: group.owner_username,
                status: "accepted",
                owner: true
            },

            ...(Array.isArray(group.members)
                ? group.members
                : [])

        ];
    }

    function avatar(person) {

        const badge = el(
            "span",
            "lq-group-avatar",
            (person.username?.[0] || "?").toUpperCase()
        );

        badge.title = person.username || "";

        badge.setAttribute(
            "aria-label",
            person.username || "Mitglied"
        );

        return badge;
    }

    function countText(group) {

        const count = members(group).filter(
            m => m.status === "accepted"
        ).length;

        return count +
            (count === 1 ? " Mitglied" : " Mitglieder");
    }


    // KREATIVE GRUPPENORDNER

    function folders(ctx) {

        const grid = el("div", "lq-group-folders");

        ctx.groups.forEach(group => {

            const selected = group.id === ctx.selected;

            const folder = button(

                ctx,

                "",

                "lq-group-folder" +
                (selected ? " active" : ""),

                () => {

                    ctx.selected = group.id;

                    ctx.management = false;
                    ctx.inviteName = "";
                    ctx.message = "";

                    render(ctx);
                }

            );

            folder.setAttribute(
                "aria-pressed",
                String(selected)
            );

            folder.append(

                el("strong", "", group.name),

                el("small", "", countText(group))
            );

            grid.append(folder);
        });

        root.append(grid);
    }


    // GRUPPENMITGLIEDER VERWALTEN

    function management(ctx, group, body) {

        const panel = el("section", "lq-group-management");

        panel.append(
            el("h4", "", "Gruppenmitglieder")
        );

        members(group).forEach(person => {

            const row = el("div", "lq-group-person");

            const info = el("div", "lq-group-person-info");

            info.append(

                el("strong", "", person.username),

                el("small", "", person.owner

                    ? "Gruppenbesitzer"

                    : person.status === "invited"

                        ? "Einladung offen"

                        : "Mitglied")

            );

            row.append(avatar(person), info);

            if (group.owner && !person.owner) {

                const pending = person.status === "invited";

                row.append(

                    button(

                        ctx,

                        pending
                            ? "Zurückziehen"
                            : "Entfernen",

                        "lq-groups-secondary",

                        () => {

                            if (confirm(

                                pending
                                    ? "Einladung zurückziehen?"
                                    : "Mitglied entfernen?"

                            )) {

                                act(
                                    ctx,
                                    "remove",
                                    group.id,
                                    null,
                                    person.id
                                );
                            }
                        }
                    )
                );
            }

            panel.append(row);
        });


        // FREUNDE EINLADEN

        if (group.owner) {

            const names = new Set(
                members(group).map(person => person.username)
            );

            const available = ctx.friends.filter(
                friend => !names.has(friend.username)
            );

            if (available.length) {

                const form = el("form", "lq-groups-form");

                const label = el(
                    "label",
                    "lq-groups-field",
                    "Freund einladen"
                );

                const select = el("select");

                select.required = true;
                select.disabled = ctx.busy;

                const placeholder = el(
                    "option",
                    "",
                    "Freund auswählen"
                );

                placeholder.value = "";

                select.append(placeholder);

                available.forEach(friend => {

                    const option = el(
                        "option",
                        "",
                        friend.username
                    );

                    option.value = friend.username;

                    select.append(option);
                });

                if (!available.some(
                    f => f.username === ctx.inviteName
                )) {

                    ctx.inviteName = "";
                }

                select.value = ctx.inviteName;

                select.addEventListener("change", () => {
                    ctx.inviteName = select.value;
                });

                label.append(select);

                const submit = el(
                    "button",
                    "lq-groups-primary",
                    "Einladung senden"
                );

                submit.type = "submit";
                submit.disabled = ctx.busy;

                form.append(label, submit);

                form.addEventListener("submit", event => {

                    event.preventDefault();

                    if (!ctx.inviteName) return;

                    act(

                        ctx,

                        "invite",

                        group.id,

                        ctx.inviteName,

                        null,

                        () => {
                            ctx.inviteName = "";
                        }
                    );

                });

                panel.append(form);

            } else {

                panel.append(

                    el("p", "",
                        "Keine weiteren bestätigten Freunde zum Einladen.")

                );
            }
        }

        body.append(panel);
    }


    // KREATIVE KARTEIKARTEN-ILLUSTRATION

    function illustration() {

        const art = el("div", "lq-group-material-art");

        art.setAttribute("aria-hidden", "true");

        const back = el("div", "lq-group-sheet back");

        const middle = el("div", "lq-group-sheet middle");

        const front = el("div", "lq-group-sheet front");

        front.append(

            el("span", "lq-group-sheet-line"),

            el("span", "lq-group-sheet-line"),

            el("span", "lq-group-sheet-line short")

        );

        art.append(

            back,

            middle,

            front,

            el("span", "lq-group-sparkle", "✧")

        );

        return art;
    }


    // AUSGEWÄHLTE LERNGRUPPE

    function workspace(ctx, group) {

        const panel = el("section", "lq-group-workspace");

        const hero = el("div", "lq-group-hero");

        const copy = el("div", "lq-group-hero-copy");

        copy.append(

            el("h3", "", group.name),

            el("p", "",
                countText(group) + " · Private Lerngruppe")

        );

        const side = el("div", "lq-group-hero-side");

        const avatars = el("div", "lq-group-avatars");

        members(group).filter(
            m => m.status === "accepted"
        ).forEach(person => {

            avatars.append(avatar(person));

        });

        side.append(

            avatars,

            button(

                ctx,

                ctx.management ? "Schließen" : "Mitglieder",

                "lq-groups-secondary",

                () => {

                    ctx.management = !ctx.management;

                    render(ctx);
                }
            )
        );

        hero.append(copy, side);

        panel.append(hero);

        const body = el("div", "lq-group-body");

        if (ctx.management) {
            management(ctx, group, body);
        }


        // GEMEINSAME BIBLIOTHEK

        const heading = el("div", "lq-group-library-heading");

        heading.append(
            el("h4", "", "Gemeinsame Bibliothek")
        );

        body.append(heading);

        const empty = el("div", "lq-group-empty");

        empty.append(

            illustration(),

            el("p", "",
                "Das Teilen von Lernmaterialien wird im nächsten Schritt verbunden.")

        );

        body.append(empty);


        // GRUPPE VERLASSEN ODER LÖSCHEN

        if (ctx.management) {

            const footer = el("div", "lq-group-footer");

            footer.append(

                button(

                    ctx,

                    group.owner
                        ? "Gruppe löschen"
                        : "Gruppe verlassen",

                    "lq-groups-danger",

                    () => {

                        if (confirm(

                            group.owner

                                ? "Diese Lerngruppe wirklich löschen?"

                                : "Diese Lerngruppe verlassen?"

                        )) {

                            act(

                                ctx,

                                group.owner
                                    ? "delete"
                                    : "leave",

                                group.id,

                                null,

                                null,

                                () => {

                                    ctx.selected = null;
                                    ctx.management = false;

                                }
                            );
                        }
                    }
                )
            );

            body.append(footer);
        }

        panel.append(body);

        root.append(panel);
    }


    // LERNGRUPPENBEREICH ANZEIGEN

    function render(ctx) {

        if (!valid(ctx) || root.hidden) return;

        root.replaceChildren();

        if (ctx.message) {

            const msg = el(
                "p",
                "lq-groups-message",
                ctx.message
            );

            msg.setAttribute("role", "status");

            root.append(msg);
        }

        if (!ctx.ready) {

            if (!ctx.loading && !ctx.busy) {

                root.append(

                    button(
                        ctx,
                        "Erneut laden",
                        "lq-groups-secondary",

                        () => load(ctx)
                    )
                );
            }

            return;
        }


        // FREUNDESPROFIL ERFORDERLICH

        if (!ctx.profile) {

            const empty = el("div", "lq-group-empty");

            empty.append(

                el("p", "",
                    "Erstelle zuerst dein Freundesprofil."),

                button(

                    ctx,

                    "Zum Freundesbereich",

                    "lq-groups-primary",

                    () => go("friends")
                )
            );

            root.append(empty);

            return;
        }


        // OBERE BUTTONS

        const toolbar = el("div", "lq-groups-toolbar");

        toolbar.append(

            button(

                ctx,

                "Aktualisieren",

                "lq-groups-secondary",

                () => load(ctx)
            ),

            button(

                ctx,

                "+ Neue Gruppe",

                "lq-groups-primary",

                () => {

                    ctx.creating = true;

                    render(ctx);
                }
            )
        );

        root.append(toolbar);

        if (ctx.creating) {
            newGroup(ctx);
        }

        invitations(ctx);


        // NOCH KEINE LERNGRUPPEN

        if (!ctx.groups.length) {

            const empty = el("div", "lq-group-empty");

            empty.append(

                illustration(),

                el("p", "",
                    "Du hast noch keine Lerngruppe.")

            );

            root.append(empty);

            return;
        }


        folders(ctx);

        const group = ctx.groups.find(
            g => g.id === ctx.selected
        );

        if (group) {
            workspace(ctx, group);
        }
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
            page === "groups";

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

        {
            childList: true
        }

    );

    update();

}