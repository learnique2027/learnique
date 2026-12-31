const TOPICS = [

    // BIOLOGIE

    [/fotosynthese|photosynthese/i, "Photosynthese"],
    [/zellkern/i, "Zellkern"],
    [/chloroplast/i, "Chloroplast"],
    [/mitochondri/i, "Mitochondrium"],
    [/mitose/i, "Mitose"],
    [/meiose/i, "Meiose"],
    [/zellteilung/i, "Zellteilung"],
    [/diffusion/i, "Diffusion"],
    [/osmose/i, "Osmose"],
    [/plasmolyse/i, "Plasmolyse"],
    [/bakterien/i, "Bakterien"],
    [/ökosystem/i, "Ökosystem"],
    [/evolution/i, "Evolution"],

    // MATHEMATIK

    [/lineare funktion/i, "Lineare Funktion"],
    [/pythagoras/i, "Satz des Pythagoras"],
    [/binomische formel/i, "Binomische Formeln"],
    [/prozentrechnung/i, "Prozentrechnung"],
    [/wahrscheinlichkeit/i, "Wahrscheinlichkeit"],
    [/median/i, "Median"],
    [/vektor/i, "Vektor"],

    // GESCHICHTE

    [/minoer|minoische/i, "Minoische Kultur"],
    [/mykener|mykenische/i, "Mykenische Kultur"],
    [/demokratie/i, "Demokratie"],
    [/renaissance/i, "Renaissance"],
    [/industrialisierung/i, "Industrialisierung"],
    [/aufklärung/i, "Aufklärung"],

    // GEOGRAFIE

    [/el niño|el nino/i, "El Niño"],
    [/klimazone/i, "Klimazone"],
    [/klimawandel/i, "Klimawandel"],
    [/plattentektonik/i, "Plattentektonik"],
    [/vulkanismus/i, "Vulkanismus"],
    [/wasserkreislauf/i, "Wasserkreislauf"],

    // PHYSIK UND CHEMIE

    [/gravitation|schwerkraft/i, "Gravitation"],
    [/elektrizität/i, "Elektrizität"],
    [/magnetismus/i, "Magnetismus"],
    [/periodensystem/i, "Periodensystem"],
    [/molekül/i, "Molekül"],
    [/aggregation|aggregatzustand/i, "Aggregatzustand"],

    // INFORMATIK

    [/algorithmus/i, "Algorithmus"],
    [/transistor/i, "Transistor"],
    [/binärsystem|dualsystem/i, "Dualsystem"],
    [/künstliche intelligenz/i, "Künstliche Intelligenz"]

];

let internetAllowed = null;

export async function getInternetKnowledge(question) {

    const titles = [...new Set(
        TOPICS
            .filter(([pattern]) => pattern.test(question))
            .map(([, title]) => title)
    )].slice(0, 2);

    if (!titles.length) return [];

    if (internetAllowed === null) {

        internetAllowed = window.confirm(
            "Darf Learnique öffentliche Wikipedia-Artikel " +
            "zu erkannten Lernthemen abrufen? " +
            "Deine vollständigen Fragen und Lernunterlagen " +
            "werden dabei nicht übertragen."
        );

    }

    if (!internetAllowed) return [];

    const url = new URL(
        "https://de.wikipedia.org/w/api.php"
    );

    url.search = new URLSearchParams({

        action: "query",
        prop: "extracts",
        titles: titles.join("|"),
        redirects: "1",
        exintro: "1",
        explaintext: "1",
        exchars: "900",
        exlimit: "2",
        format: "json",
        formatversion: "2",
        origin: "*"

    }).toString();

    const controller = new AbortController();

    const timeout = setTimeout(
        () => controller.abort(),
        10000
    );

    try {

        const response = await fetch(url, {

            signal: controller.signal,
            credentials: "omit",
            referrerPolicy: "no-referrer",

            headers: {
                "Api-User-Agent":
                    "Learnique/0.1 (https://github.com/learnique2027/learnique)"
            }

        });

        if (!response.ok) return [];

        const data = await response.json();

        return (data.query?.pages || [])

            .filter(page =>
                Number.isInteger(page.pageid) &&
                page.ns === 0 &&
                typeof page.extract === "string" &&
                page.extract.trim()
            )

            .map(page => ({

                title: page.title,

                text: page.extract.slice(0, 1000),

                url: "https://de.wikipedia.org/?curid=" +
                    page.pageid

            }));

    } catch (error) {

        console.warn(
            "Learnique Wissenssuche:",
            error.message
        );

        return [];

    } finally {

        clearTimeout(timeout);

    }

}