#!/usr/bin/env node
/*
 * Quick check of the Silksong theme inside Steam.
 *
 * Usage: node tools/check-theme.js [--port 8080]
 *        (or STEAM_CDP_PORT environment variable)
 *
 * The script connects to Steam's remote debugging port (127.0.0.1:8080 by
 * default), reads computed styles of open windows and writes nothing into
 * Steam. Output: one [OK], [FAIL] or [SKIPPED] line per check.
 * Exit code: 0 when nothing fails, 1 when at least one check fails, 2 when
 * Steam or the main window cannot be found.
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
        console.error("Option --port: a port number is expected (example: --port 8080).");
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
            try { ws.close(); } catch (_) { /* already closed */ }
            if (error) reject(error);
            else resolve(value);
        };
        const timer = setTimeout(() => finish(new Error("timed out")), timeoutMs);
        ws.onopen = () => {
            ws.send(JSON.stringify({
                id: 1,
                method: "Runtime.evaluate",
                params: { expression, returnByValue: true, awaitPromise: true },
            }));
        };
        ws.onerror = () => finish(new Error("connection failed"));
        ws.onclose = () => finish(new Error("window closed"));
        ws.onmessage = (event) => {
            let message;
            try { message = JSON.parse(event.data); } catch (_) { return; }
            if (!message || message.id !== 1) return;
            if (message.error) {
                finish(new Error(message.error.message || "CDP error"));
                return;
            }
            const result = message.result || {};
            if (result.exceptionDetails) {
                const ex = result.exceptionDetails.exception || {};
                finish(new Error(ex.description || result.exceptionDetails.text || "exception in the page"));
                return;
            }
            finish(null, result.result ? result.result.value : undefined);
        };
    });
}

/* Finds Steam's main window (Library) among the CDP targets. */
const MAIN_PROBE = `(() => {
    const root = document.documentElement;
    if (!root || !document.body) return null;
    const isMain = root.classList.contains("MillenniumWindow_MainSteamWindow") ||
        (document.title === "Steam" && !!document.querySelector(".jsz9DAW75D8-, ._7Ncqx72nJZs-"));
    if (!isMain) return null;
    return { main: true, title: document.title || "Steam" };
})()`;

/* Checks on the main window (library, home, game page). */
const MAIN_CHECKS = `(() => {
    const results = [];
    const add = (name, state, detail) => results.push({ name, state, detail });
    const css = (el) => getComputedStyle(el);
    const rootStyle = css(document.documentElement);

    // 1. Theme colour tokens (base.css)
    const crimson = rootStyle.getPropertyValue("--sk-crimson").trim().toLowerCase();
    const gold = rootStyle.getPropertyValue("--sk-gold").trim().toLowerCase();
    if (crimson === "#c8202f" && gold === "#c9a45c") {
        add("Silksong theme loaded (CSS variables)", "OK", "--sk-crimson " + crimson + ", --sk-gold " + gold);
    } else {
        add("Silksong theme loaded (CSS variables)", "FAIL", "--sk-* variables missing: is the Silksong theme active?");
    }

    // 2. Interface font (theme variables, reused by Steam components)
    const uiFont = rootStyle.getPropertyValue("--sk-font-ui") || "";
    const steamFont = rootStyle.getPropertyValue("--font-family") || "";
    const fontsOk = uiFont.indexOf("Alegreya Sans") !== -1 && steamFont.indexOf("Alegreya Sans") !== -1;
    add("Alegreya Sans interface font", fontsOk ? "OK" : "FAIL",
        fontsOk ? "declared for the interface" : "font variables changed: --sk-font-ui \\"" + uiFont.slice(0, 40) + "\\"");

    // 3. Silk-and-abyss backdrop
    const backdrop = document.querySelector(".sVA9AvgOey4-");
    if (!backdrop) {
        add("Silk-and-abyss backdrop", "SKIP", "view without a library backdrop");
    } else {
        const img = css(backdrop).backgroundImage || "";
        const ok = img.indexOf("backdrop.svg") !== -1;
        add("Silk-and-abyss backdrop", ok ? "OK" : "FAIL", ok ? "backdrop.svg" : "expected backdrop.svg, saw: " + img.slice(0, 90));
    }

    // 4. Glass sidebar
    const sidebar = document.querySelector(".jsz9DAW75D8-");
    if (!sidebar) {
        add("Glass sidebar", "SKIP", "absent from the current view");
    } else {
        const c = css(sidebar);
        const ok = c.borderTopLeftRadius === "14px" && (c.backgroundImage || "").indexOf("gradient") !== -1 && (c.backdropFilter || "").indexOf("blur") !== -1;
        add("Glass sidebar", ok ? "OK" : "FAIL", ok ? "glass, 14 px corners" : "corners " + c.borderTopLeftRadius + ", blur " + (c.backdropFilter || "none"));
    }

    // 5. Hornet on the panels (js/hornets.js script)
    const decor = document.querySelector(".sk-decor-layer");
    const hornets = document.querySelectorAll(".sk-hornet.sk-ready").length;
    const sideBox = sidebar ? sidebar.getBoundingClientRect() : null;
    const sideShown = !!sideBox && sideBox.width > 2 && sideBox.height > 2 && !document.hidden;
    if (!decor) {
        add("Hornet on the panels", sideShown ? "FAIL" : "SKIP", sideShown ? "js/hornets.js script not loaded" : "outside the library or window hidden");
    } else if (!sideShown) {
        add("Hornet on the panels", "SKIP", "outside the library or window hidden");
    } else {
        add("Hornet on the panels", hornets >= 1 ? "OK" : "FAIL", hornets + " Hornet visible");
    }

    // 6. Home shelves and carousel mask
    const shelves = document.querySelectorAll(".J0tG1UwH-N8-");
    if (!shelves.length) {
        add("Home shelves (carousel mask)", "SKIP", "no shelf in the current view");
    } else {
        const shelf = shelves[0];
        const radius = css(shelf).borderTopLeftRadius;
        const carousel = shelf.querySelector("._2GDwall-nk8-._5RjBnKmf0Ro-");
        if (!carousel) {
            add("Home shelves (carousel mask)", "SKIP", "no carousel in the first shelf");
        } else {
            const cc = css(carousel);
            const mask = cc.maskImage && cc.maskImage !== "none" ? cc.maskImage : (cc.webkitMaskImage || "");
            const after = getComputedStyle(carousel, "::after");
            const radiusOk = radius === "12px";
            const maskOk = mask.indexOf("100% - 19px") !== -1 && mask.indexOf("100% - 35px") !== -1;
            const spacer = (after.flex || "") + " " + (after.flexBasis || "");
            const spacerOk = spacer.indexOf("36px") !== -1;
            add("Home shelves (carousel mask)", radiusOk && maskOk && spacerOk ? "OK" : "FAIL",
                (radiusOk ? "12 px corners" : "corners " + radius) + ", mask " + (maskOk ? "ok" : "changed") + ", end spacer " + (spacerOk ? "36 px" : "changed"));
        }
    }

    // 7. Game page: crimson button, header mask, visible content
    const gamePage = document.querySelector(".aqfOaplliDM-");
    if (!gamePage) {
        add("Game page (crimson button, mask, content)", "SKIP", "no game page open");
    } else {
        const parts = [];
        let failed = false;
        const play = document.querySelector(".-hiWGIFEsJs-");
        const playBg = play ? (css(play).backgroundImage || "") : "";
        const playRadius = play ? parseFloat(css(play).borderTopLeftRadius) || 0 : 0;
        if (play && playBg.indexOf("gradient") !== -1 && playRadius >= 10) {
            parts.push("crimson Play button");
        } else {
            failed = true;
            parts.push(play ? "Play button not styled" : "Play button missing");
        }
        const hero = document.querySelector("._1SO3fzpXZMg-");
        if (hero) {
            const hm = css(hero).maskImage && css(hero).maskImage !== "none" ? css(hero).maskImage : (css(hero).webkitMaskImage || "");
            if (hm.indexOf("gradient") !== -1) parts.push("header mask ok");
            else { failed = true; parts.push("header mask changed"); }
        }
        const flagged = Array.from(document.querySelectorAll(".aqfOaplliDM- [data-hide-whats-new]"));
        const hidden = flagged.filter((el) => css(el).display === "none");
        if (hidden.length) {
            failed = true;
            parts.push("content hidden by [data-hide-whats-new]");
        } else if (flagged.length) {
            parts.push("content visible despite [data-hide-whats-new]");
        }
        add("Game page (crimson button, mask, content)", failed ? "FAIL" : "OK", parts.join(", "));
    }

    // 8. Post-game summary (bottom of the game page)
    const summary = document.querySelector("._2GDwall-nk8-.hdJYYaKDDqU-");
    if (!summary) {
        add("Post-game summary (carousel mask)", "SKIP", "not shown (bottom of the game page)");
    } else {
        const sc = css(summary);
        const sm = sc.maskImage && sc.maskImage !== "none" ? sc.maskImage : (sc.webkitMaskImage || "");
        const maskOk = sm.indexOf("100% - 20px") !== -1 && sm.indexOf("100% - 4px") !== -1;
        const spacer = summary.querySelector(".uQE2-5aRJtg-");
        const spacerWidth = spacer ? Math.round(spacer.getBoundingClientRect().width) : 0;
        const spacerOk = !!spacer && spacerWidth === 22;
        add("Post-game summary (carousel mask)", maskOk && spacerOk ? "OK" : "FAIL",
            "mask " + (maskOk ? "ok" : "changed") + ", " + (spacer ? "spacer " + spacerWidth + " px" : "end spacer missing"));
    }

    return results;
})()`;

/* Checks on the other theme windows (Friends, chat, Properties, Settings). */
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
        push("Game Properties window", [
            [okSide, "teal glass", "sidebar not styled"],
            [okActive, "crimson active tab", "active tab not styled"],
            [okPane, "glass pane", "pane not styled"],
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
                [okD, "glass", "chat area not styled"],
                [okT, "crimson active tab", "active tab not styled"],
                [okE, "styled input", "message bar not styled"],
            ];
            const msg = document.querySelector(".chatHistory .msg:not(.timeDivision) .msgText");
            if (msg) {
                const okMsg = (css(msg).fontFamily || "").indexOf("Alegreya Sans") !== -1;
                items.push([okMsg, "messages in Alegreya Sans", "messages not styled"]);
            }
            const date = document.querySelector(".chatHistory .msg.timeDivision");
            if (date) {
                const okDate = (css(date).fontFamily || "").indexOf("Cinzel") !== -1;
                items.push([okDate, "dates in Cinzel", "dates not styled"]);
            }
            push("Chat window", items);
        }
    }

    if (cls.indexOf("friendsui-container") !== -1 && cls.indexOf("ChatPopup") === -1 && document.querySelector(".friendListHeaderContainer")) {
        const head = document.querySelector(".friendListHeaderContainer");
        const list = document.querySelector(".friendlistListContainer");
        const okHead = !!head && (css(head).borderBottomColor || "").indexOf("201, 164, 92") !== -1;
        const okList = !!list && (css(list).backdropFilter || "").indexOf("blur") !== -1;
        push("Friends window", [
            [okHead, "gold-rimmed header", "header not styled"],
            [okList, "glass list", "list not styled"],
        ]);
    }

    if (cls.indexOf("MillenniumWindow_Settings") !== -1) {
        const side = document.querySelector(".OrbQbwXDhqM-");
        const ok = !!side && (css(side).backgroundImage || "").indexOf("gradient") !== -1;
        push("Steam Settings window", [
            [ok, "teal glass and gold hairline", "sidebar not styled"],
        ]);
    }

    return out.length ? out : null;
})()`;

async function main() {
    if (typeof fetch !== "function" || typeof WebSocket !== "function") {
        console.error("Node.js 22 or newer is required (built-in fetch and WebSocket).");
        process.exit(2);
    }

    const port = parsePort(process.argv.slice(2));
    const base = "http://127.0.0.1:" + port;

    let targets;
    try {
        targets = await listTargets(base);
    } catch (_) {
        console.error("Cannot reach Steam at " + base + " (remote debugging).");
        console.error("Check that Steam is open and Millennium's remote debugging is active, then run this check again.");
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
            // closed or frozen target: try the next one
        }
        if (info && info.main) {
            mainTarget = target;
            mainInfo = info;
            break;
        }
    }

    if (!mainTarget) {
        console.error("Steam main window not found. Open Steam (Library), then run this check again.");
        process.exit(2);
    }

    let mainResults;
    try {
        mainResults = await evaluate(mainTarget.webSocketDebuggerUrl, MAIN_CHECKS, 8000);
    } catch (error) {
        console.error("Cannot read the main window: " + (error && error.message ? error.message : error));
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
            // closed or unreadable window: no effect
        }
        if (Array.isArray(res)) extraResults.push(...res);
    }

    console.log("Silksong theme check — Steam, port " + port);
    console.log("Main window: \"" + ((mainInfo && mainInfo.title) || mainTarget.title || "Steam") + "\"");
    console.log("");

    const rows = mainResults.concat(extraResults);
    if (!extraResults.length) {
        rows.push({ name: "Friends, chat, Properties and Settings windows", state: "SKIP", detail: "none open (optional)" });
    }

    const label = { OK: "[OK]     ", FAIL: "[FAIL]   ", SKIP: "[SKIPPED]" };
    for (const row of rows) {
        console.log((label[row.state] || row.state) + " " + row.name + " — " + row.detail);
    }

    const ok = rows.filter((r) => r.state === "OK").length;
    const fail = rows.filter((r) => r.state === "FAIL").length;
    const skip = rows.filter((r) => r.state === "SKIP").length;

    console.log("");
    if (fail) {
        console.log("Result: " + ok + " OK, " + fail + " failed, " + skip + " skipped.");
        console.log("Restart Steam, then run this check again. If the failure persists, a Steam class has changed: see \"After a Steam update\" in README.md.");
        process.exit(1);
    }
    console.log("Result: " + ok + " OK, " + skip + " skipped. No failures.");
    process.exit(0);
}

main().catch((error) => {
    console.error("Unexpected error: " + (error && error.message ? error.message : error));
    process.exit(2);
});
