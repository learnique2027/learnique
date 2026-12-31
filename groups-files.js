import { supabase } from "./supabase.js";

const BUCKET = "learnique-group-files";

const MAX_BYTES = 10 * 1024 * 1024;

const types = {

    pdf: ["application/pdf", "PDF"],

    docx: [
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Word"
    ],

    txt: ["text/plain", "Textdatei"],

    jpg: ["image/jpeg", "Bild"],

    jpeg: ["image/jpeg", "Bild"],

    png: ["image/png", "Bild"],

    webp: ["image/webp", "Bild"]

};


export function mountGroupFiles(

    parent,
    group,
    isCurrent,
    locked = false

) {

    const section = document.createElement("section");

    section.className = "lq-group-files";

    parent.append(section);

    let files = [];
    let chosen = null;

    let ready = false;
    let busy = false;
    let message = "";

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

            if (active() && !busy && !locked) {
                action();
            }

        });

        return b;
    }


    function typeOf(name) {

        const extension = String(name)
            .split(".")
            .pop()
            .toLowerCase();

        return Object.hasOwn(types, extension)

            ? types[extension]

            : null;
    }


    function sizeText(size) {

        return size < 1024 * 1024

            ? Math.max(1, Math.round(size / 1024)) + " KB"

            : (size / (1024 * 1024))
                .toFixed(1)
                .replace(".", ",") + " MB";

    }


    // SUPABASE-FUNKTIONEN AUFRUFEN

    async function rpc(action, args = {}) {

        const { data, error } = await supabase.rpc(

            "learnique_group_file_api",

            {
                p_action: action,
                ...args
            }

        );

        if (error) {

            console.error(
                "Learnique Dateien:",
                error.message
            );

            throw new Error(
                "Die Dateiaktion konnte nicht ausgeführt werden."
            );
        }

        if (!data?.ok) {

            throw new Error(

                data?.message ||

                "Die Dateiaktion ist nicht möglich."

            );
        }

        return data;
    }


    // DATEIEN LADEN

    async function readFiles() {

        const data = await rpc(

            "list",

            {
                p_group_id: group.id
            }

        );

        if (!active()) return;

        files = Array.isArray(data.files)

            ? data.files

            : [];

        ready = true;
    }


    async function load() {

        if (!active() || busy || locked) return;

        busy = true;
        ready = false;

        message = "Dateien werden geladen …";

        draw();

        try {

            await readFiles();

            if (active()) message = "";

        } catch (error) {

            if (active()) message = error.message;

        } finally {

            busy = false;

            if (active()) draw();
        }
    }


    // EIGENE DATEI AUSWÄHLEN

    function choose(file) {

        chosen = null;
        message = "";

        if (file) {

            const type = typeOf(file.name);

            if (!type || !file.name.includes(".")) {

                message =
                    "Bitte wähle eine PDF-, DOCX-, TXT-, JPG-, PNG- oder WEBP-Datei.";

            } else if (

                file.size < 1 ||

                file.size > MAX_BYTES

            ) {

                message =
                    "Die Datei muss zwischen 1 Byte und 10 MB groß sein.";

            } else if (file.name.length > 150) {

                message = "Der Dateiname ist zu lang.";

            } else if (

                file.type &&

                file.type !== type[0] &&

                file.type !== "application/octet-stream"

            ) {

                message =
                    "Dateiendung und Dateityp stimmen nicht überein.";

            } else {

                chosen = file;
            }
        }

        draw();
    }


    // FEHLGESCHLAGENE UPLOADS BEREINIGEN

    async function cleanup(reservation) {

        if (!reservation || !active()) return;

        try {

            await supabase.storage
                .from(BUCKET)
                .remove([reservation.path]);

            if (active()) {

                await rpc(

                    "forget",

                    {
                        p_file_id: reservation.id
                    }

                );
            }

        } catch (error) {

            console.error(

                "Learnique Upload-Bereinigung:",

                error.message

            );
        }
    }


    // DATEI HOCHLADEN UND TEILEN

    async function upload() {

        if (

            !active() ||

            busy ||

            locked ||

            !chosen ||

            !ready

        ) return;


        const file = chosen;

        const type = typeOf(file.name);

        if (!type) return;


        let reservation = null;

        let finished = false;


        busy = true;

        message = "Datei wird hochgeladen … Bitte warte.";

        draw();

        try {

            reservation = await rpc(

                "reserve",

                {
                    p_group_id: group.id,
                    p_name: file.name,
                    p_mime: type[0],
                    p_size: file.size
                }

            );

            if (!active()) return;


            const { error } = await supabase.storage

                .from(BUCKET)

                .upload(

                    reservation.path,

                    file,

                    {
                        contentType: type[0],
                        upsert: false,
                        cacheControl: "0"
                    }

                );


            if (error) {

                console.error(
                    "Learnique Datei-Upload:",
                    error.message
                );

                throw new Error(
                    "Die Datei konnte nicht hochgeladen werden."
                );

            }

            if (!active()) return;


            await rpc(

                "finish",

                {
                    p_file_id: reservation.id
                }

            );

            finished = true;

            if (!active()) return;

            chosen = null;
            ready = false;

            message = "Datei erfolgreich geteilt!";


            try {

                await readFiles();

            } catch (error) {

                if (active()) {

                    message =
                        "Datei geteilt. Bitte lade die Dateiliste erneut.";

                }
            }

        } catch (error) {

            if (!finished && active()) {

                await cleanup(reservation);

            }

            if (active()) message = error.message;

        } finally {

            busy = false;

            if (active()) draw();
        }
    }


    // GETEILTE DATEI HERUNTERLADEN

    async function download(file) {

        if (!active() || busy || locked) return;

        busy = true;

        message = "Datei wird heruntergeladen …";

        draw();


        let url = null;

        try {

            const { data, error } =
                await supabase.storage

                    .from(BUCKET)

                    .download(file.path);


            if (error || !data) {

                throw new Error(

                    "Die Datei ist nicht mehr verfügbar oder du hast keinen Zugriff."

                );
            }

            if (!active()) return;


            url = URL.createObjectURL(

                new Blob(

                    [data],

                    {
                        type: "application/octet-stream"
                    }

                )

            );


            const link = document.createElement("a");

            link.href = url;

            link.download = file.name;

            link.rel = "noopener";

            section.append(link);

            link.click();

            link.remove();


            message = "Download gestartet.";

        } catch (error) {

            if (active()) message = error.message;

        } finally {

            if (url) {

                setTimeout(

                    () => URL.revokeObjectURL(url),

                    30000

                );
            }

            busy = false;

            if (active()) draw();
        }
    }


    // GETEILTE DATEI ENTFERNEN

    async function remove(file) {

        if (

            !active() ||

            busy ||

            locked ||

            !file.can_remove

        ) return;


        if (!confirm(

            "Diese Datei aus der Lerngruppe entfernen?"

        )) return;


        busy = true;

        message = "Datei wird entfernt …";

        draw();


        try {

            const { error } = await supabase.storage

                .from(BUCKET)

                .remove([file.path]);


            if (error) {

                throw new Error(

                    "Die Datei konnte nicht entfernt werden."

                );

            }

            if (!active()) return;


            await rpc(

                "forget",

                {
                    p_file_id: file.id
                }

            );


            ready = false;

            message = "Datei entfernt.";


            try {

                await readFiles();

            } catch (error) {

                if (active()) {

                    message =
                        "Datei entfernt. Bitte lade die Dateiliste erneut.";

                }
            }

        } catch (error) {

            if (active()) message = error.message;

        } finally {

            busy = false;

            if (active()) draw();
        }
    }


    // UPLOAD-FORMULAR

    function uploadForm() {

        const form = el(

            "form",

            "lq-groups-form lq-group-file-upload"

        );

        const label = el(

            "label",

            "lq-groups-field",

            "Eigene Datei auswählen"

        );


        const input = el("input");

        input.type = "file";

        input.accept =
            ".pdf,.docx,.txt,.jpg,.jpeg,.png,.webp";

        input.disabled = busy || locked;


        input.addEventListener("change", () => {

            choose(input.files?.[0]);

        });


        label.append(input);

        form.append(label);

        form.append(

            el("small", "",

                "PDF, DOCX, TXT, JPG, PNG oder WEBP · max. 10 MB")

        );


        if (chosen) {

            form.append(

                el(

                    "strong",

                    "",

                    chosen.name + " · " +
                    sizeText(chosen.size)

                ),

                el("p", "",

                    "Die Originaldatei wird mit den berechtigten Mitgliedern dieser Gruppe geteilt.")

            );
        }


        const actions = el(

            "div",

            "lq-groups-actions"

        );


        const submit = el(

            "button",

            "lq-groups-primary",

            "Datei teilen"

        );

        submit.type = "submit";

        submit.disabled = !chosen || busy || locked;


        actions.append(submit);


        if (chosen) {

            actions.append(

                button(

                    "Abbrechen",

                    "lq-groups-secondary",

                    () => {

                        chosen = null;

                        message = "";

                        draw();

                    }

                )
            );
        }


        form.append(actions);


        form.addEventListener("submit", event => {

            event.preventDefault();

            void upload();

        });


        section.append(form);
    }


    // GETEILTE DATEIEN ANZEIGEN

    function fileList() {

        if (!files.length) {

            const empty = el("div", "lq-group-empty");

            empty.append(

                el("p", "", "Noch keine Dateien geteilt.")

            );

            section.append(empty);

            return;
        }


        const list = el(

            "div",

            "lq-group-file-list"

        );


        files.forEach(file => {

            const row = el(

                "article",

                "lq-group-file-row lq-group-person"

            );


            const icon = el(

                "span",

                "lq-group-file-icon",

                file.mime?.startsWith("image/")

                    ? "▧"

                    : "▤"

            );

            icon.setAttribute("aria-hidden", "true");


            const info = el(

                "div",

                "lq-group-person-info"

            );


            info.append(

                el("strong", "", file.name),

                el(

                    "small",

                    "",

                    (typeOf(file.name)?.[1] || "Datei") +

                    " · " +

                    sizeText(file.size) +

                    " · @" +

                    file.username

                )

            );


            const actions = el(

                "div",

                "lq-groups-actions"

            );


            actions.append(

                button(

                    "Herunterladen ↓",

                    "lq-groups-primary",

                    () => download(file)

                )

            );


            if (file.can_remove) {

                actions.append(

                    button(

                        "Entfernen",

                        "lq-groups-secondary",

                        () => remove(file)

                    )

                );
            }


            row.append(icon, info, actions);

            list.append(row);

        });


        section.append(list);
    }


    // DATEIBEREICH ZEICHNEN

    function draw() {

        if (!active()) return;

        section.replaceChildren();


        const heading = el(

            "div",

            "lq-group-library-heading"

        );


        heading.append(

            el("h4", "", "Dateien"),

            button(

                "Aktualisieren",

                "lq-groups-secondary",

                load

            )

        );


        section.append(heading);


        if (message) {

            const status = el(

                "p",

                "lq-groups-message",

                message

            );

            status.setAttribute("role", "status");

            section.append(status);

        }


        if (busy || locked) return;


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


        uploadForm();

        fileList();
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