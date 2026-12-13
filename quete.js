/* Lucas Hurtrel — Portfolio : le site comme un jeu.
   - Journal de quête : des succès se débloquent en explorant le site.
   - Barre d'exploration sous l'en-tête.
   - Console : touche « / » ou Ctrl+K, puis tape « aide ».
   La progression est gardée dans le navigateur du visiteur (localStorage). */
(function () {
    "use strict";

    var CLE = "lh-quete-v1";
    var page = (location.pathname.split("/").pop() || "index.html").replace(".html", "") || "index";

    var SUCCES = [
        { id: "accueil", titre: "Premier pas", desc: "Arriver sur le portfolio." },
        { id: "parcours", titre: "Curieux", desc: "Consulter mon parcours." },
        { id: "projets", titre: "Chasseur de projets", desc: "Ouvrir la page Projets." },
        { id: "etude", titre: "Lecteur assidu", desc: "Lire une étude de cas en entier." },
        { id: "capture", titre: "Œil de lynx", desc: "Agrandir une capture d'écran." },
        { id: "filtre", titre: "Stratège", desc: "Filtrer les projets." },
        { id: "cv", titre: "Recruteur avisé", desc: "Télécharger mon CV." },
        { id: "contact", titre: "Prise de contact", desc: "Passer par la page Contact." },
        { id: "carte", titre: "Explorateur", desc: "Entrer dans l'arène en 3D." },
        { id: "collection", titre: "Collectionneur", desc: "Trouver les 8 lieux de l'arène." },
        { id: "console", titre: "Hacker", desc: "Taper une commande dans la console.", secret: true },
        { id: "konami", titre: "Old school", desc: "Entrer le code Konami.", secret: true }
    ];

    /* ---------- Sauvegarde ---------- */
    function charger() {
        try { return JSON.parse(localStorage.getItem(CLE)) || {}; } catch (e) { return {}; }
    }
    function sauver() {
        try { localStorage.setItem(CLE, JSON.stringify(etat)); } catch (e) { /* navigation privée */ }
    }
    var etat = charger();

    function nbDebloques() {
        return SUCCES.filter(function (s) { return etat[s.id]; }).length;
    }
    function pourcentage() {
        return Math.round((nbDebloques() / SUCCES.length) * 100);
    }

    /* ---------- Notification ---------- */
    var toast, toastTimer;
    function notifier(html) {
        if (!toast) {
            toast = document.createElement("div");
            toast.className = "quest-toast";
            toast.setAttribute("role", "status");
            toast.setAttribute("aria-live", "polite");
            document.body.appendChild(toast);
        }
        toast.innerHTML = html;
        toast.classList.add("is-visible");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { toast.classList.remove("is-visible"); }, 3600);
    }

    /* silencieux = true : le succès se coche sans notification
       (visites de pages, lecture) pour ne pas déranger un visiteur pressé. */
    function debloquer(id, silencieux) {
        if (etat[id]) return;
        var s = SUCCES.find(function (x) { return x.id === id; });
        if (!s) return;
        etat[id] = Date.now();
        sauver();
        majInterface();
        var fin = nbDebloques() === SUCCES.length;
        if (silencieux && !fin) return;
        notifier(
            '<span class="quest-toast-icon" aria-hidden="true">🏆</span>' +
            "<span><strong>Succès débloqué : " + s.titre + "</strong>" +
            (fin ? "Exploration terminée à 100 %. On en parle ?" : s.desc + " +10 XP") + "</span>"
        );
    }

    /* ---------- Barre d'exploration + bouton du journal ---------- */
    var nav = document.getElementById("site-nav");

    var bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "quest-btn";
    bouton.setAttribute("aria-haspopup", "dialog");
    if (nav) nav.insertBefore(bouton, nav.querySelector(".btn"));

    function majInterface() {
        var n = nbDebloques();
        var actif = SUCCES.some(function (x) {
            return etat[x.id] && ["accueil", "parcours", "projets", "contact", "etude", "carte"].indexOf(x.id) === -1;
        });
        bouton.innerHTML = '<span aria-hidden="true">🏆</span>' + (actif ? " " + n + "/" + SUCCES.length : "");
        bouton.classList.toggle("is-active", actif);
        bouton.setAttribute("aria-label", "Journal de quête : " + n + " succès sur " + SUCCES.length);
        if (journal && journal.open) remplirJournal();
    }

    /* ---------- Journal de quête ---------- */
    var journal = document.createElement("dialog");
    journal.className = "quest-panel";
    journal.setAttribute("aria-label", "Journal de quête");
    document.body.appendChild(journal);

    function remplirJournal() {
        var n = nbDebloques();
        var xp = n * 10;
        var niveau = Math.floor(xp / 30) + 1;
        var liste = SUCCES.map(function (s) {
            var ok = !!etat[s.id];
            var cache = s.secret && !ok;
            return '<li class="' + (ok ? "is-done" : "") + '">' +
                '<span class="quest-check" aria-hidden="true">' + (ok ? "✓" : cache ? "?" : "") + "</span>" +
                "<span><strong>" + (cache ? "Succès secret" : s.titre) + "</strong>" +
                (cache ? "Il faut fouiller un peu…" : s.desc) + "</span></li>";
        }).join("");
        var fin = n === SUCCES.length
            ? '<div class="quest-end"><p><strong>Exploration terminée à 100 %.</strong> Merci d\'avoir pris le temps de tout voir !</p>' +
              "<p>Je cherche à rejoindre une équipe de développement pour continuer à progresser, en Java / Spring Boot, en web ou en mobile. Si mon profil vous intéresse, j'aimerais beaucoup en parler.</p>" +
              '<a class="btn btn-primary btn-sm" href="contact.html">Me contacter →</a></div>'
            : "";
        journal.innerHTML =
            '<div class="quest-head"><div><p class="eyebrow">Journal de quête</p>' +
            "<h2>Niveau " + niveau + " · " + xp + " XP</h2></div>" +
            '<button type="button" class="icon-btn" data-fermer aria-label="Fermer">&times;</button></div>' +
            '<div class="quest-progress"><span style="width:' + pourcentage() + '%"></span></div>' +
            '<p class="quest-sub">' + n + " succès sur " + SUCCES.length + " · exploration à " + pourcentage() + " %</p>" +
            '<ul class="quest-list">' + liste + "</ul>" + fin +
            '<div class="quest-actions"><button type="button" class="btn btn-ghost btn-sm" data-console>Ouvrir la console <kbd>/</kbd></button>' +
            '<button type="button" class="quest-reset" data-reset>Recommencer</button></div>';
    }

    bouton.addEventListener("click", function () {
        remplirJournal();
        journal.showModal();
    });
    journal.addEventListener("click", function (e) {
        if (e.target === journal || e.target.closest("[data-fermer]")) journal.close();
        if (e.target.closest("[data-console]")) { journal.close(); ouvrirConsole(); }
        if (e.target.closest("[data-reset]")) { etat = {}; sauver(); debloquer(page === "index" ? "accueil" : page === "competences" ? "parcours" : page, true); remplirJournal(); }
    });

    /* ---------- Console ---------- */
    var konsole = document.createElement("dialog");
    konsole.className = "quest-console";
    konsole.setAttribute("aria-label", "Console");
    konsole.innerHTML =
        '<div class="console-bar"><span class="console-dots" aria-hidden="true"><i></i><i></i><i></i></span>' +
        "<span>lucas@portfolio : ~</span>" +
        '<button type="button" class="console-close" aria-label="Fermer">&times;</button></div>' +
        '<div class="console-out" aria-live="polite"></div>' +
        '<form class="console-line"><label for="console-in" class="prompt">~/lucas $</label>' +
        '<input id="console-in" autocomplete="off" spellcheck="false" placeholder="tape « aide »"></form>';
    document.body.appendChild(konsole);

    var sortie = konsole.querySelector(".console-out");
    var entree = konsole.querySelector("input");
    var historique = [];
    var posHist = 0;

    function ecrire(html, classe) {
        var p = document.createElement("p");
        if (classe) p.className = classe;
        p.innerHTML = html;
        sortie.appendChild(p);
        sortie.scrollTop = sortie.scrollHeight;
    }

    function lien(href, texte) {
        return '<a href="' + href + '">' + texte + "</a>";
    }

    var COMMANDES = {
        aide: function () {
            return [
                "Commandes disponibles :",
                "  <b>whoami</b>      qui je suis",
                "  <b>projets</b>     la liste de mes projets",
                "  <b>stack</b>       les technos que j'utilise",
                "  <b>parcours</b>    formations et expériences",
                "  <b>contact</b>     me joindre",
                "  <b>cv</b>          télécharger mon CV",
                "  <b>arene</b>       entrer dans l'arène en 3D",
                "  <b>quete</b>       ouvrir le journal de quête",
                "  <b>clear</b>       vider la console",
                "  <b>exit</b>        fermer"
            ].join("<br>");
        },
        whoami: function () {
            return "Lucas Hurtrel, étudiant en 2<sup>e</sup> année de BTS SIO option SLAM, à Nantes.<br>" +
                "Avant : 2 ans de BUT informatique à Lannion et un stage de dev web chez Sofop Taliaplast.<br>" +
                "Ce qui m'intéresse : le développement, l'IA et la cybersécurité.";
        },
        projets: function () {
            return [
                lien("projets.html#reptrack", "reptrack") + "      API Spring Boot + appli React Native",
                lien("projets.html#stage", "taliaplast") + "    outils internes (stage, PHP / MySQL)",
                lien("projets.html#alizon", "alizon") + "        marketplace en équipe (PHP, PostgreSQL, C)",
                lien("projets.html#traineau", "build-a-sled") + "  jeu Roblox publié (Luau)",
                lien("projets.html#microwave", "microwave") + "     jeu Roblox multijoueur (Luau)",
                lien("projets.html#titre-but", "but") + "           6 projets de BUT (C, Bash, SQL…)"
            ].join("<br>");
        },
        stack: function () {
            return "web       HTML, CSS/SCSS, JavaScript, PHP<br>" +
                "back      Java / Spring Boot, C, Python, C#<br>" +
                "mobile    React Native (Expo), TypeScript<br>" +
                "données   SQL, PostgreSQL, MySQL<br>" +
                "jeux      Luau / Roblox Studio<br>" +
                "outils    Git, Docker, Figma, Jira<br>" +
                "AI        Claude Code, outils d'IA générative";
        },
        parcours: function () {
            return "2026 →       BTS SIO option SLAM, lycée Carcouët<br>" +
                "2026         stage dev web & logiciel, Sofop Taliaplast (12 sem.)<br>" +
                "2024 – 2026  BUT informatique, IUT de Lannion<br>" +
                "2021 – 2024  bac général NSI / maths<br>" + lien("competences.html", "→ voir le parcours complet");
        },
        contact: function () {
            return "mail      " + lien("mailto:lucas.seb.hurtrel@gmail.com", "lucas.seb.hurtrel@gmail.com") + "<br>" +
                "linkedin  " + lien("https://www.linkedin.com/in/lucas-hurtrel-1b554b358/", "Lucas Hurtrel") + "<br>" +
                "tél       07 81 10 51 10";
        },
        cv: function () {
            var a = document.createElement("a");
            a.href = "Lucas_HURTREL.pdf";
            a.download = "Lucas_HURTREL.pdf";
            document.body.appendChild(a);
            a.click();
            a.remove();
            debloquer("cv");
            return "Téléchargement de Lucas_HURTREL.pdf…";
        },
        quete: function () {
            konsole.close();
            remplirJournal();
            journal.showModal();
            return "";
        },
        clear: function () { sortie.innerHTML = ""; return ""; },
        exit: function () { konsole.close(); return ""; },
        arene: function () {
            location.href = "carte.html";
            return "Direction l'arène…";
        },
        sudo: function () { return "Bien essayé 😉 Permission refusée."; },
        ls: function () { return "index.html  competences.html  projets.html  contact.html  carte.html  Lucas_HURTREL.pdf"; }
    };
    COMMANDES.help = COMMANDES.aide;
    COMMANDES.competences = COMMANDES.stack;

    function executer(ligne) {
        var cmd = ligne.trim().toLowerCase().split(/\s+/)[0];
        if (!cmd) return;
        ecrire('<span class="prompt">~/lucas $</span> ' + ligne.replace(/</g, "&lt;"), "console-echo");
        var f = COMMANDES[cmd];
        var res = f ? f() : "Commande inconnue : " + cmd.replace(/</g, "&lt;") + ". Tape <b>aide</b>.";
        if (res) ecrire(res);
        debloquer("console");
    }

    function ouvrirConsole() {
        if (!sortie.childNodes.length) {
            ecrire("Bienvenue sur la console de Lucas. Tape <b>aide</b> pour voir les commandes.", "console-muted");
        }
        konsole.showModal();
        entree.focus();
    }

    konsole.querySelector("form").addEventListener("submit", function (e) {
        e.preventDefault();
        var v = entree.value;
        if (v.trim()) { historique.push(v); posHist = historique.length; }
        entree.value = "";
        executer(v);
    });
    entree.addEventListener("keydown", function (e) {
        if (e.key === "ArrowUp" && posHist > 0) { posHist -= 1; entree.value = historique[posHist]; e.preventDefault(); }
        if (e.key === "ArrowDown") { posHist = Math.min(historique.length, posHist + 1); entree.value = historique[posHist] || ""; e.preventDefault(); }
    });
    konsole.addEventListener("click", function (e) {
        if (e.target === konsole || e.target.closest(".console-close")) konsole.close();
        else if (!e.target.closest("a")) entree.focus();
    });

    /* Raccourcis clavier : « / » ou Ctrl+K pour la console, code Konami */
    var KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
    var konamiPos = 0;
    document.addEventListener("keydown", function (e) {
        var cible = e.target;
        var enSaisie = cible.closest && cible.closest("input, textarea, [contenteditable]");
        if (!enSaisie && !konsole.open && (e.key === "/" || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k"))) {
            e.preventDefault();
            ouvrirConsole();
            return;
        }
        var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
        konamiPos = k === KONAMI[konamiPos] ? konamiPos + 1 : (k === KONAMI[0] ? 1 : 0);
        if (konamiPos === KONAMI.length) {
            konamiPos = 0;
            document.documentElement.classList.add("konami");
            setTimeout(function () { document.documentElement.classList.remove("konami"); }, 2500);
            debloquer("konami");
        }
    });

    /* La ligne « ~/lucas $ » de l'accueil ouvre la console */
    var terminal = document.querySelector(".hero-terminal");
    if (terminal) {
        terminal.classList.add("is-clickable");
        terminal.setAttribute("role", "button");
        terminal.setAttribute("tabindex", "0");
        terminal.setAttribute("title", "Ouvrir la console");
        terminal.addEventListener("click", ouvrirConsole);
        terminal.addEventListener("keydown", function (e) { if (e.key === "Enter") ouvrirConsole(); });
    }

    /* Invitation discrète dans le pied de page (ordinateur uniquement) */
    var copy = document.querySelector(".footer-copy");
    if (copy) {
        var astuce = document.createElement("button");
        astuce.type = "button";
        astuce.className = "console-hint";
        astuce.innerHTML = "Psst… appuie sur <kbd>/</kbd>";
        astuce.addEventListener("click", ouvrirConsole);
        copy.insertAdjacentElement("beforebegin", astuce);
    }

    /* ---------- Déclencheurs des succès ---------- */
    if (page === "index") debloquer("accueil", true);
    if (page === "competences") debloquer("parcours", true);
    if (page === "projets") debloquer("projets", true);
    if (page === "contact") debloquer("contact", true);
    if (page === "carte") debloquer("carte", true);

    /* L'arène 3D (carte.js) débloque ses propres succès avec cette fonction */
    window.queteDebloquer = debloquer;

    document.addEventListener("click", function (e) {
        var a = e.target.closest("a, button");
        if (!a) return;
        if (a.matches("[data-lightbox]")) debloquer("capture");
        if (a.matches("button[data-filter]")) debloquer("filtre");
        if (a.matches('a[href$="Lucas_HURTREL.pdf"]')) debloquer("cv");
        if (a.matches('a[href^="mailto:"], [data-copy]')) debloquer("contact");
    });

    /* Étude de cas lue : la fin d'un article .case est visible */
    if ("IntersectionObserver" in window) {
        var fins = document.querySelectorAll(".case .case-body > .case-block:last-child");
        var obs = new IntersectionObserver(function (entrees) {
            entrees.forEach(function (en) {
                if (en.isIntersecting) { debloquer("etude", true); obs.disconnect(); }
            });
        }, { threshold: 0.5 });
        fins.forEach(function (el) { obs.observe(el); });
    }

    majInterface();
})();
