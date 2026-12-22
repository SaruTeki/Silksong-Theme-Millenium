/*
 * Silksong theme: little Hornet decorations.
 *
 * Adds a transparent layer above the Steam UI and places official peeking Hornet
 * illustrations on real window edges, claws on the ledge: the front-facing
 * Hornet at the top-right corner of the library sidebar, the leaning Hornet at
 * the top-right corner of the main pane, and the front-facing Hornet on the
 * quick-access shelf of the friends window. The layer never takes clicks, and
 * the decorations follow the Steam layout through DOM mutations, window resizes
 * and a slow fallback timer.
 */
(() => {
    "use strict";

    if (window.__skHornetsLoaded) return;
    window.__skHornetsLoaded = true;

    const THEME = "silksong";
    const script = document.currentScript;
    const scriptSrc = (script && script.src) || (document.querySelector('script[src*="/' + THEME + '/js/hornets.js"]') || {}).src || "";
    const BASE = scriptSrc
        ? scriptSrc.replace(/js\/hornets\.js(?:\?.*)?$/, "")
        : "https://millennium.host/v1/themes/" + THEME + "/";

    // Official peeking Hornet renders supplied for this theme (transparent renders,
    // cropped to their content + 8 px padding, then scaled to 360 px high):
    //   hornet-peek-front.webp 412x360 -> ratio = width / height, ledge = height fraction
    //   hornet-peek-lean.webp  434x360    of the dark line under her claws (that line
    //                                     sits on the pane edge).
    const ART = {
        front: { file: "hornet-peek-front.webp", ratio: 1.1444, ledge: 0.929 },
        lean: { file: "hornet-peek-lean.webp", ratio: 1.2056, ledge: 0.9224 },
    };

    const docEl = document.documentElement;
    const IS_FRIENDS = docEl.classList.contains("friendsui-container") && !docEl.classList.contains("MillenniumWindow_MainSteamWindow");
    const IS_MAIN = !IS_FRIENDS && (docEl.classList.contains("MillenniumWindow_MainSteamWindow") || document.body.classList.contains("DesktopUI"));

    if (!IS_FRIENDS && !IS_MAIN) return;

    let layer = null;
    let timer = 0;
    const nodes = {};

    function ensureLayer() {
        if (layer && layer.isConnected) return layer;
        layer = document.getElementById("sk-decor-layer");
        if (!layer) {
            layer = document.createElement("div");
            layer.id = "sk-decor-layer";
            layer.className = "sk-decor-layer";
            layer.setAttribute("aria-hidden", "true");
        }
        if (!layer.isConnected) (document.body || docEl).appendChild(layer);
        return layer;
    }

    function addNode(key, art) {
        if (nodes[key]) return nodes[key];
        const el = document.createElement("div");
        el.className = "sk-hornet sk-hornet--" + key;
        el.dataset.skHornet = key;
        const img = document.createElement("img");
        img.alt = "";
        img.draggable = false;
        img.decoding = "async";
        img.addEventListener("error", () => el.classList.add("sk-missing"));
        img.src = BASE + "images/" + art.file;
        el.appendChild(img);
        ensureLayer().appendChild(el);
        nodes[key] = { el, art };
        return nodes[key];
    }

    function isShown(el) {
        const r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) return false;
        const cs = getComputedStyle(el);
        return cs.display !== "none" && cs.visibility !== "hidden";
    }

    function place(node, left, top, height) {
        if (!node) return;
        const width = Math.round(height * node.art.ratio);
        const el = node.el;
        const x = Math.round(left) + "px";
        const y = Math.round(top) + "px";
        const w = width + "px";
        const hh = height + "px";
        if (el.style.width !== w) el.style.width = w;
        if (el.style.height !== hh) el.style.height = hh;
        if (el.style.left !== x) el.style.left = x;
        if (el.style.top !== y) el.style.top = y;
        if (!el.classList.contains("sk-missing")) el.classList.add("sk-ready");
    }

    function hide(node) {
        if (node) node.el.classList.remove("sk-ready");
    }

    // Perch a Hornet on a horizontal edge: the ledge line of her artwork sits on
    // edgeY and her claws hang down onto the surface below. Her right side is pinned
    // at rightX; she shrinks (down to minH) to stay right of minLeft, and hides when
    // even minH does not fit or when her top would rise above minTop.
    function perch(node, art, edgeY, opts) {
        if (!node) return;
        const room = opts.rightX - opts.minLeft;
        const h = Math.min(opts.maxH, Math.floor(room / art.ratio));
        const top = edgeY - h * art.ledge;
        if (h < opts.minH || h <= 0 || top < (opts.minTop || -Infinity)) {
            hide(node);
            return;
        }
        place(node, opts.rightX - h * art.ratio, top, h);
    }

    /* ---------- main window anchors ---------- */

    function findSidebar() {
        const vh = window.innerHeight;
        const known = document.querySelector(".jsz9DAW75D8-");
        if (known && isShown(known)) {
            const r = known.getBoundingClientRect();
            if (r.width >= 150 && r.width <= 460 && r.height >= vh * 0.4 && r.left < 90) return known;
        }
        const grid = document.querySelector(".ReactVirtualized__Grid");
        let el = grid;
        for (let i = 0; el && i < 9 && el !== document.body; i++, el = el.parentElement) {
            if (!isShown(el)) continue;
            const r = el.getBoundingClientRect();
            if (r.width >= 180 && r.width <= 460 && r.height >= vh * 0.4 && r.left < 90) return el;
        }
        return null;
    }

    function findMainPane() {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const known = document.querySelector("._5vCM-W9orgY-, .YohatNk4kL4-");
        if (known && isShown(known)) {
            const r = known.getBoundingClientRect();
            if (r.width >= vw * 0.45 && r.height >= vh * 0.45) return known;
        }
        // structural fallback: the large rounded pane on the right
        let best = null;
        let bestArea = 0;
        for (const el of document.querySelectorAll("#popup_target div")) {
            if (!isShown(el)) continue;
            const r = el.getBoundingClientRect();
            if (r.left < 150 || r.top < 36 || r.top > 180) continue;
            if (r.width < vw * 0.5 || r.height < vh * 0.5) continue;
            const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
            if (radius < 6) continue;
            const area = r.width * r.height;
            if (area > bestArea) {
                best = el;
                bestArea = area;
            }
        }
        return best;
    }

    function topBarFreeZone() {
        const vw = window.innerWidth;
        // The navigation can be a centered pill (custom layout) or the stock
        // full-width tab strip holding arrows and tabs. Measure the visible
        // items, not the strip itself, so the free gaps on both sides stay accurate.
        let navLeft = vw * 0.5 - 330;
        let navRight = vw * 0.5 + 330;
        const strip = document.querySelector(".AvYYV-KXj-0- .TeJUR2Ktcfk-, .AvYYV-KXj-0-");
        if (strip && isShown(strip)) {
            let minL = Infinity;
            let maxR = -Infinity;
            for (const el of strip.querySelectorAll(":scope > svg, :scope > .S6nGVtyaaOo-, :scope > a, :scope > button")) {
                if (!isShown(el) || el.closest(".TitleBar")) continue;
                const r = el.getBoundingClientRect();
                if (r.top > 110 || r.width < 4) continue;
                minL = Math.min(minL, r.left);
                maxR = Math.max(maxR, r.right);
            }
            if (Number.isFinite(minL)) {
                navLeft = minL;
                navRight = maxR;
            } else {
                const r = strip.getBoundingClientRect();
                if (r.width < vw * 0.8) {
                    navLeft = r.left;
                    navRight = r.right;
                }
            }
        }
        return { navLeft, navRight };
    }

    function layoutMain() {
        const sidebar = findSidebar();
        const sit = nodes.sidebarSit;
        const peek = nodes.mainPeek;

        // Hornets live in the Library area only (sidebar + right pane).
        if (!sidebar) {
            hide(sit);
            hide(peek);
            return;
        }

        const sr = sidebar.getBoundingClientRect();
        const zone = topBarFreeZone();

        // Keep the menu / title row of the window bar clear: the Hornets perch on the
        // top edge of the panes, in the free strip below that first row (the tab row).
        let floor = 5;
        const topbar = document.querySelector(".d6lC1DgobB8-");
        if (topbar && isShown(topbar)) {
            const tr = topbar.getBoundingClientRect();
            const row2 = topbar.querySelector(".AvYYV-KXj-0-");
            const row2Top = row2 && isShown(row2) ? row2.getBoundingClientRect().top : tr.top + 32;
            floor = Math.ceil(row2Top + 2);
        }

        // The Hornets peek over the top border of a pane: the little ledge line of
        // the artwork sits on the pane edge and her claws hang down onto the glass.

        // 1. front-facing Hornet peeking over the top-right corner of the library sidebar
        // (right of the pane, left of the centered navigation, below the menu row)
        perch(sit, ART.front, sr.top, {
            rightX: Math.min(sr.right - 8, zone.navLeft - 8),
            minLeft: sr.left + 8,
            maxH: Math.min(48, Math.floor((sr.top - floor) / ART.front.ledge)),
            minH: 34,
        });

        const main = findMainPane();
        if (!main) {
            hide(peek);
            return;
        }
        const mr = main.getBoundingClientRect();

        // 2. leaning Hornet peeking over the top-right corner of the main pane
        // (under the window buttons, right of the centered navigation)
        perch(peek, ART.lean, mr.top, {
            rightX: mr.right - 14,
            minLeft: zone.navRight + 14,
            maxH: Math.min(56, Math.floor((mr.top - floor) / ART.lean.ledge)),
            minH: 36,
        });
    }

    /* ---------- friends window anchors ---------- */

    function layoutFriends() {
        const sit = nodes.friendsSit;
        if (!sit) return;
        const strip = document.querySelector(".quickAccessFriends");
        if (!strip || !isShown(strip)) {
            hide(sit);
            return;
        }
        const sr = strip.getBoundingClientRect();
        let maxRight = sr.left + 8;
        for (const fav of strip.querySelectorAll(".favoriteElement")) {
            if (!isShown(fav)) continue;
            const r = fav.getBoundingClientRect();
            maxRight = Math.max(maxRight, r.right);
        }
        // front-facing Hornet peeking over the bottom edge of the quick-access strip,
        // at its right end, clear of the favorite avatars
        perch(sit, ART.front, sr.bottom, {
            rightX: sr.right - 10,
            minLeft: Math.max(maxRight + 10, sr.left + 8),
            maxH: 44,
            minH: 44,
            minTop: sr.top - 4,
        });
    }

    /* ---------- lifecycle ---------- */

    function layout() {
        if (!document.body) return;
        try {
            ensureLayer();
            if (IS_MAIN) layoutMain();
            else if (IS_FRIENDS) layoutFriends();
        } catch (error) {
            // Steam can replace nodes while they are measured; try again on the next tick.
        }
    }

    function schedule() {
        if (timer) return;
        timer = setTimeout(() => {
            timer = 0;
            layout();
        }, 80);
    }

    function start() {
        if (IS_MAIN) {
            addNode("sidebarSit", ART.front);
            addNode("mainPeek", ART.lean);
        } else if (IS_FRIENDS) {
            addNode("friendsSit", ART.front);
        }

        layout();

        const observer = new MutationObserver(schedule);
        observer.observe(document.body, { childList: true, subtree: true });
        window.addEventListener("resize", schedule);
        document.addEventListener("visibilitychange", schedule);
        setInterval(layout, 1500);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start, { once: true });
    } else {
        start();
    }
})();
