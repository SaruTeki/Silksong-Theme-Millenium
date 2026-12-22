#!/usr/bin/env node
/*
 * Contrôle rapide du thème Silksong dans Steam.
 *
 * Usage : node tools/check-theme.js [--port 8080]
 *         (ou variable d'environnement STEAM_CDP_PORT)
 *
 * Le script se connecte au port de débogage distant de Steam (127.0.0.1:8080
 * par défaut), lit les styles calculés des fenêtres ouvertes et n'écrit rien
 * dans Steam. Sortie : une ligne [OK], [ÉCHEC] ou [IGNORÉ] par contrôle.
 * Code de sortie : 0 si aucun échec, 1 si au moins un échec, 2 si Steam ou la
 * fenêtre principale est introuvable.
 */
"use strict";

const DEFAULT_PORT = 8080;

function parsePort(argv) {
    const i = argv.indexOf("--port");
    if (i === -1) {
        const env = process.env.STEAM_CDP_PORT;
        return env && /^\d+$/.test(env) ? Number(env) : DEFAULT_PORT;
    }
    const value = argv[i + 1];
    if (!value || !/^\d+$/.test(value)) {
        console.error("Option --port : un numéro de port est attendu (exemple : --port 8080).");
        process.exit(2);
    }
    return Number(value);
}

function listTargets(base) {
    return fetch(base + "/json/list", { signal: AbortSignal.timeout(4000) }).then((r) => {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
    });
}

function evaluate(wsUrl, expression, timeoutMs) {
    return new Promise((resolve, reject) => {
        let ws;
        try {
            ws = new WebSocket(wsUrl);
        } catch (error) {
            reject(error);
            return;
        }
        let done = false;
        const finish = (error, value) => {
            if (done) return;
            done = true;
            clearTimeout(timer);
            try { ws.close(); } catch (_) { /* déjà fermé */ }
            if (error) reject(error);
            else resolve(value);
        };
        const timer = setTimeout(() => finish(new Error("délai dépassé")), timeoutMs);
        ws.onopen = () => {
            ws.send(JSON.stringify({
                id: 1,
                method: "Runtime.evaluate",
                params: { expression, returnByValue: true, awaitPromise: true },
            }));
        };
        ws.onerror = () => finish(new Error("connexion impossible"));
        ws.onclose = () => finish(new Error("fenêtre fermée"));
        ws.onmessage = (event) => {
            let message;
            try { message = JSON.parse(event.data); } catch (_) { return; }
            if (!message || message.id !== 1) return;
            if (message.error) {
                finish(new Error(message.error.message || "erreur CDP"));
                return;
            }
            const result = message.result || {};
            if (result.exceptionDetails) {
                const ex = result.exceptionDetails.exception || {};
                finish(new Error(ex.description || result.exceptionDetails.text || "exception dans la page"));
                return;
            }
            finish(null, result.result ? result.result.value : undefined);
        };
    });
}

/* Repère la fenêtre principale de Steam (Bibliothèque) parmi les cibles CDP. */
const MAIN_PROBE = `(() => {
    const root = document.documentElement;
    if (!root || !document.body) return null;
    const isMain = root.classList.contains("MillenniumWindow_MainSteamWindow") ||
        (document.title === "Steam" && !!document.querySelector(".jsz9DAW75D8-, ._7Ncqx72nJZs-"));
    if (!isMain) return null;
    return { main: true, title: document.title || "Steam" };
})()`;

/* Contrôles sur la fenêtre principale (bibliothèque, accueil, page de jeu). */
const MAIN_CHECKS = `(() => {
    const results = [];
    const add = (name, state, detail) => results.push({ name, state, detail });
    const css = (el) => getComputedStyle(el);
    const rootStyle = css(document.documentElement);

    // 1. Jetons de couleur du thème (base.css)
    const crimson = rootStyle.getPropertyValue("--sk-crimson").trim().toLowerCase();
    const gold = rootStyle.getPropertyValue("--sk-gold").trim().toLowerCase();
    if (crimson === "#c8202f" && gold === "#c9a45c") {
        add("Thème Silksong chargé (variables CSS)", "OK", "--sk-crimson " + crimson + ", --sk-gold " + gold);
    } else {
        add("Thème Silksong chargé (variables CSS)", "FAIL", "variables --sk-* absentes : le thème Silksong est-il actif ?");
    }

    // 2. Police d'interface (variables du thème, reprises par les composants Steam)
    const uiFont = rootStyle.getPropertyValue("--sk-font-ui") || "";
    const steamFont = rootStyle.getPropertyValue("--font-family") || "";
    const fontsOk = uiFont.indexOf("Alegreya Sans") !== -1 && steamFont.indexOf("Alegreya Sans") !== -1;
    add("Police d'interface Alegreya Sans", fontsOk ? "OK" : "FAIL",
        fontsOk ? "déclarée pour l'interface" : "variables de police modifiées : --sk-font-ui « " + uiFont.slice(0, 40) + " »");

    // 3. Fond « soie et abîme »
    const backdrop = document.querySelector(".sVA9AvgOey4-");
    if (!backdrop) {
        add("Fond « soie et abîme »", "SKIP", "vue sans fond de bibliothèque");
    } else {
        const img = css(backdrop).backgroundImage || "";
        const ok = img.indexOf("backdrop.svg") !== -1;
        add("Fond « soie et abîme »", ok ? "OK" : "FAIL", ok ? "backdrop.svg" : "attendu backdrop.svg, vu : " + img.slice(0, 90));
    }

    // 4. Barre latérale en verre
    const sidebar = document.querySelector(".jsz9DAW75D8-");
    if (!sidebar) {
        add("Barre latérale en verre", "SKIP", "absente de la vue actuelle");
    } else {
        const c = css(sidebar);
        const ok = c.borderTopLeftRadius === "14px" && (c.backgroundImage || "").indexOf("gradient") !== -1 && (c.backdropFilter || "").indexOf("blur") !== -1;
        add("Barre latérale en verre", ok ? "OK" : "FAIL", ok ? "verre, coins 14 px" : "coins " + c.borderTopLeftRadius + ", flou " + (c.backdropFilter || "aucun"));
    }

    // 5. Hornet sur les panneaux (script js/hornets.js)
    const decor = document.querySelector(".sk-decor-layer");
    const hornets = document.querySelectorAll(".sk-hornet.sk-ready").length;
    if (!decor) {
        add("Hornet sur les panneaux", sidebar ? "FAIL" : "SKIP", sidebar ? "script js/hornets.js non chargé" : "hors bibliothèque");
    } else if (!sidebar) {
        add("Hornet sur les panneaux", "SKIP", "hors bibliothèque");
    } else {
        add("Hornet sur les panneaux", hornets >= 1 ? "OK" : "FAIL", hornets + " Hornet visible(s)");
    }

    // 6. Étagères de l'accueil et masque du carrousel
    const shelves = document.querySelectorAll(".J0tG1UwH-N8-");
    if (!shelves.length) {
        add("Étagères de l'accueil (masque du carrousel)", "SKIP", "aucune étagère sur la vue actuelle");
    } else {
        const shelf = shelves[0];
        const radius = css(shelf).borderTopLeftRadius;
        const carousel = shelf.querySelector("._2GDwall-nk8-._5RjBnKmf0Ro-");
        if (!carousel) {
            add("Étagères de l'accueil (masque du carrousel)", "SKIP", "pas de carrousel dans la première étagère");
        } else {
            const cc = css(carousel);
            const mask = cc.maskImage && cc.maskImage !== "none" ? cc.maskImage : (cc.webkitMaskImage || "");
            const after = getComputedStyle(carousel, "::after");
            const radiusOk = radius === "12px";
            const maskOk = mask.indexOf("100% - 19px") !== -1 && mask.indexOf("100% - 35px") !== -1;
            const spacer = (after.flex || "") + " " + (after.flexBasis || "");
            const spacerOk = spacer.indexOf("36px") !== -1;
            add("Étagères de l'accueil (masque du carrousel)", radiusOk && maskOk && spacerOk ? "OK" : "FAIL",
                (radiusOk ? "coins 12 px" : "coins " + radius) + ", masque " + (maskOk ? "ok" : "modifié") + ", espaceur de fin " + (spacerOk ? "36 px" : "modifié"));
        }
    }

    // 7. Page de jeu : bouton cramoisi, masque du bandeau, contenu visible
    const gamePage = document.querySelector(".aqfOaplliDM-");
    if (!gamePage) {
        add("Page de jeu (bouton cramoisi, masque, contenu)", "SKIP", "aucune page de jeu ouverte");
    } else {
        const parts = [];
        let failed = false;
        const play = document.querySelector(".-hiWGIFEsJs-");
        const playBg = play ? (css(play).backgroundImage || "") : "";
        const playRadius = play ? parseFloat(css(play).borderTopLeftRadius) || 0 : 0;
        if (play && playBg.indexOf("gradient") !== -1 && playRadius >= 10) {
            parts.push("bouton Jouer cramoisi");
        } else {
            failed = true;
            parts.push(play ? "bouton Jouer non habillé" : "bouton Jouer absent");
        }
        const hero = document.querySelector("._1SO3fzpXZMg-");
        if (hero) {
            const hm = css(hero).maskImage && css(hero).maskImage !== "none" ? css(hero).maskImage : (css(hero).webkitMaskImage || "");
            if (hm.indexOf("gradient") !== -1) parts.push("masque du bandeau ok");
            else { failed = true; parts.push("masque du bandeau modifié"); }
        }
        const flagged = Array.from(document.querySelectorAll(".aqfOaplliDM- [data-hide-whats-new]"));
        const hidden = flagged.filter((el) => css(el).display === "none");
        if (hidden.length) {
            failed = true;
            parts.push("contenu masqué par [data-hide-whats-new]");
        } else if (flagged.length) {
            parts.push("contenu visible malgré [data-hide-whats-new]");
        }
        add("Page de jeu (bouton cramoisi, masque, contenu)", failed ? "FAIL" : "OK", parts.join(", "));
    }

    // 8. Résumé post-partie (bas de la page de jeu)
    const summary = document.querySelector("._2GDwall-nk8-.hdJYYaKDDqU-");
    if (!summary) {
        add("Résumé post-partie (masque du carrousel)", "SKIP", "non affiché (bas de la page de jeu)");
    } else {
        const sc = css(summary);
        const sm = sc.maskImage && sc.maskImage !== "none" ? sc.maskImage : (sc.webkitMaskImage || "");
        const maskOk = sm.indexOf("100% - 20px") !== -1 && sm.indexOf("100% - 4px") !== -1;
        const spacer = summary.querySelector(".uQE2-5aRJtg-");
        const spacerWidth = spacer ? Math.round(spacer.getBoundingClientRect().width) : 0;
        const spacerOk = !!spacer && spacerWidth === 22;
        add("Résumé post-partie (masque du carrousel)", maskOk && spacerOk ? "OK" : "FAIL",
            "masque " + (maskOk ? "ok" : "modifié") + ", " + (spacer ? "espaceur " + spacerWidth + " px" : "espaceur de fin absent"));
    }

    return results;
})()`;

/* Contrôles sur les autres fenêtres du thème (Amis, chat, Propriétés, Réglages). */
const OTHER_CHECKS = `(() => {
    const root = document.documentElement;
    if (!root) return null;
    const cls = root.className || "";
    const css = (el) => getComputedStyle(el);
    const out = [];
    const push = (name, items) => {
        const bad = items.filter((it) => !it[0]).map((it) => it[2]);
        const good = items.filter((it) => it[0]).map((it) => it[1]);
        out.push({ name, state: bad.length ? "FAIL" : "OK", detail: bad.length ? bad.join(", ") : good.join(", ") });
    };

    if (cls.indexOf("MillenniumWindow_GameProperties") !== -1) {
        const side = document.querySelector(".OrbQbwXDhqM-");
        const active = document.querySelector(".rB0bL-tvRQQ-.mSrabfQ3MsQ-");
        const pane = document.querySelector(".DialogContent._DialogLayout");
        const okSide = !!side && (css(side).backgroundImage || "").indexOf("gradient") !== -1;
        const okActive = !!active && (css(active).boxShadow || "").indexOf("236, 209, 144") !== -1;
        const okPane = !!pane && (css(pane).backgroundImage || "").indexOf("gradient") !== -1;
        push("Fenêtre Propriétés du jeu", [
            [okSide, "verre sarcelle", "barre latérale non stylée"],
            [okActive, "onglet actif cramoisi", "onglet actif non stylé"],
            [okPane, "panneau en verre", "panneau non stylé"],
        ]);
    }

    if (cls.indexOf("ChatPopup") !== -1 || document.querySelector(".ChatTabs")) {
        const dialogs = document.querySelector(".chatDialogs");
        const tab = document.querySelector(".chatTabList .CKeTo7GUttw-.vkipGY2XbEk-");
        const entry = document.querySelector(".chatEntry form.pvP8JT4e7EA-");
        if (dialogs || tab || entry) {
            const okD = !!dialogs && (css(dialogs).backgroundImage || "").indexOf("rgba(6, 16, 21") !== -1;
            const okT = !!tab && (css(tab).backgroundImage || "").indexOf("216, 40, 55") !== -1;
            const okE = !!entry && css(entry).borderTopLeftRadius === "9px";
            const items = [
                [okD, "verre", "zone de chat non stylée"],
                [okT, "onglet actif cramoisi", "onglet actif non stylé"],
                [okE, "saisie habillée", "barre de saisie non stylée"],
            ];
            const msg = document.querySelector(".chatHistory .msg:not(.timeDivision) .msgText");
            if (msg) {
                const okMsg = (css(msg).fontFamily || "").indexOf("Alegreya Sans") !== -1;
                items.push([okMsg, "messages en Alegreya Sans", "messages non stylés"]);
            }
            const date = document.querySelector(".chatHistory .msg.timeDivision");
            if (date) {
                const okDate = (css(date).fontFamily || "").indexOf("Cinzel") !== -1;
                items.push([okDate, "dates en Cinzel", "dates non stylées"]);
            }
            push("Fenêtre de chat", items);
        }
    }

    if (cls.indexOf("friendsui-container") !== -1 && cls.indexOf("ChatPopup") === -1 && document.querySelector(".friendListHeaderContainer")) {
        const head = document.querySelector(".friendListHeaderContainer");
        const list = document.querySelector(".friendlistListContainer");
        const okHead = !!head && (css(head).borderBottomColor || "").indexOf("201, 164, 92") !== -1;
        const okList = !!list && (css(list).backdropFilter || "").indexOf("blur") !== -1;
        push("Fenêtre Amis", [
            [okHead, "en-tête à liseré doré", "en-tête non stylé"],
            [okList, "liste en verre", "liste non stylée"],
        ]);
    }

    if (cls.indexOf("MillenniumWindow_Settings") !== -1) {
        const side = document.querySelector(".OrbQbwXDhqM-");
        const ok = !!side && (css(side).backgroundImage || "").indexOf("gradient") !== -1;
        push("Fenêtre Réglages Steam", [
            [ok, "verre sarcelle et liseré doré", "barre latérale non stylée"],
        ]);
    }

    return out.length ? out : null;
})()`;

async function main() {
    if (typeof fetch !== "function" || typeof WebSocket !== "function") {
        console.error("Node.js 22 ou plus récent est nécessaire (fetch et WebSocket intégrés).");
        process.exit(2);
    }

    const port = parsePort(process.argv.slice(2));
    const base = "http://127.0.0.1:" + port;

    let targets;
    try {
        targets = await listTargets(base);
    } catch (_) {
        console.error("Impossible de joindre Steam sur " + base + " (débogage distant).");
        console.error("Vérifiez que Steam est ouvert et que le débogage distant de Millennium est actif, puis relancez ce contrôle.");
        process.exit(2);
    }

    const pages = (targets || []).filter((t) => t.type === "page" && t.webSocketDebuggerUrl);

    let mainTarget = null;
    let mainInfo = null;
    for (const target of pages) {
        let info = null;
        try {
            info = await evaluate(target.webSocketDebuggerUrl, MAIN_PROBE, 4000);
        } catch (_) {
            // cible fermée ou figée : on passe à la suivante
        }
        if (info && info.main) {
            mainTarget = target;
            mainInfo = info;
            break;
        }
    }

    if (!mainTarget) {
        console.error("Fenêtre principale de Steam introuvable. Ouvrez Steam (Bibliothèque), puis relancez ce contrôle.");
        process.exit(2);
    }

    let mainResults;
    try {
        mainResults = await evaluate(mainTarget.webSocketDebuggerUrl, MAIN_CHECKS, 8000);
    } catch (error) {
        console.error("Lecture de la fenêtre principale impossible : " + (error && error.message ? error.message : error));
        process.exit(2);
    }
    if (!Array.isArray(mainResults)) mainResults = [];

    const extraResults = [];
    for (const target of pages) {
        if (target.id === mainTarget.id) continue;
        let res = null;
        try {
            res = await evaluate(target.webSocketDebuggerUrl, OTHER_CHECKS, 3500);
        } catch (_) {
            // fenêtre fermée ou non lisible : sans effet
        }
        if (Array.isArray(res)) extraResults.push(...res);
    }

    console.log("Contrôle du thème Silksong — Steam, port " + port);
    console.log("Fenêtre principale : « " + ((mainInfo && mainInfo.title) || mainTarget.title || "Steam") + " »");
    console.log("");

    const rows = mainResults.concat(extraResults);
    if (!extraResults.length) {
        rows.push({ name: "Fenêtres Amis, chat, Propriétés et Réglages", state: "SKIP", detail: "aucune ouverte (facultatif)" });
    }

    const label = { OK: "[OK]   ", FAIL: "[ÉCHEC]", SKIP: "[IGNORÉ]" };
    for (const row of rows) {
        console.log((label[row.state] || row.state) + " " + row.name + " — " + row.detail);
    }

    const ok = rows.filter((r) => r.state === "OK").length;
    const fail = rows.filter((r) => r.state === "FAIL").length;
    const skip = rows.filter((r) => r.state === "SKIP").length;

    console.log("");
    if (fail) {
        console.log("Résultat : " + ok + " OK, " + fail + " échec(s), " + skip + " ignoré(s).");
        console.log("Relancez Steam, puis ce contrôle. Si l'échec reste, une classe Steam a changé : voir « Après une mise à jour Steam » dans README.md.");
        process.exit(1);
    }
    console.log("Résultat : " + ok + " OK, " + skip + " ignoré(s). Aucun échec.");
    process.exit(0);
}

main().catch((error) => {
    console.error("Erreur inattendue : " + (error && error.message ? error.message : error));
    process.exit(2);
});
