(() => {
    "use strict";
    const $ = (s) => document.querySelector(s);
    const rand = (a, b) => a + Math.random() * (b - a);
    const pad = (n) => String(n).padStart(2, "0");
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* ---------- Horloge (test possible avec ?date=2026-12-25) ---------- */
    let offset = 0;
    const sim = new URLSearchParams(location.search).get("date");
    if (sim) {
        const d = new Date(sim.length <= 10 ? sim + "T" + new Date().toTimeString().slice(0, 8) : sim);
        if (!isNaN(d)) offset = d - Date.now();
    }
    const now = () => new Date(Date.now() + offset);
    const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const dayDiff = (a, b) => Math.round((startOfDay(b) - startOfDay(a)) / 864e5);
    const dateKey = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());

    const EVENTS = {
        noel: {
            name: "Noël", short: "25 déc.", long: "le 25 décembre", icon: "🎁",
            title: "Joyeux Noël", banner: "Joyeux Noël ★",
            lines: [
                "En cette nuit de lumière, j'adresse à chacune et à chacun, au nom de l'Armée de l'Air du Cameroun, mes vœux les plus chaleureux.",
                "Que la paix veille sur vos foyers comme nos équipages veillent sur le ciel de la Nation.",
                "Joyeux Noël à vous et à tous ceux qui vous sont chers."
            ]
        },
        an: {
            name: "Nouvel An", short: "1er janv.", long: "le 1er janvier", icon: "🎆",
            title: "Bonne Année", banner: "Bonne Année ✦",
            lines: [
                "Que cette nouvelle année vous porte toujours plus haut : santé, réussite et sérénité pour vous et vos proches.",
                "Ensemble, gardons le cap avec courage, unité et espérance.",
                "Bonne et heureuse année à toutes et à tous !"
            ]
        }
    };

    function eventToday(d) {
        if (d.getMonth() === 11 && d.getDate() === 25) return "noel";
        if (d.getMonth() === 0 && d.getDate() === 1) return "an";
        return null;
    }

    function nextEvent(d) {
        const y = d.getFullYear();
        const xmas = new Date(y, 11, 25);
        if (d < xmas) return { type: "noel", date: xmas, prev: new Date(y, 0, 1) };
        return { type: "an", date: new Date(y + 1, 0, 1), prev: xmas };
    }

    function splitMs(ms) {
        const s = Math.max(0, Math.floor(ms / 1000));
        return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
    }

    /* ---------- Décor ---------- */
    function buildSky() {
        const stars = $("#stars");
        const count = innerWidth < 600 ? 90 : 160;
        let html = "";
        for (let i = 0; i < count; i++) {
            const size = Math.random() < .12 ? 3 : rand(1, 2.2);
            html += `<span style="top:${rand(0, 72)}%;left:${rand(0, 100)}%;width:${size}px;height:${size}px;--d:${rand(2, 6).toFixed(1)}s;--delay:-${rand(0, 6).toFixed(1)}s"></span>`;
        }
        stars.innerHTML = html;

        let clouds = "";
        for (let i = 0; i < 8; i++) {
            const t = rand(60, 120);
            clouds += `<div class="cloud" style="top:${rand(30, 85)}%;--w:${rand(260, 620)}px;--o:${rand(.08, .22).toFixed(2)};--t:${t}s;--delay:-${rand(0, t).toFixed(0)}s"></div>`;
        }
        $("#clouds").innerHTML = clouds;

        let lights = "";
        for (let i = 0; i < 18; i++) lights += `<i style="--i:${i}"></i>`;
        $("#runway").innerHTML = lights;
    }

    /* Avions qui traversent le ciel, fumées aux couleurs du drapeau */
    const SMOKE = ["#00a676", "#e8243c", "#fcd116"];
    function spawnFlyby(forceFormation) {
        const layer = $("#flybys");
        const formation = forceFormation || Math.random() < .5;
        const W = innerWidth, H = innerHeight;
        const size = formation ? rand(30, 44) : rand(20, 46);
        const dir = Math.random() < .5 ? 1 : -1;
        const x0 = dir > 0 ? -260 : W + 260, x1 = dir > 0 ? W + 260 : -260;
        const y0 = rand(H * .06, H * .62), y1 = y0 + rand(-H * .22, H * .22);
        const angle = Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI;

        const flyer = document.createElement("div");
        flyer.className = "flyer";
        const ships = formation
            ? [{ x: -size * 1.3, y: -size * 1.05, c: SMOKE[0] }, { x: 0, y: 0, c: SMOKE[1] }, { x: -size * 1.3, y: size * 1.05, c: SMOKE[2] }]
            : [{ x: 0, y: 0, c: Math.random() < .5 ? "rgba(255,255,255,.7)" : SMOKE[Math.floor(rand(0, 3))] }];
        flyer.innerHTML = ships.map((s) =>
            `<div class="ship" style="left:${s.x}px;top:${s.y - size / 2}px;width:${size}px;height:${size}px">
                <span class="smoke" style="--c:${s.c};--sh:${(size / 4).toFixed(0)}px"></span>
                <svg><use href="#jet"/></svg>
            </div>`).join("");
        layer.appendChild(flyer);

        const anim = flyer.animate([
            { transform: `translate(${x0}px, ${y0}px) rotate(${angle}deg)` },
            { transform: `translate(${x1}px, ${y1}px) rotate(${angle}deg)` }
        ], { duration: rand(5500, 9500) * (W < 600 ? .7 : 1), easing: "linear" });
        anim.onfinish = () => flyer.remove();
    }

    function scheduleFlybys() {
        if (reduceMotion) return;
        const party = document.body.dataset.theme === "an";
        spawnFlyby(party);
        setTimeout(scheduleFlybys, party ? rand(2200, 3800) : rand(3500, 7500));
    }

    /* ---------- Effets : neige, feux d'artifice, confettis ---------- */
    const FX = (() => {
        const canvas = $("#fx"), ctx = canvas.getContext("2d");
        const COLORS = ["#fcd116", "#e8243c", "#00c08b", "#f2c94c", "#9fd3ff", "#ffffff"];
        let W, H, parts = [], mode = null, running = false, nextRocket = 0, nextSparkle = 0;

        function resize() {
            const dpr = Math.min(devicePixelRatio || 1, 2);
            W = innerWidth; H = innerHeight;
            canvas.width = W * dpr; canvas.height = H * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        addEventListener("resize", resize);
        resize();

        const pick = () => COLORS[Math.floor(Math.random() * COLORS.length)];
        const flake = (anywhere) => ({ k: "flake", x: rand(0, W), y: anywhere ? rand(0, H) : -10, r: rand(.8, 3.2), vy: rand(.35, 1.1), ph: rand(0, 6.3) });

        function burst(x, y, n = 90, color, power = 5) {
            for (let i = 0; i < n; i++) {
                const a = rand(0, Math.PI * 2), sp = rand(1, power);
                parts.push({ k: "spark", x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, decay: rand(.010, .02), c: color || pick(), r: rand(1.2, 2.4) });
            }
        }

        function rocket() {
            parts.push({ k: "rocket", x: rand(W * .12, W * .88), y: H + 10, vx: rand(-.8, .8), vy: -rand(H * .011 + 6, H * .011 + 9), ty: rand(H * .1, H * .45), c: pick() });
        }

        function confetti(n = 180) {
            for (let i = 0; i < n; i++) {
                const left = i % 2 === 0;
                parts.push({
                    k: "conf", x: left ? -10 : W + 10, y: H * rand(.55, .9),
                    vx: (left ? 1 : -1) * rand(4, 13), vy: -rand(8, 17),
                    w: rand(6, 11), h: rand(3, 6), rot: rand(0, 6.3), vr: rand(-.25, .25),
                    c: [ "#007a5e", "#ce1126", "#fcd116", "#f2c94c", "#ffffff" ][i % 5], life: 1
                });
            }
            start();
        }

        function setMode(m) {
            mode = reduceMotion ? null : m;
            parts = parts.filter((p) => p.k !== "flake");
            if (mode === "snow") for (let i = 0; i < (W < 600 ? 80 : 150); i++) parts.push(flake(true));
            start();
        }

        function start() { if (!running) { running = true; requestAnimationFrame(loop); } }

        function loop(t) {
            ctx.clearRect(0, 0, W, H);
            if (mode === "fireworks" && t > nextRocket) { rocket(); if (Math.random() < .35) rocket(); nextRocket = t + rand(450, 1200); }
            if (mode === "snow" && t > nextSparkle) { burst(rand(W * .1, W * .9), rand(H * .08, H * .4), 26, "#f2c94c", 2.4); nextSparkle = t + rand(1800, 3200); }

            for (let i = parts.length - 1; i >= 0; i--) {
                const p = parts[i];
                if (p.k === "flake") {
                    p.ph += .02; p.y += p.vy; p.x += Math.sin(p.ph) * .5;
                    if (p.y > H + 10) { p.y = -10; p.x = rand(0, W); }
                    ctx.globalAlpha = .85; ctx.fillStyle = "#fff";
                    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
                } else if (p.k === "rocket") {
                    p.x += p.vx; p.y += p.vy; p.vy *= .985;
                    ctx.globalAlpha = 1; ctx.fillStyle = p.c;
                    ctx.fillRect(p.x - 1.5, p.y, 3, 10);
                    ctx.globalAlpha = .35; ctx.fillRect(p.x - 1, p.y + 10, 2, 18);
                    if (p.y <= p.ty || p.vy > -2) { parts.splice(i, 1); burst(p.x, p.y, Math.floor(rand(70, 130)), Math.random() < .5 ? p.c : null, rand(4, 7)); }
                } else if (p.k === "spark") {
                    p.vx *= .982; p.vy = p.vy * .982 + .045; p.x += p.vx; p.y += p.vy; p.life -= p.decay;
                    if (p.life <= 0) { parts.splice(i, 1); continue; }
                    ctx.globalCompositeOperation = "lighter";
                    ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.c;
                    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
                    ctx.globalCompositeOperation = "source-over";
                } else if (p.k === "conf") {
                    p.vx *= .985; p.vy = p.vy * .985 + .28; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
                    if (p.y > H + 30) { parts.splice(i, 1); continue; }
                    ctx.globalAlpha = 1; ctx.fillStyle = p.c;
                    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.cos(p.rot * 2));
                    ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
                }
            }
            ctx.globalAlpha = 1;
            if (!mode && !parts.length) { running = false; ctx.clearRect(0, 0, W, H); return; }
            requestAnimationFrame(loop);
        }

        return { setMode, confetti, burst };
    })();

    /* ---------- Carnet de vol (visites quotidiennes) ---------- */
    const STORE = "aac-carnet-de-vol";
    function getVisits() {
        try { return JSON.parse(localStorage.getItem(STORE)) || []; } catch (e) { return []; }
    }
    function recordVisit() {
        const visits = getVisits(), k = dateKey(now());
        if (!visits.includes(k)) { visits.push(k); try { localStorage.setItem(STORE, JSON.stringify(visits.slice(-60))); } catch (e) {} }
    }

    /* ---------- Indices quotidiens ---------- */
    const TEASERS = [
        "Le plan de vol est déposé. Destination : votre cœur, {date}.",
        "Les mécaniciens préparent l'appareil : chaque rivet brille comme une guirlande.",
        "La tour de contrôle a repéré un traîneau en approche… autorisation d'atterrir accordée.",
        "Le carburant de cette mission ? La paix, l'unité et l'espérance.",
        "Nos pilotes s'entraînent à dessiner une étoile géante dans le ciel.",
        "Bulletin météo : ciel dégagé, vents favorables et forte probabilité de joie.",
        "Les fumigènes vert, rouge et jaune sont chargés à bord. Le spectacle se prépare.",
        "Le message est scellé dans la soute. Il ne s'ouvrira que le jour J.",
        "Checklist avant décollage : sourire ✔ famille ✔ espérance ✔",
        "Chaque jour vous rapproche de la surprise. Gardez le cap !",
        "Un équipage entier travaille en secret pour vous. Chut… c'est une surprise.",
        "Les ailes sont prêtes, le ciel aussi. Il ne manque plus que vous."
    ];

    function teaserFor(d, ev, days) {
        if (days === 1) return `Dernier indice : demain, le message de ${ev.name} s'envolera vers vous. Ne manquez pas le décollage !`;
        const doy = Math.floor((startOfDay(d) - new Date(d.getFullYear(), 0, 0)) / 864e5);
        return TEASERS[doy % TEASERS.length].replace("{date}", ev.long);
    }

    let typeTimer;
    function typewrite(el, text) {
        clearInterval(typeTimer);
        if (reduceMotion) { el.textContent = text; return; }
        let i = 0; el.textContent = "";
        typeTimer = setInterval(() => {
            el.textContent = text.slice(0, ++i);
            if (i >= text.length) clearInterval(typeTimer);
        }, 32);
    }

    /* ---------- Navigation ---------- */
    const app = $("#app");
    let current = "screen-intro";
    function show(id) {
        current = id;
        document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("active", s.id === id));
        app.scrollTop = 0;
    }

    function toast(msg) {
        const t = $("#toast");
        t.textContent = msg; t.classList.add("show");
        clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 3200);
    }

    /* Écran 1 */
    function refreshIntro() {
        const n = now(), ev = eventToday(n), chip = $("#introChip");
        if (ev) {
            $("#introTitle").innerHTML = `Votre message<br><span>vient d'atterrir</span>`;
            $("#tapText").textContent = "Appuyez sur l'avion pour l'ouvrir";
            chip.className = "chip ready";
            chip.innerHTML = `${EVENTS[ev].icon} Message de ${EVENTS[ev].name} disponible aujourd'hui`;
        } else {
            const nx = nextEvent(n), t = splitMs(nx.date - n);
            $("#introTitle").innerHTML = `Une surprise<br><span>vous attend à bord</span>`;
            $("#tapText").textContent = "Appuyez sur l'avion";
            chip.className = "chip";
            chip.innerHTML = `✈ ${EVENTS[nx.type].name} dans <b>${t.d} j ${pad(t.h)} h ${pad(t.m)} min ${pad(t.s)} s</b>`;
        }
    }

    let busy = false;
    const planeBtn = $("#planeBtn");
    planeBtn.addEventListener("click", () => {
        if (busy) return;
        busy = true;
        const r = planeBtn.getBoundingClientRect();
        const cx = r.left + r.width * .2, cy = r.top + r.height * .55;
        const dx = innerWidth * 1.2, dy = -innerHeight * .75;
        const angle = Math.atan2(dy, dx) * 180 / Math.PI, len = Math.hypot(dx, dy);
        SMOKE.forEach((c, i) => {
            const tr = document.createElement("span");
            tr.className = "launch-trail";
            tr.style.cssText = `left:${cx}px;top:${cy + (i - 1) * 16}px;width:${len}px;--a:${angle}deg;background:linear-gradient(90deg,transparent,${c} 30%,${c})`;
            document.body.appendChild(tr);
            setTimeout(() => tr.remove(), 1800);
        });
        planeBtn.classList.remove("landing");
        planeBtn.classList.add("takeoff");
        setTimeout(() => {
            const f = document.createElement("div");
            f.className = "flash"; document.body.appendChild(f);
            setTimeout(() => f.remove(), 900);
        }, 1050);
        setTimeout(() => {
            const ev = eventToday(now());
            ev ? showParty(ev) : showWait();
            planeBtn.classList.remove("takeoff");
            busy = false;
        }, 1350);
    });

    function backToPlane() {
        document.body.dataset.theme = "";
        FX.setMode(null);
        refreshIntro();
        show("screen-intro");
        planeBtn.classList.add("landing");
        planeBtn.addEventListener("animationend", () => planeBtn.classList.remove("landing"), { once: true });
    }
    document.querySelectorAll("[data-back]").forEach((b) => b.addEventListener("click", backToPlane));

    /* Écran 2 */
    let waitTarget = null;
    function showWait() {
        const n = now(), nx = nextEvent(n), ev = EVENTS[nx.type], days = dayDiff(n, nx.date);
        waitTarget = nx;
        $("#jLabel").textContent = "J-" + days;
        $("#waitLead").textContent = `Le message de ${ev.name} sera dévoilé ${ev.long}. En attendant, revenez chaque jour : un nouvel indice et un tampon pour votre carnet de vol vous attendent.`;
        $("#countLabel").textContent = `Compte à rebours avant ${ev.name}`;
        $("#radarTarget").textContent = ev.icon;
        $("#trackDest").textContent = ev.icon;
        $("#destLabel").textContent = ev.short;
        $("#teaserDate").textContent = n.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
        buildLogbook(n, nx);
        buildHistory(nx, days);
        buildQuiz(n);
        show("screen-wait");
        typewrite($("#teaserText"), teaserFor(n, ev, days));
        prev = {};
        tick();
    }

    function buildLogbook(n, nx) {
        const visits = getVisits(), today = startOfDay(n);
        const span = nx.type === "an" ? 7 : 10;
        let html = "", seen = 0;
        for (let i = span; i >= 0; i--) {
            const d = new Date(nx.date.getFullYear(), nx.date.getMonth(), nx.date.getDate() - i);
            const k = dateKey(d), num = d.getDate();
            if (i === 0) {
                html += `<div class="day target" title="Jour J"><span class="ico">${EVENTS[nx.type].icon}</span><span class="lbl">Jour J</span></div>`;
            } else if (d > today) {
                html += `<div class="day locked"><span class="num">${num}</span><span class="ico">🔒</span></div>`;
            } else if (visits.includes(k)) {
                seen++;
                const isToday = +d === +today;
                html += `<div class="day visited${isToday ? " today" : ""}" title="Vous étiez à bord"><span class="num">${num}</span><span class="ico">✈</span><span class="lbl">${isToday ? "Aujourd'hui" : "À bord"}</span></div>`;
            } else {
                html += `<div class="day missed"><span class="num">${num}</span><span class="lbl">Manqué</span></div>`;
            }
        }
        $("#logbook").innerHTML = html;
        $("#logCount").textContent = `${seen} tampon${seen > 1 ? "s" : ""} sur ${span} · revenez chaque jour pour le compléter`;
    }

    /* ---------- Histoire de l'Armée de l'Air : un chapitre de plus chaque jour ---------- */
    const HISTORY = [
        { year: "1960", title: "Naissance d'une aviation nationale",
          text: "Au lendemain de l'indépendance du 1er janvier 1960, le Cameroun se dote de sa propre aviation militaire, d'abord sous la forme d'une modeste escadrille équipée avec l'appui de la France." },
        { year: "Années 1960", title: "Relier un vaste pays",
          text: "Dans un territoire immense aux routes encore rares, les premiers équipages assurent avant tout le transport, la liaison et les évacuations : relier le Nord, le Centre et le littoral devient une mission de chaque jour." },
        { year: "1966", title: "L'Armée de l'Air du Cameroun",
          text: "L'aviation militaire adopte le nom d'Armée de l'Air du Cameroun et s'affirme comme une composante à part entière des Forces de Défense." },
        { year: "1977", title: "L'arrivée des Hercules",
          text: "Deux Lockheed C-130 Hercules entrent en service. Ces géants du transport tactique donnent à l'Armée de l'Air une capacité d'emport et une allonge inédites, au service de tout le territoire." },
        { year: "Années 1980", title: "L'ère des jets",
          text: "Aux côtés des Fouga Magister, l'Alpha Jet arrive au début des années 1980 dans sa version d'appui au sol. Une nouvelle génération de pilotes de chasse camerounais prend son envol." },
        { year: "Sur le terrain", title: "Yaoundé, Douala, Garoua",
          text: "Le commandement est installé à Yaoundé, tandis que la Base aérienne 201 de Douala et la Base aérienne 301 de Garoua veillent sur le littoral et sur le grand Nord." },
        { year: "Aujourd'hui", title: "Au service de la Nation",
          text: "Surveillance du ciel, transport, secours et évacuations sanitaires : de jour comme de nuit, les aviateurs camerounais restent mobilisés pour protéger les populations et servir la Nation." }
    ];

    function buildHistory(nx, days) {
        const span = nx.type === "an" ? 7 : 10;
        const unlocked = Math.min(HISTORY.length, Math.max(2, span - days + 1));
        const list = $("#history");
        list.innerHTML = HISTORY.map((h, i) => {
            if (i >= unlocked) {
                const wait = days - (span - i);
                return `<li class="chapter locked"><div class="chapter-btn" aria-disabled="true">
                    <span class="chapter-year">🔒</span><span class="chapter-title">Chapitre ${i + 1}</span>
                    <span class="chapter-badge lock">Disponible dans ${wait} jour${wait > 1 ? "s" : ""}</span></div></li>`;
            }
            const isNew = i === unlocked - 1;
            return `<li class="chapter${isNew ? " new" : ""}">
                <button class="chapter-btn" type="button" aria-expanded="false">
                    <span class="chapter-year">${h.year}</span><span class="chapter-title">${h.title}</span>
                    ${isNew ? '<span class="chapter-badge">Nouveau</span>' : ""}<span class="chapter-arrow" aria-hidden="true">▶</span>
                </button>
                <div class="chapter-body"><div><p>${h.text}</p></div></div></li>`;
        }).join("");
        list.querySelectorAll("button.chapter-btn").forEach((b) => b.addEventListener("click", () => {
            const li = b.parentElement, open = li.classList.toggle("open");
            b.setAttribute("aria-expanded", open);
            if (open) {
                const r = b.getBoundingClientRect();
                FX.burst(r.left + 40, r.top + r.height / 2, 18, "#f2c94c", 2);
            }
        }));
        const left = HISTORY.length - unlocked;
        $("#historyCount").textContent = left
            ? `${unlocked} chapitre${unlocked > 1 ? "s" : ""} sur ${HISTORY.length} · un nouveau chaque jour`
            : "Toute l'histoire est débloquée !";
    }

    /* ---------- Quiz du jour ---------- */
    const QUIZ = [
        { q: "En quelle année les deux premiers C-130 Hercules sont-ils entrés en service ?", o: ["1965", "1977", "1995"], a: 1,
          e: "Bravo ! Les Hercules sont arrivés en 1977 et ont révolutionné le transport aérien militaire du pays." },
        { q: "Quelle ville accueille la Base aérienne 301 ?", o: ["Douala", "Bertoua", "Garoua"], a: 2,
          e: "Exact ! La Base aérienne 301 de Garoua veille sur le grand Nord." },
        { q: "Quel avion à réaction a rejoint l'Armée de l'Air au début des années 1980 ?", o: ["L'Alpha Jet", "Le Rafale", "Le Concorde"], a: 0,
          e: "Parfait ! L'Alpha Jet, dans sa version d'appui au sol, a ouvert l'ère des jets." },
        { q: "Quelle était la mission principale de l'aviation camerounaise à ses débuts ?", o: ["La voltige aérienne", "Le transport et la liaison", "La conquête spatiale"], a: 1,
          e: "C'est ça ! Relier un pays immense aux routes rares était la priorité des premiers équipages." },
        { q: "Quelle base aérienne se trouve à Douala ?", o: ["La Base aérienne 201", "La Base aérienne 301", "La Base aérienne 501"], a: 0,
          e: "Bien vu ! La Base aérienne 201 de Douala veille sur le littoral." },
        { q: "Quelle est la devise de la République du Cameroun ?", o: ["Unité – Progrès – Justice", "Paix – Travail – Patrie", "Honneur – Fidélité – Nation"], a: 1,
          e: "Exactement : Paix – Travail – Patrie !" }
    ];
    const QUIZ_STORE = "aac-quiz";

    function buildQuiz(n) {
        const doy = Math.floor((startOfDay(n) - new Date(n.getFullYear(), 0, 0)) / 864e5);
        const item = QUIZ[doy % QUIZ.length], key = dateKey(n);
        let saved = {};
        try { saved = JSON.parse(localStorage.getItem(QUIZ_STORE)) || {}; } catch (e) {}
        $("#quizQ").textContent = item.q;
        const opts = $("#quizOpts"), fb = $("#quizFeedback");
        fb.textContent = "";
        opts.innerHTML = item.o.map((o, i) => `<button class="quiz-opt" type="button" data-i="${i}">${o}</button>`).join("");
        const buttons = [...opts.children];

        function reveal(choice, animate) {
            buttons.forEach((b, i) => {
                b.disabled = true;
                if (i === item.a) b.classList.add("correct");
                else if (i === choice) b.classList.add("wrong");
            });
            fb.textContent = choice === item.a
                ? item.e + " Revenez demain pour une nouvelle question."
                : `Presque ! La bonne réponse était « ${item.o[item.a]} ». Une nouvelle question vous attend demain.`;
            if (animate && choice === item.a) {
                const r = buttons[choice].getBoundingClientRect();
                FX.burst(r.left + r.width / 2, r.top + r.height / 2, 60, null, 4);
            }
        }

        if (key in saved) reveal(saved[key], false);
        buttons.forEach((b) => b.addEventListener("click", () => {
            const choice = +b.dataset.i;
            saved[key] = choice;
            try { localStorage.setItem(QUIZ_STORE, JSON.stringify(saved)); } catch (e) {}
            reveal(choice, true);
        }));
    }

    let prev = {};
    function setDigit(id, val) {
        if (prev[id] === val) return;
        prev[id] = val;
        const el = document.getElementById(id);
        el.textContent = val;
        el.classList.remove("tick"); void el.offsetWidth; el.classList.add("tick");
    }

    /* Écran 3 */
    function showParty(type) {
        const n = now(), ev = EVENTS[type];
        document.body.dataset.theme = type;
        const title = $("#partyTitle");
        title.setAttribute("aria-label", ev.title);
        let i = 0;
        title.innerHTML = ev.title.split(" ").map((word) =>
            `<span class="w" aria-hidden="true">${[...word].map((ch) => `<span class="l" style="--i:${i++}">${ch}</span>`).join("")}</span>`
        ).join(" ");
        $("#partyYear").textContent = n.getFullYear();
        $("#towBanner").textContent = type === "an" ? `${ev.banner} ${n.getFullYear()}` : ev.banner;
        $("#partyText").innerHTML = ev.lines.map((l, j) => `<p style="animation-delay:${1.9 + j * .6}s">${l}</p>`).join("");
        if (type === "noel") {
            const d = dayDiff(n, new Date(n.getFullYear() + 1, 0, 1));
            $("#partyNext").innerHTML = `✈ Prochain rendez-vous : <b>le Nouvel An, dans ${d} jours</b>. Revenez embarquer !`;
        } else {
            $("#partyNext").innerHTML = `✈ Prochain rendez-vous : <b>Noël ${n.getFullYear()}</b>. Bon vol tout au long de l'année !`;
        }
        const card = $("#greetingCard");
        card.style.animation = "none"; void card.offsetWidth; card.style.animation = "";
        show("screen-party");
        FX.setMode(type === "noel" ? "snow" : "fireworks");
        setTimeout(() => FX.confetti(), 400);
        if (type === "an") { spawnFlyby(true); setTimeout(() => spawnFlyby(true), 1200); }
        else spawnFlyby(true);
    }

    $("#replayBtn").addEventListener("click", () => {
        const t = document.body.dataset.theme;
        if (t) showParty(t);
    });

    $("#shareBtn").addEventListener("click", async () => {
        const data = { title: document.title, text: "Un message du Colonel NDJIMOU Castro (CACM/EMAA) vous attend à bord ✈", url: location.href.split("?")[0] };
        try {
            if (navigator.share) { await navigator.share(data); return; }
            await navigator.clipboard.writeText(data.url);
            toast("🔗 Lien copié : partagez-le avec vos proches !");
        } catch (e) { /* partage annulé */ }
    });

    /* ---------- Boucle d'une seconde ---------- */
    function tick() {
        const n = now();
        const y = n.getFullYear(), start = n.getMonth() === 0 ? y - 1 : y;
        $("#season").textContent = `${start} — ${start + 1}`;

        if (current === "screen-intro") refreshIntro();

        if (current === "screen-wait" && waitTarget) {
            const ev = eventToday(n);
            if (ev) { toast(`✈ La surprise vient d'atterrir ! ${EVENTS[ev].title} !`); showParty(ev); return; }
            const t = splitMs(waitTarget.date - n);
            setDigit("cdD", pad(t.d)); setDigit("cdH", pad(t.h)); setDigit("cdM", pad(t.m)); setDigit("cdS", pad(t.s));

            const begin = Math.max(+waitTarget.prev, +waitTarget.date - 30 * 864e5);
            const p = Math.min(1, Math.max(0, (n - begin) / (waitTarget.date - begin)));
            $("#track").style.setProperty("--p", (p * 100).toFixed(2) + "%");

            const mid = new Date(y, n.getMonth(), n.getDate() + 1) - n, m = splitMs(mid);
            $("#midnight").textContent = `${pad(m.h)}:${pad(m.m)}:${pad(m.s)}`;
        }
    }

    /* ---------- Mode aperçu : 5 appuis rapides sur le logo, ou ?apercu dans l'adresse ---------- */
    const preview = $("#preview");
    function updatePreviewInfo() {
        $("#previewInfo").textContent = offset
            ? "Date simulée : " + now().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
            : "Date réelle : " + now().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
        preview.querySelectorAll("[data-sim]").forEach((b) => b.classList.remove("on"));
    }
    function openPreview() { updatePreviewInfo(); preview.classList.add("show"); }

    let taps = 0, tapTimer;
    $(".identity").addEventListener("click", () => {
        taps++;
        clearTimeout(tapTimer);
        tapTimer = setTimeout(() => (taps = 0), 1500);
        if (taps >= 5) { taps = 0; openPreview(); }
    });
    if (new URLSearchParams(location.search).has("apercu")) openPreview();

    preview.addEventListener("click", (e) => {
        const b = e.target.closest("[data-sim]");
        if (!b) return;
        const mode = b.dataset.sim;
        if (mode === "close") { preview.classList.remove("show"); return; }
        const real = new Date(), y = real.getMonth() === 0 ? real.getFullYear() - 1 : real.getFullYear();
        const at = (yy, mm, dd) => new Date(yy, mm, dd, real.getHours(), real.getMinutes(), real.getSeconds()) - real;
        if (mode === "noel") offset = at(y, 11, 25);
        else if (mode === "an") offset = at(y + 1, 0, 1);
        else if (mode === "wait") offset = at(y, 11, 20);
        else offset = 0;
        updatePreviewInfo();
        b.classList.add("on");
        backToPlane();
        toast(mode === "real" ? "📅 Retour à la date du jour" : "✈ Appuyez sur l'avion pour voir cette date");
    });

    /* ---------- Photo de l'avion : recadrage et détourage du ciel ---------- */
    function cutOutPlane() {
        const img = $("#planePhoto");
        const run = () => {
            try {
                // Zone de l'avion dans la photo (sans le bandeau du bas)
                const sx = 30, sy = 95, sw = 1015, sh = 405;
                const c = document.createElement("canvas");
                c.width = sw; c.height = sh;
                c.className = "plane-photo";
                const ctx = c.getContext("2d");
                ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
                const data = ctx.getImageData(0, 0, sw, sh), px = data.data;
                for (let y = 0; y < sh; y++) {
                    // Couleur du ciel, légèrement dégradée du haut vers le bas
                    const t = (y + sy) / img.naturalHeight;
                    const R = 197 + 9 * t, G = 209 + 5 * t, B = 223 + 1 * t;
                    for (let x = 0; x < sw; x++) {
                        const k = (y * sw + x) * 4;
                        const d = Math.hypot(px[k] - R, px[k + 1] - G, px[k + 2] - B);
                        const a = Math.min(1, Math.max(0, (d - 14) / 30));
                        px[k + 3] = Math.round(a * 255);
                    }
                }
                ctx.putImageData(data, 0, 0);
                img.replaceWith(c);
            } catch (e) {
                img.classList.add("fallback");
            }
        };
        if (img.complete && img.naturalWidth) run();
        else { img.addEventListener("load", run, { once: true }); img.addEventListener("error", () => img.classList.add("fallback"), { once: true }); }
    }

    /* ---------- Démarrage ---------- */
    cutOutPlane();
    buildSky();
    recordVisit();
    refreshIntro();
    tick();
    setInterval(tick, 1000);
    setTimeout(scheduleFlybys, 700);
})();
