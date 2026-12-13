/* Lucas Hurtrel — Portfolio : la roue de casino (démo).
   Une roue à 24 cases, toutes de la même taille : ce que l'on voit sur la roue,
   ce sont les vraies chances. Les jetons sont fictifs : aucun argent réel.
   - Le résultat est tiré AVANT l'animation, avec crypto.getRandomValues
     (le générateur aléatoire sûr du navigateur), sans biais.
   - L'animation ne fait que montrer ce résultat : elle ne peut pas le changer.
   - On mise le montant de son choix (ou un raccourci : 10, 50, 100, 250),
     sans jamais dépasser son solde.
   - Le solde, les statistiques et les projets débloqués restent dans le navigateur
     (localStorage) : ils sont partagés entre la page « Roue » et l'arène 3D.
   Utilisation : import { creerRoue } from "./roue.js"; creerRoue(element, { compacte: true }); */

export const DEPART = 1000;               // solde de départ, en jetons
export const MISES = [10, 50, 100, 250];  // raccourcis de mise (on peut aussi taper son montant)
const RAPPEL_PAUSE = 25;                  // un rappel de pause tous les 25 tours

// Les sortes de cases : gain (multiplicateur de la mise), texte sur la roue, couleurs
export const SORTES = {
    x0: { gain: 0, texte: "×0", nom: "Perdu", couleur: "#152131", encre: "#8793a4" },
    x05: { gain: 0.5, texte: "×½", nom: "Moitié de la mise rendue", couleur: "#243a52", encre: "#d3deeb" },
    x1: { gain: 1, texte: "×1", nom: "Mise rendue", couleur: "#2f5068", encre: "#eef4f9" },
    x2: { gain: 2, texte: "×2", nom: "Mise doublée", couleur: "#1d7a74", encre: "#effffd" },
    bonus: { gain: 2, texte: "★", nom: "Bonus : mise doublée et un projet débloqué", couleur: "#4fd1c5", encre: "#0b1119" },
    x3: { gain: 3, texte: "×3", nom: "Mise triplée", couleur: "#8a6a32", encre: "#fff3d6" },
    x10: { gain: 10, texte: "×10", nom: "Jackpot : mise × 10", couleur: "#e2b867", encre: "#1b1306" }
};

// L'ordre des 24 cases, dans le sens des aiguilles d'une montre en partant du haut.
// Les ×0 alternent avec les autres pour que la roue reste lisible.
export const CASES = [
    "x10", "x0", "x05", "x0", "x1", "x0", "x2", "x0", "x05", "x0", "x1", "x0",
    "bonus", "x0", "x05", "x0", "x1", "x0", "x3", "x0", "x05", "x0", "x1", "x0"
];
const ANGLE = 360 / CASES.length; // 15° par case

// Les projets que la case bonus fait découvrir
const PROJETS = [
    { id: "reptrack", titre: "RepTrack", texte: "Une API Java Spring Boot et son appli React Native pour suivre mes séances de sport.", href: "projets.html#reptrack" },
    { id: "stage", titre: "Stage chez Sofop Taliaplast", texte: "Des outils internes pour un industriel : tableau de bord, recherche dans le catalogue et PDF automatiques.", href: "projets.html#stage" },
    { id: "alizon", titre: "Alizon", texte: "Une marketplace complète, maquettée sur Figma et développée à sept en sprints agiles.", href: "projets.html#alizon" },
    { id: "traineau", titre: "Build A Sled", texte: "Un jeu Roblox publié : on construit son traîneau, puis on dévale plus de 13 km de pente.", href: "projets.html#traineau" },
    { id: "microwave", titre: "Microwave Anything!", texte: "Un jeu Roblox à multiplicateur : il faut appuyer sur STOP avant que le four n'explose.", href: "projets.html#microwave" },
    { id: "but", titre: "Projets de BUT", texte: "Six projets, un par compétence, de mon Snake en C jusqu'à un site sur les JO.", href: "projets.html#titre-but" }
];

/* ---------- Les chances, calculées à partir de la roue elle-même ---------- */
export function tableDesChances() {
    const lignes = Object.entries(SORTES).map(([cle, sorte]) => {
        const cases = CASES.filter((c) => c === cle).length;
        return { cle, ...sorte, cases, chance: cases / CASES.length };
    });
    // Taux de retour : en moyenne, ce que la roue rend pour 1 jeton misé
    const retour = lignes.reduce((total, l) => total + l.chance * l.gain, 0);
    return { lignes, retour };
}

/* ---------- Le tirage ---------- */
// Un nombre entier au hasard entre 0 et n - 1, avec le générateur sûr du navigateur.
// On rejette les valeurs du dernier « paquet » incomplet : sinon les premières cases
// sortiraient un tout petit peu plus souvent (le biais du modulo).
function entierAuHasard(n) {
    const limite = Math.floor(2 ** 32 / n) * n;
    const valeur = new Uint32Array(1);
    do { crypto.getRandomValues(valeur); } while (valeur[0] >= limite);
    return valeur[0] % n;
}

/* ---------- La sauvegarde (dans le navigateur) ---------- */
const CLE = "lh-roue-v1";
function etatNeuf() {
    return { solde: DEPART, mise: 50, tours: 0, mise_totale: 0, gains: 0, historique: [], projets: [] };
}
function lireEtat() {
    try {
        const lu = JSON.parse(localStorage.getItem(CLE));
        if (lu && Number.isFinite(lu.solde)) return { ...etatNeuf(), ...lu };
    } catch (e) { /* sauvegarde illisible : on repart de zéro */ }
    return etatNeuf();
}
function sauver(etat) {
    try { localStorage.setItem(CLE, JSON.stringify(etat)); } catch (e) { /* navigation privée */ }
}

const nombre = new Intl.NumberFormat("fr-FR");
let numero = 0; // pour donner des id uniques au champ de mise et à son aide
const pourcent = new Intl.NumberFormat("fr-FR", { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const formaterPourcent = (x) => pourcent.format(x);

/* ---------- Le dessin de la roue (SVG) ---------- */
const NS = "http://www.w3.org/2000/svg";
// Un point sur la roue : angle compté en degrés depuis le haut, dans le sens des aiguilles d'une montre
function point(angle, rayon) {
    const a = angle * Math.PI / 180;
    return [Math.sin(a) * rayon, -Math.cos(a) * rayon].map((v) => v.toFixed(2)).join(" ");
}

function dessinerRoue() {
    const R = 100;
    let parts = "", textes = "", ampoules = "";
    CASES.forEach((cle, i) => {
        const s = SORTES[cle], a0 = i * ANGLE, a1 = a0 + ANGLE;
        parts += '<path d="M0 0 L' + point(a0, R) + " A" + R + " " + R + " 0 0 1 " + point(a1, R) + ' Z" fill="' + s.couleur + '"/>';
        // Le texte se lit le long du rayon, du centre vers le bord (comme sur une vraie roue, il tourne avec elle)
        textes += '<text transform="rotate(' + (a0 + ANGLE / 2) + ') translate(0 -70) rotate(-90)" fill="' + s.encre + '">' + s.texte + "</text>";
        ampoules += '<circle class="roue-ampoule" cx="' + point(a0, 107).split(" ")[0] + '" cy="' + point(a0, 107).split(" ")[1] + '" r="3.2"/>';
    });
    return (
        '<svg class="roue-svg" viewBox="-120 -122 240 242" aria-hidden="true">' +
        '<defs><radialGradient id="roue-moyeu" cx="35%" cy="30%"><stop offset="0" stop-color="#f6e3ad"/><stop offset=".55" stop-color="#d6ad60"/><stop offset="1" stop-color="#7d5c27"/></radialGradient></defs>' +
        '<circle r="113" fill="#0b1119" stroke="#8a6a32" stroke-width="2"/>' +
        '<g class="roue-ampoules">' + ampoules + "</g>" +
        '<g class="roue-disque" data-disque>' + parts +
        '<g class="roue-traits" stroke="rgba(214,173,96,.55)" stroke-width="1">' +
        CASES.map((c, i) => '<line x1="0" y1="0" x2="' + point(i * ANGLE, R).split(" ")[0] + '" y2="' + point(i * ANGLE, R).split(" ")[1] + '"/>').join("") + "</g>" +
        '<g class="roue-textes">' + textes + "</g></g>" +
        '<circle r="100" fill="none" stroke="#d6ad60" stroke-width="4"/>' +
        '<circle r="19" fill="url(#roue-moyeu)" stroke="#1b1306" stroke-width="2"/>' +
        '<text class="roue-moyeu-texte" y="1">LH</text>' +
        '<g class="roue-fleche" data-fleche><path d="M-10 -121 L10 -121 L0 -95 Z" fill="#f3dfa6" stroke="#1b1306" stroke-width="2" stroke-linejoin="round"/></g>' +
        "</svg>"
    );
}

/* ---------- Le jeu ---------- */
export function creerRoue(racine, options = {}) {
    const compacte = Boolean(options.compacte);
    let etat = lireEtat();
    let enCours = false;
    let angle = 0;       // rotation actuelle de la roue, en degrés
    let fleche = 0;      // petit battement de la flèche quand une case passe dessous
    let casePrecedente = -1;
    let erreurMise = ""; // message quand le montant tapé n'est pas valable (vide si tout va bien)
    const id = "roue-" + (++numero);

    racine.innerHTML =
        '<div class="roue-jeu' + (compacte ? " is-compacte" : "") + '">' +
        '<div class="roue-scene"><div class="roue-cadre">' + dessinerRoue() + "</div></div>" +
        '<div class="roue-commandes card">' +
        '<p class="roue-solde"><span class="roue-etiquette">Solde</span><strong data-solde></strong><span class="roue-unite">jetons fictifs</span></p>' +
        '<fieldset class="roue-mises"><legend class="roue-etiquette">Mise</legend><div class="roue-mises-liste">' +
        MISES.map((m) => '<button type="button" class="roue-mise" data-mise="' + m + '" aria-pressed="false">' + m + "</button>").join("") +
        "</div>" +
        // Le montant libre : on tape la mise de son choix, jamais plus que son solde
        '<div class="roue-mise-libre"><label for="' + id + '-montant">Montant libre</label>' +
        '<input id="' + id + '-montant" type="number" inputmode="numeric" min="1" step="1" data-saisie aria-describedby="' + id + '-aide">' +
        '<span class="roue-unite">jetons</span></div>' +
        '<p class="roue-aide" id="' + id + '-aide" data-aide-mise aria-live="polite"></p>' +
        "</fieldset>" +
        '<button type="button" class="btn btn-primary roue-lancer" data-lancer></button>' +
        '<p class="roue-resultat" data-resultat aria-live="polite">Choisis ta mise, puis lance la roue.</p>' +
        '<div class="roue-projet" data-projet hidden></div>' +
        '<p class="roue-pause" data-pause hidden></p>' +
        '<div class="roue-historique"><span class="roue-etiquette">Derniers tours</span><ol data-historique></ol></div>' +
        (compacte ? "" :
            '<dl class="roue-stats">' +
            '<div><dt>Tours joués</dt><dd data-tours></dd></div>' +
            '<div><dt>Jetons misés</dt><dd data-mises></dd></div>' +
            '<div><dt>Jetons rendus</dt><dd data-gains></dd></div>' +
            '<div><dt>Retour observé</dt><dd data-retour></dd></div>' +
            "</dl>") +
        '<div class="roue-pied"><span>Projets débloqués : <strong data-projets></strong></span>' +
        '<button type="button" class="roue-reset" data-reset>Recommencer à ' + nombre.format(DEPART) + "</button></div>" +
        "</div></div>";

    const $ = (sel) => racine.querySelector(sel);
    const ui = {
        disque: $("[data-disque]"), fleche: $("[data-fleche]"), jeu: $(".roue-jeu"),
        solde: $("[data-solde]"), lancer: $("[data-lancer]"), resultat: $("[data-resultat]"),
        projet: $("[data-projet]"), pause: $("[data-pause]"), historique: $("[data-historique]"),
        tours: $("[data-tours]"), mises: $("[data-mises]"), gains: $("[data-gains]"), retour: $("[data-retour]"),
        projets: $("[data-projets]"), reset: $("[data-reset]"), boutonsMise: [...racine.querySelectorAll("[data-mise]")],
        saisie: $("[data-saisie]"), aide: $("[data-aide-mise]")
    };

    function afficher() {
        ui.solde.textContent = nombre.format(etat.solde);
        const ruine = etat.solde < 1;
        // Si le solde a baissé sous la mise choisie, la mise descend au niveau du solde
        if (!ruine && etat.mise > etat.solde) etat.mise = Math.floor(etat.solde);
        ui.boutonsMise.forEach((b) => {
            const m = Number(b.dataset.mise);
            b.setAttribute("aria-pressed", String(!erreurMise && m === etat.mise));
            b.disabled = enCours || m > etat.solde;
        });
        // Le champ affiche la mise choisie, sauf pendant qu'on tape dedans (le curseur ne doit pas sauter)
        if (!erreurMise && document.activeElement !== ui.saisie) ui.saisie.value = etat.mise;
        ui.saisie.max = Math.max(1, Math.floor(etat.solde));
        ui.saisie.readOnly = enCours; // readOnly plutôt que disabled : le focus clavier reste dans le champ
        ui.saisie.disabled = ruine;
        ui.saisie.setAttribute("aria-invalid", String(Boolean(erreurMise)));
        ui.aide.textContent = erreurMise || "Tape le montant de ton choix, jamais plus que ton solde.";
        ui.aide.classList.toggle("is-erreur", Boolean(erreurMise));
        // Pendant un tour, le bouton est seulement marqué « inactif » (aria-disabled) : un vrai disabled
        // ferait perdre le focus clavier, qui retomberait en haut de la page
        ui.lancer.disabled = ruine;
        ui.lancer.setAttribute("aria-disabled", String(enCours || ruine || Boolean(erreurMise)));
        ui.lancer.textContent = ruine ? "Plus assez de jetons" : enCours ? "La roue tourne…"
            : erreurMise ? "Choisis une mise valable" : "Tourner la roue · " + nombre.format(etat.mise) + " jetons";
        ui.reset.classList.toggle("is-important", ruine);
        ui.historique.innerHTML = etat.historique.map((cle) => {
            const s = SORTES[cle];
            return '<li style="--fond:' + s.couleur + ";--encre:" + s.encre + '" title="' + s.nom + '">' + s.texte + "</li>";
        }).join("") || '<li class="roue-vide">Aucun tour pour l\'instant</li>';
        if (ui.tours) {
            ui.tours.textContent = nombre.format(etat.tours);
            ui.mises.textContent = nombre.format(etat.mise_totale);
            ui.gains.textContent = nombre.format(etat.gains);
            ui.retour.textContent = etat.mise_totale ? formaterPourcent(etat.gains / etat.mise_totale) : "—";
        }
        ui.projets.textContent = etat.projets.length + " / " + PROJETS.length;
    }

    function tourner(degres) {
        angle = degres;
        ui.disque.setAttribute("transform", "rotate(" + angle.toFixed(2) + ")");
        // La case sous la flèche (en haut) : quand elle change, la flèche bat
        const sous = Math.floor((((-angle) % 360 + 360) % 360) / ANGLE);
        if (sous !== casePrecedente) {
            if (casePrecedente !== -1) fleche = -16;
            casePrecedente = sous;
        }
    }

    function debloquerProjet() {
        const restants = PROJETS.filter((p) => !etat.projets.includes(p.id));
        const choix = (restants.length ? restants : PROJETS)[entierAuHasard(restants.length || PROJETS.length)];
        if (!etat.projets.includes(choix.id)) etat.projets.push(choix.id);
        ui.projet.innerHTML =
            '<span class="roue-etiquette">Projet débloqué</span>' +
            "<strong>" + choix.titre + "</strong><p>" + choix.texte + "</p>" +
            '<a class="link-arrow" href="' + choix.href + '">Voir le projet <span class="arrow" aria-hidden="true">→</span></a>';
        ui.projet.hidden = false;
        return choix;
    }

    function messageResultat(cle, mise, rendu) {
        const s = SORTES[cle];
        if (cle === "x0") return "Perdu : la roue s'arrête sur ×0, ta mise de " + nombre.format(mise) + " jetons est perdue.";
        if (cle === "x05") return "×½ : on te rend " + nombre.format(rendu) + " jetons sur " + nombre.format(mise) + ".";
        if (cle === "x1") return "×1 : ta mise de " + nombre.format(mise) + " jetons t'est rendue.";
        if (cle === "bonus") return "Bonus ! Ta mise est doublée (" + nombre.format(rendu) + " jetons) et un projet est débloqué.";
        if (cle === "x10") return "Jackpot ×10 : tu remportes " + nombre.format(rendu) + " jetons !";
        return s.texte + " : tu remportes " + nombre.format(rendu) + " jetons.";
    }

    function lancer() {
        if (enCours || erreurMise || etat.mise < 1 || etat.solde < etat.mise) return;
        const mise = etat.mise;
        // 1. On retire la mise et on tire le résultat, AVANT toute animation
        etat.solde -= mise;
        etat.tours += 1;
        etat.mise_totale += mise;
        const indice = entierAuHasard(CASES.length);
        const cle = CASES[indice];
        sauver(etat);

        enCours = true;
        ui.jeu.classList.add("is-en-cours");
        ui.projet.hidden = true;
        ui.pause.hidden = true;
        ui.resultat.textContent = "La roue tourne…";
        afficher();

        // 2. L'animation : la roue fait plusieurs tours et s'arrête sur la case tirée.
        // Le petit décalage dans la case n'est que visuel (Math.random suffit ici).
        const reduire = matchMedia("(prefers-reduced-motion: reduce)").matches;
        const duree = reduire ? 600 : 5200;
        const decalage = (Math.random() - 0.5) * ANGLE * 0.7;
        const viseFinal = -(indice * ANGLE + ANGLE / 2 + decalage);
        const reste = (((viseFinal - angle) % 360) + 360) % 360;
        const depart = angle, trajet = reste + 360 * (reduire ? 1 : 5 + Math.floor(Math.random() * 2));
        racine.dispatchEvent(new CustomEvent("roue:tour", { bubbles: true, detail: { duree } }));

        const t0 = performance.now();
        function image(maintenant) {
            const t = Math.min(1, (maintenant - t0) / duree);
            const freinage = 1 - Math.pow(1 - t, 4); // démarre vite, freine longuement
            tourner(depart + trajet * freinage);
            fleche *= 0.82;
            ui.fleche.setAttribute("transform", "rotate(" + fleche.toFixed(2) + " 0 -121)");
            if (t < 1) requestAnimationFrame(image);
            else finir(cle, mise);
        }
        requestAnimationFrame(image);
    }

    // 3. On applique le résultat tiré au début
    function finir(cle, mise) {
        // Les jetons sont entiers : la moitié d'une mise impaire est arrondie au jeton inférieur
        const rendu = Math.floor(mise * SORTES[cle].gain);
        etat.solde += rendu;
        etat.gains += rendu;
        etat.historique = [cle, ...etat.historique].slice(0, compacte ? 8 : 12);
        if (cle === "bonus") debloquerProjet();
        sauver(etat);
        enCours = false;
        ui.jeu.classList.remove("is-en-cours");
        ui.jeu.classList.toggle("is-gagne", rendu > mise);
        ui.resultat.textContent = messageResultat(cle, mise, rendu) + " Solde : " + nombre.format(etat.solde) + " jetons.";
        if (etat.tours % RAPPEL_PAUSE === 0) {
            ui.pause.textContent = "Tu as fait " + etat.tours + " tours. Sur un vrai site de jeu, c'est le moment de faire une pause.";
            ui.pause.hidden = false;
        }
        afficher();
        racine.dispatchEvent(new CustomEvent("roue:resultat", { bubbles: true, detail: { cle, mise, rendu } }));
    }

    ui.boutonsMise.forEach((b) => b.addEventListener("click", () => {
        if (enCours) return;
        etat.mise = Number(b.dataset.mise);
        erreurMise = "";
        ui.saisie.value = etat.mise;
        sauver(etat);
        afficher();
    }));
    // Le montant tapé devient la mise s'il est valable : un nombre entier, au moins 1, au plus le solde
    ui.saisie.addEventListener("input", () => {
        if (enCours) return;
        const texte = ui.saisie.value.trim();
        const montant = Number(texte);
        if (texte === "" || !Number.isInteger(montant) || montant < 1) {
            erreurMise = "Entre un nombre entier de jetons, au moins 1.";
        } else if (montant > etat.solde) {
            erreurMise = "Tu n'as que " + nombre.format(etat.solde) + " jetons : ta mise ne peut pas dépasser ton solde.";
        } else {
            erreurMise = "";
            etat.mise = montant;
            sauver(etat);
        }
        afficher();
    });
    // Entrée dans le champ lance la roue
    ui.saisie.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            lancer();
        }
    });
    ui.lancer.addEventListener("click", lancer);
    ui.reset.addEventListener("click", () => {
        if (enCours) return;
        // On garde les projets débloqués ; les jetons, la mise (50) et les statistiques repartent de zéro
        etat = { ...etatNeuf(), projets: etat.projets };
        erreurMise = "";
        ui.saisie.value = etat.mise;
        sauver(etat);
        ui.projet.hidden = true;
        ui.pause.hidden = true;
        ui.jeu.classList.remove("is-gagne");
        ui.resultat.textContent = "Nouveau départ : " + nombre.format(DEPART) + " jetons.";
        afficher();
    });
    // Si la roue est ouverte dans un autre onglet, on garde le même solde partout
    window.addEventListener("storage", (e) => {
        if (e.key === CLE && !enCours) { etat = lireEtat(); afficher(); }
    });

    tourner(-(ANGLE / 2)); // au départ, la case ×10 est sous la flèche
    afficher();
    return { relire() { if (!enCours) { etat = lireEtat(); afficher(); } } };
}
