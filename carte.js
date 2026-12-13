/* Lucas Hurtrel — Portfolio : l'arène en 3D.
   Une petite carte de jeu d'arène en équipe (MOBA) où chaque bâtiment représente un projet :
   deux bases et leur cristal, trois voies, une rivière et la jungle entre les voies.
   Tout le décor est inventé pour ce portfolio : rien n'est repris d'un jeu existant.
   - Three.js dessine la scène ; tout le texte reste en HTML (liste et fiche),
     donc lisible, accessible et utilisable même si la 3D ne s'affiche pas.
   - Glisser : tourner autour de l'arène. Molette ou pincer : zoomer.
   - Clic sur un bâtiment : le personnage y va par les chemins et la fiche du projet s'ouvre.
   - Clic sur le sol : le personnage s'y déplace.
   Couleurs : turquoise = on peut cliquer, or = lieu déjà trouvé. */
import * as THREE from "./vendor/three.min.js";

/* ==========================================================================
   1. Contenu : les lieux de l'arène (un lieu = un projet ou une page)
   ========================================================================== */
const LIEUX = [
    {
        id: "reptrack",
        nom: "La tourelle du milieu",
        titre: "RepTrack",
        sous: "Projet personnel, 2026",
        texte: "Une API REST en Java Spring Boot et une appli React Native pour noter mes séances de callisthénie : records, régularité, minuteur de repos. Sécurisée par JWT et vérifiée par 50 tests automatiques.",
        chips: ["Java", "Spring Boot", "PostgreSQL", "React Native", "TypeScript"],
        liens: [
            { texte: "Lire l'étude de cas", href: "projets.html#reptrack" },
            { texte: "Code sur GitHub", href: "https://github.com/Hlulucas/reptrack", externe: true }
        ]
    },
    {
        id: "stage",
        nom: "La tourelle du bas",
        titre: "Stage chez Sofop Taliaplast",
        sous: "Stage de développeur, 12 semaines, 2026",
        texte: "Des outils internes pour un industriel : un tableau de bord qui centralise les outils métiers et un moteur de recherche pour le catalogue produits, avec exports et documents PDF générés automatiquement.",
        chips: ["PHP", "MySQL", "JavaScript", "TCPDF"],
        liens: [{ texte: "Lire l'étude de cas", href: "projets.html#stage" }]
    },
    {
        id: "alizon",
        nom: "La tourelle du haut",
        titre: "Alizon",
        sous: "Projet de groupe, SAE 3 et 4 du BUT",
        texte: "Une marketplace complète qui met en relation vendeurs et clients, conçue et développée à sept : catalogue, panier, suivi de commande, espace vendeur et avis.",
        chips: ["PHP", "PostgreSQL", "C", "SCSS"],
        liens: [{ texte: "Lire l'étude de cas", href: "projets.html#alizon" }]
    },
    {
        id: "traineau",
        nom: "La fosse de givre",
        titre: "Build A Sled",
        sous: "Jeu Roblox publié, novembre 2026",
        texte: "Un jeu de Noël où l'on construit son traîneau pièce par pièce, puis on le lance sur une descente de plus de 13 km à travers 15 zones.",
        chips: ["Luau", "Roblox Studio"],
        liens: [
            { texte: "Lire l'étude de cas", href: "projets.html#traineau" },
            { texte: "Jouer sur Roblox", href: "https://www.roblox.com/games/134286077013031", externe: true }
        ]
    },
    {
        id: "microwave",
        nom: "La fosse de magma",
        titre: "Microwave Anything!",
        sous: "Jeu Roblox multijoueur, en développement",
        texte: "On met des objets absurdes au micro-ondes : le multiplicateur grimpe pendant la cuisson, mais le four peut exploser à tout moment. Il faut appuyer sur STOP avant le BOUM.",
        chips: ["Luau", "Roblox Studio"],
        liens: [{ texte: "Lire l'étude de cas", href: "projets.html#microwave" }]
    },
    {
        id: "but",
        nom: "Le camp du serpent",
        titre: "Projets de BUT",
        sous: "BUT Informatique, IUT de Lannion, 2024 – 2026",
        texte: "Six projets, un par compétence : un Snake en C dans le terminal puis sa version autonome, des scripts Bash avec Docker, une base de données, un site sur les JO et un team building.",
        chips: ["C", "Bash", "SQL", "HTML / CSS"],
        liens: [{ texte: "Voir les six projets", href: "projets.html#titre-but" }]
    },
    {
        id: "parcours",
        nom: "La base alliée",
        titre: "Mon parcours",
        sous: "Formations et expériences",
        texte: "En 2e année de BTS SIO option SLAM au lycée Carcouët, après deux ans de BUT Informatique à Lannion et un stage de développeur web de 12 semaines.",
        chips: ["BTS SIO SLAM", "BUT Informatique"],
        liens: [{ texte: "Voir mon parcours", href: "competences.html" }]
    },
    {
        id: "contact",
        nom: "Le cristal adverse",
        titre: "Me contacter",
        sous: "Ouvert aux propositions",
        texte: "Je cherche à rejoindre une équipe de développement pour continuer à progresser, en Java / Spring Boot, en web ou en mobile. Si mon profil vous intéresse, écrivez-moi.",
        chips: [],
        liens: [
            { texte: "M'écrire", href: "mailto:lucas.seb.hurtrel@gmail.com" },
            { texte: "LinkedIn", href: "https://www.linkedin.com/in/lucas-hurtrel-1b554b358/", externe: true },
            { texte: "Page contact", href: "contact.html" }
        ]
    }
];

/* Dimensions de l'arène (1 unité ≈ 1 mètre) */
const DEMI = 7.4;           // demi-côté du plateau carré
const PAN = 1.7;            // longueur des coins coupés
const VOIE = 5.6;           // les voies du haut et du bas longent les bords à cette distance du centre
const LARGEUR_VOIE = 1.3;
const LARGEUR_RIVIERE = 2.1;
const TURQUOISE = new THREE.Color("#4fd1c5");
const OR = new THREE.Color("#d6ad60");

const reduireMouvements = matchMedia("(prefers-reduced-motion: reduce)").matches;
const tactile = matchMedia("(pointer: coarse)").matches;

/* ==========================================================================
   2. Interface HTML : liste des lieux, fiche, progression
   ========================================================================== */
const ui = {
    liste: document.querySelector("[data-liste]"),
    compteur: document.querySelector("[data-compteur]"),
    lieux: document.querySelector(".carte-lieux"),
    panneau: document.querySelector("[data-panneau]"),
    etiquette: document.querySelector("[data-etiquette]"),
    aide: document.querySelector("[data-aide]"),
    chargement: document.querySelector("[data-chargement]"),
    erreur: document.querySelector("[data-erreur]")
};

/* Lieux déjà trouvés, gardés dans le navigateur du visiteur */
const CLE = "lh-carte-v1";
let trouves = [];
try { trouves = JSON.parse(localStorage.getItem(CLE)) || []; } catch (e) { trouves = []; }

let selection = null;   // id du lieu ouvert
let survol = null;      // id du lieu sous la souris

// Petit écran : la liste est repliée par défaut (elle prendrait trop de place)
if (matchMedia("(max-width: 760px)").matches) ui.lieux.open = false;
if (tactile) ui.aide.textContent = "Glisse pour tourner autour de l'arène. Touche un bâtiment pour ouvrir son projet.";

function echapper(texte) {
    return texte.replace(/&/g, "&amp;").replace(/</g, "&lt;");
}

function remplirListe() {
    ui.liste.innerHTML = LIEUX.map((l) =>
        '<li><button type="button" data-lieu="' + l.id + '"' +
        (trouves.includes(l.id) ? ' class="is-trouve"' : "") +
        (selection === l.id ? ' aria-current="true"' : "") + ">" +
        '<span class="carte-pastille" aria-hidden="true"></span>' +
        '<span class="carte-liste-texte"><strong>' + echapper(l.titre) + "</strong>" +
        "<span>" + echapper(l.nom) + "</span></span></button></li>"
    ).join("");
    ui.compteur.textContent = trouves.length + " sur " + LIEUX.length + " trouvés";
}

function remplirPanneau(lieu) {
    const p = ui.panneau;
    p.querySelector("[data-lieu-nom]").textContent = lieu.nom;
    p.querySelector("[data-titre]").textContent = lieu.titre;
    p.querySelector("[data-sous]").textContent = lieu.sous;
    p.querySelector("[data-texte]").textContent = lieu.texte;
    const chips = p.querySelector("[data-chips]");
    chips.innerHTML = lieu.chips.map((c) => '<li class="chip">' + echapper(c) + "</li>").join("");
    chips.hidden = lieu.chips.length === 0;
    p.querySelector("[data-liens]").innerHTML = lieu.liens.map((l, i) =>
        '<a class="btn btn-sm ' + (i === 0 ? "btn-primary" : "btn-ghost") + '" href="' + l.href + '"' +
        (l.externe ? ' target="_blank" rel="noopener"' : "") + ">" + echapper(l.texte) +
        (l.externe ? ' <span aria-hidden="true">↗</span>' : "") + "</a>"
    ).join("");
}

function marquerTrouve(id) {
    if (trouves.includes(id)) return;
    trouves.push(id);
    try { localStorage.setItem(CLE, JSON.stringify(trouves)); } catch (e) { /* navigation privée */ }
    if (trouves.length === LIEUX.length) {
        feuDArtifice();
        // Succès du journal de quête (quete.js), s'il est chargé
        if (window.queteDebloquer) window.queteDebloquer("collection");
    }
}

/* Ouvre la fiche d'un lieu : depuis la scène, la liste ou les boutons précédent / suivant */
function ouvrirLieu(id, options = {}) {
    const lieu = LIEUX.find((l) => l.id === id);
    if (!lieu) return;
    selection = id;
    marquerTrouve(id);
    remplirPanneau(lieu);
    remplirListe();
    ui.panneau.hidden = false;
    ui.panneau.classList.remove("is-ouvert");
    void ui.panneau.offsetWidth; // relance l'animation d'ouverture
    ui.panneau.classList.add("is-ouvert");
    if (options.focus !== false) ui.panneau.querySelector("[data-titre]").focus({ preventScroll: true });
    if (scene3d) scene3d.allerAuLieu(id);
    masquerAide();
}

function fermerLieu() {
    if (!selection) return;
    const ancien = selection;
    const focusDansFiche = ui.panneau.contains(document.activeElement);
    selection = null;
    ui.panneau.hidden = true;
    remplirListe();
    if (scene3d) scene3d.recentrer();
    // Rend le focus au bouton de la liste pour ne pas perdre le visiteur au clavier
    const bouton = ui.liste.querySelector('[data-lieu="' + ancien + '"]');
    if (bouton && ui.lieux.open && focusDansFiche) bouton.focus();
}

function lieuVoisin(sens) {
    const i = LIEUX.findIndex((l) => l.id === selection);
    return LIEUX[(i + sens + LIEUX.length) % LIEUX.length].id;
}

function masquerAide() {
    ui.aide.classList.add("is-masque");
}

ui.liste.addEventListener("click", (e) => {
    const b = e.target.closest("[data-lieu]");
    if (b) ouvrirLieu(b.dataset.lieu);
});
// Survoler un lieu dans la liste le met en valeur dans la scène
ui.liste.addEventListener("pointerover", (e) => {
    const b = e.target.closest("[data-lieu]");
    survol = b ? b.dataset.lieu : null;
});
ui.liste.addEventListener("pointerleave", () => { survol = null; });
ui.liste.addEventListener("focusin", (e) => {
    const b = e.target.closest("[data-lieu]");
    if (b) survol = b.dataset.lieu;
});
ui.liste.addEventListener("focusout", () => { survol = null; });

ui.panneau.addEventListener("click", (e) => {
    if (e.target.closest("[data-fermer]")) fermerLieu();
    if (e.target.closest("[data-precedent]")) ouvrirLieu(lieuVoisin(-1));
    if (e.target.closest("[data-suivant]")) ouvrirLieu(lieuVoisin(1));
});

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && selection && !document.querySelector("dialog[open]")) fermerLieu();
});

remplirListe();
setTimeout(masquerAide, 14000); // l'aide s'efface d'elle-même au bout d'un moment


/* ==========================================================================
   3. La scène 3D
   ========================================================================== */
let scene3d = null;

try {
    scene3d = creerScene();
} catch (erreur) {
    // Pas de WebGL (vieil appareil, carte graphique désactivée…) : on garde l'interface HTML
    console.warn("Arène 3D indisponible :", erreur);
    ui.chargement.hidden = true;
    ui.erreur.hidden = false;
    ui.aide.hidden = true;
}

function creerScene() {
    const canvas = document.getElementById("scene");
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, tactile ? 1.5 : 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog("#0b1119", 30, 70);

    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 200);

    // Fonctions appelées à chaque image (sbires, orbes, magma…)
    const animations = [];
    const decor = (f) => { if (!reduireMouvements) animations.push(f); };

    /* ---------- Outils de construction ---------- */
    // Générateur pseudo-aléatoire avec graine : l'arène est la même à chaque visite
    function aleatoire(graine) {
        return function () {
            graine = (graine + 0x6d2b79f5) | 0;
            let t = Math.imul(graine ^ (graine >>> 15), 1 | graine);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }
    const hasard = aleatoire(2026);

    // Un matériau par couleur, partagé entre les objets (moins de mémoire)
    const materiaux = new Map();
    function mat(couleur, options = {}) {
        const cle = couleur + JSON.stringify(options);
        if (!materiaux.has(cle)) {
            materiaux.set(cle, new THREE.MeshStandardMaterial(Object.assign({ color: couleur, flatShading: true, roughness: 0.85 }, options)));
        }
        return materiaux.get(cle);
    }
    const dore = () => mat("#c99a4a", { metalness: 0.55, roughness: 0.35 });
    function maille(geometrie, materiau, x = 0, y = 0, z = 0) {
        const m = new THREE.Mesh(geometrie, materiau);
        m.position.set(x, y, z);
        m.castShadow = true;
        m.receiveShadow = true;
        return m;
    }
    const boite = (l, h, p, couleur, x, y, z) => maille(new THREE.BoxGeometry(l, h, p), mat(couleur), x, y, z);
    const cylindre = (r, h, couleur, x, y, z, segments = 8) => maille(new THREE.CylinderGeometry(r, r, h, segments), mat(couleur), x, y, z);
    // Matériau qui brille : cristaux, orbes, lave
    const lumineux = (couleur, lueur, intensite) => new THREE.MeshStandardMaterial({ color: couleur, emissive: lueur, emissiveIntensity: intensite, flatShading: true, roughness: 0.3 });

    // Plaque bleu nuit gravée d'or, avec le texte dessiné dans un canvas
    function plaque(texte, largeur, hauteur) {
        const c = document.createElement("canvas");
        c.width = 512;
        c.height = Math.round(512 * hauteur / largeur);
        const ctx = c.getContext("2d");
        const dessiner = () => {
            ctx.fillStyle = "#13233a";
            ctx.fillRect(0, 0, c.width, c.height);
            ctx.strokeStyle = "#e8c47c";
            ctx.lineWidth = 6;
            ctx.strokeRect(12, 12, c.width - 24, c.height - 24);
            // Le texte rétrécit s'il est trop long pour la plaque
            let taille = c.height * 0.48;
            ctx.font = "700 " + taille + 'px "Cinzel", Georgia, serif';
            const largeurTexte = ctx.measureText(texte).width;
            if (largeurTexte > c.width * 0.8) taille *= c.width * 0.8 / largeurTexte;
            ctx.font = "700 " + taille + 'px "Cinzel", Georgia, serif';
            ctx.fillStyle = "#e8c47c";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(texte, c.width / 2, c.height / 2 + 3);
        };
        dessiner();
        const texture = new THREE.CanvasTexture(c);
        texture.colorSpace = THREE.SRGBColorSpace;
        // La police du site arrive peut-être après : on redessine le texte une fois chargée
        document.fonts.load('700 40px "Cinzel"').then(() => { dessiner(); texture.needsUpdate = true; });
        const face = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.6 });
        return maille(new THREE.BoxGeometry(largeur, hauteur, 0.04), [dore(), dore(), dore(), dore(), face, face]);
    }

    // Distance du centre au bord du plateau dans une direction (un carré aux coins coupés)
    function rayonForme(angle) {
        const c = Math.abs(Math.cos(angle)), s = Math.abs(Math.sin(angle));
        return Math.min(DEMI / c, DEMI / s, (2 * DEMI - PAN) / (c + s));
    }
    // Distance d'un point à un segment (pour garder les chemins dégagés)
    function distanceSegment(px, pz, ax, az, bx, bz) {
        const dx = bx - ax, dz = bz - az;
        const t = THREE.MathUtils.clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz), 0, 1);
        return Math.hypot(px - ax - t * dx, pz - az - t * dz);
    }

    /* ---------- Lumières : clair de lune, la magie des cristaux fait le reste ---------- */
    scene.add(new THREE.HemisphereLight("#9fb4d8", "#2a2f3a", 1.1));
    const lune = new THREE.DirectionalLight("#cfdcff", 2.2);
    lune.position.set(-9, 16, 7);
    lune.castShadow = true;
    lune.shadow.mapSize.set(tactile ? 1024 : 2048, tactile ? 1024 : 2048);
    Object.assign(lune.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 45 });
    lune.shadow.bias = -0.0005;
    lune.shadow.normalBias = 0.03;
    scene.add(lune);
    // Reflet doré venu d'en dessous (la grille) : fait ressortir le dessous rocheux
    const reflet = new THREE.DirectionalLight("#d6ad60", 1.4);
    reflet.position.set(2, -10, 3);
    scene.add(reflet);

    /* ==========================================================================
       4. Le plan de l'arène
       La base alliée est en bas à gauche, la base adverse en haut à droite.
       Les voies relient les deux bases ; la rivière les coupe en diagonale.
       ========================================================================== */
    const VOIES = {
        haut: [[-VOIE, VOIE], [-VOIE, -VOIE], [VOIE, -VOIE]],
        milieu: [[-VOIE, VOIE], [VOIE, -VOIE]],
        bas: [[-VOIE, VOIE], [VOIE, VOIE], [VOIE, -VOIE]]
    };
    const BOUT_RIVIERE = (2 * DEMI - PAN) / 2; // la rivière s'arrête sur les coins coupés
    const ECART = 0.9;                          // les tourelles sont posées au bord de leur voie
    const DIAG = Math.SQRT1_2;

    // Où se trouve chaque lieu. rayon : taille de l'anneau ; haut : hauteur du losange.
    // face : sens de la façade (0 = vers la caméra au départ) ; sans face, il regarde son chemin.
    const PLAN = {
        reptrack: { x: -2.2 - ECART * DIAG, z: 2.2 - ECART * DIAG, approche: "milieu1", rayon: 0.8, haut: 3.0, face: 0 },
        stage: { x: 0.6, z: VOIE + ECART, approche: "bas1", rayon: 0.8, haut: 3.0, face: 0 },
        alizon: { x: -VOIE - ECART, z: -0.6, approche: "haut1", rayon: 0.8, haut: 3.0, face: 0 },
        traineau: { x: 3.6, z: 1.8, approche: "givre", rayon: 1.25, haut: 2.1, face: 0 },
        microwave: { x: -3.6, z: -1.8, approche: "magma", rayon: 1.25, haut: 2.1, face: 0 },
        but: { x: 1.2, z: 3.7, approche: "camp", rayon: 1.15, haut: 1.7, face: 0 },
        parcours: { x: -5.4, z: 5.4, approche: "base", rayon: 1.6, haut: 3.2 },
        contact: { x: 5.4, z: -5.4, approche: "ennemi", rayon: 1.6, haut: 3.2 }
    };
    // Les tourelles adverses (décor) : à l'opposé des nôtres
    const TOURS_ADVERSES = ["reptrack", "stage", "alizon"].map((id) => ({ x: -PLAN[id].x, z: -PLAN[id].z, rayon: 0.8 }));

    // Les chemins du personnage : des points reliés entre eux (un graphe)
    const NOEUDS = {
        base: [-4.3, 4.3], ennemi: [4.3, -4.3], centre: [0, 0],
        haut0: [-VOIE, 3], haut1: [-VOIE, -0.6], hautCoin: [-VOIE, -VOIE], haut2: [-0.6, -VOIE],
        bas0: [-3, VOIE], bas1: [0.6, VOIE], basCoin: [VOIE, VOIE], bas2: [VOIE, 0.6],
        milieu1: [-2.2, 2.2], magma: [-2.7, -2.7], givre: [2.7, 2.7], camp: [0.45, 2.85]
    };
    const ARETES = [
        // voie du haut, voie du bas, voie du milieu
        "base-haut0", "haut0-haut1", "haut1-hautCoin", "hautCoin-haut2", "haut2-ennemi",
        "base-bas0", "bas0-bas1", "bas1-basCoin", "basCoin-bas2", "bas2-ennemi",
        "base-milieu1", "milieu1-centre", "centre-ennemi",
        // la rivière et le sentier de la jungle
        "hautCoin-magma", "magma-centre", "centre-givre", "givre-basCoin",
        "camp-centre", "camp-milieu1", "camp-bas1"
    ].map((a) => a.split("-"));

    /* ---------- Le plateau ---------- */
    const arene = new THREE.Group();
    scene.add(arene);

    // Bruit stable selon la position (les sommets en double bougent pareil)
    const bruit = (x, y, z) => {
        const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
        return s - Math.floor(s);
    };
    // On part d'un cylindre et on pousse chaque sommet jusqu'au bord du carré
    function versLaForme(geometrie) {
        const p = geometrie.attributes.position;
        for (let i = 0; i < p.count; i++) {
            const x = p.getX(i), z = p.getZ(i);
            const k = rayonForme(Math.atan2(z, x));
            p.setX(i, x * k);
            p.setZ(i, z * k);
        }
        geometrie.computeVertexNormals();
        return geometrie;
    }

    const SOL = "#2f4b3e";
    const sol = maille(versLaForme(new THREE.CylinderGeometry(1, 0.97, 0.8, 72, 1)), [mat("#3b4350"), mat(SOL), mat(SOL)], 0, -0.4, 0);
    arene.add(sol);
    // Liseré doré tout autour du plateau
    const lisere = new THREE.Mesh(versLaForme(new THREE.CylinderGeometry(1.004, 1.004, 0.1, 72, 1, true)), dore());
    lisere.position.y = -0.06;
    arene.add(lisere);

    // Dessous rocheux en pointe, de plus en plus sombre vers le bas
    const rocher = new THREE.ConeGeometry(1, 6.5, 24, 5);
    const posR = rocher.attributes.position;
    const couleurs = [];
    const haut = new THREE.Color("#5b5f6a"), bas = new THREE.Color("#171a20");
    for (let i = 0; i < posR.count; i++) {
        let x = posR.getX(i), y = posR.getY(i), z = posR.getZ(i);
        const base = y < -3.2; // la base du cône (collée au plateau une fois retournée)
        let k = rayonForme(Math.atan2(z, x)) * 0.96;
        if (!base) {
            k *= 1 + (bruit(x, y, z) - 0.5) * 0.3;
            y += (bruit(z, x, y) - 0.5) * 0.5;
        }
        posR.setXYZ(i, x * k, y, z * k);
        const t = (y + 3.25) / 6.5; // 0 en bas (base), 1 en haut (pointe) avant retournement
        const c = haut.clone().lerp(bas, Math.min(1, t * 1.2));
        couleurs.push(c.r, c.g, c.b);
    }
    rocher.setAttribute("color", new THREE.Float32BufferAttribute(couleurs, 3));
    rocher.computeVertexNormals();
    const dessous = maille(rocher, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }), 0, -0.8 - 3.25, 0);
    dessous.rotation.x = Math.PI;
    dessous.castShadow = false;
    arene.add(dessous);

    // Petits rochers qui flottent autour
    for (let i = 0; i < 6; i++) {
        const a = i * 1.1 + 0.4, r = 11 + hasard() * 2;
        const caillou = maille(new THREE.DodecahedronGeometry(0.35 + hasard() * 0.4, 0), mat("#454a55"), Math.sin(a) * r, -1.5 - hasard() * 3, Math.cos(a) * r);
        caillou.rotation.set(hasard() * 3, hasard() * 3, 0);
        const y0 = caillou.position.y, phase = hasard() * 6;
        decor((dt, t) => { caillou.position.y = y0 + Math.sin(t * 0.6 + phase) * 0.25; caillou.rotation.y += dt * 0.1; });
        scene.add(caillou);
    }

    /* ---------- Voies et rivière ---------- */
    // Une bande plate d'un point à un autre
    function bande(x1, z1, x2, z2, largeur, materiau, y) {
        const longueur = Math.hypot(x2 - x1, z2 - z1);
        const m = maille(new THREE.BoxGeometry(largeur, 0.04, longueur), materiau, (x1 + x2) / 2, y, (z1 + z2) / 2);
        m.rotation.y = Math.atan2(x2 - x1, z2 - z1);
        m.castShadow = false;
        return m;
    }

    const eau = new THREE.MeshStandardMaterial({ color: "#225f7d", emissive: "#0a3049", emissiveIntensity: 0.8, roughness: 0.25, metalness: 0.1, flatShading: true });
    arene.add(bande(-BOUT_RIVIERE, -BOUT_RIVIERE, BOUT_RIVIERE, BOUT_RIVIERE, LARGEUR_RIVIERE, eau, 0.02));
    // La rivière tombe en cascade aux deux bouts du plateau
    const cascade = new THREE.MeshStandardMaterial({ color: "#5fb6d9", emissive: "#1d6f93", emissiveIntensity: 0.6, transparent: true, opacity: 0.55, flatShading: true });
    [1, -1].forEach((sens) => {
        const chute = new THREE.Mesh(new THREE.BoxGeometry(LARGEUR_RIVIERE, 2.6, 0.06), cascade);
        const d = BOUT_RIVIERE + 0.05;
        chute.position.set(sens * d, -1.26, sens * d);
        chute.rotation.y = Math.PI / 4;
        arene.add(chute);
    });

    const terre = mat("#776c58");
    Object.values(VOIES).forEach((voie) => {
        for (let i = 0; i < voie.length - 1; i++) arene.add(bande(...voie[i], ...voie[i + 1], LARGEUR_VOIE, terre, 0.035));
        // Un disque à chaque virage pour arrondir l'angle
        voie.forEach(([x, z]) => arene.add(maille(new THREE.CylinderGeometry(LARGEUR_VOIE / 2, LARGEUR_VOIE / 2, 0.04, 14), terre, x, 0.035, z)));
    });

    // Dalles posées sur les voies (une seule géométrie répétée)
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
    const dalles = [];
    Object.values(VOIES).forEach((voie) => {
        for (let i = 0; i < voie.length - 1; i++) {
            const [x1, z1] = voie[i], [x2, z2] = voie[i + 1];
            const longueur = Math.hypot(x2 - x1, z2 - z1);
            const nx = -(z2 - z1) / longueur, nz = (x2 - x1) / longueur; // direction perpendiculaire à la voie
            for (let d = 0.3; d < longueur; d += 0.42) {
                const t = d / longueur, ecart = (hasard() - 0.5) * 0.8;
                dalles.push([x1 + (x2 - x1) * t + nx * ecart, z1 + (z2 - z1) * t + nz * ecart]);
            }
        }
    });
    const dallesMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.17, 0.2, 0.03, 6), mat("#968b75"), dalles.length);
    dalles.forEach(([x, z], i) => {
        q.setFromEuler(e3.set(0, hasard() * 3, 0));
        const s = 0.7 + hasard() * 0.5;
        dallesMesh.setMatrixAt(i, m4.compose(v3.set(x, 0.06, z), q, s3.set(s, 1, s)));
    });
    dallesMesh.receiveShadow = true;
    arene.add(dallesMesh);

    /* ---------- La jungle : arbres, rochers et touffes, en laissant les chemins libres ---------- */
    const segmentsVoies = [];
    Object.values(VOIES).forEach((v) => { for (let i = 0; i < v.length - 1; i++) segmentsVoies.push([...v[i], ...v[i + 1]]); });
    const segmentsChemins = ARETES.map(([a, b]) => [...NOEUDS[a], ...NOEUDS[b]]);
    const batiments = [...Object.values(PLAN), ...TOURS_ADVERSES];

    function placeLibre(x, z, marge) {
        if (Math.hypot(x, z) > rayonForme(Math.atan2(z, x)) - 0.55) return false;
        if (segmentsVoies.some((s) => distanceSegment(x, z, ...s) < LARGEUR_VOIE / 2 + marge)) return false;
        if (Math.abs(x - z) * DIAG < LARGEUR_RIVIERE / 2 + marge) return false;
        if (segmentsChemins.some((s) => distanceSegment(x, z, ...s) < 0.45 + marge)) return false;
        return !batiments.some((b) => Math.hypot(x - b.x, z - b.z) < b.rayon + 0.3 + marge);
    }
    function pointAuHasard() {
        return [(hasard() * 2 - 1) * DEMI, (hasard() * 2 - 1) * DEMI];
    }

    function sapin(x, z, taille) {
        const g = new THREE.Group();
        g.add(cylindre(0.08, 0.4, "#4a3628", 0, 0.2, 0, 5));
        g.add(maille(new THREE.ConeGeometry(0.46, 0.85, 6), mat("#23463b"), 0, 0.75, 0));
        g.add(maille(new THREE.ConeGeometry(0.33, 0.65, 6), mat("#2b5647"), 0, 1.18, 0));
        g.position.set(x, 0, z);
        g.scale.setScalar(taille);
        g.rotation.y = hasard() * 3;
        return g;
    }
    function arbreRond(x, z, taille) {
        const g = new THREE.Group();
        g.add(cylindre(0.08, 0.5, "#4a3628", 0, 0.25, 0, 5));
        g.add(maille(new THREE.IcosahedronGeometry(0.44, 0), mat("#2c5a4a"), 0, 0.82, 0));
        g.add(maille(new THREE.IcosahedronGeometry(0.28, 0), mat("#356b58"), 0.12, 1.12, 0.05));
        g.position.set(x, 0, z);
        g.scale.setScalar(taille);
        g.rotation.y = hasard() * 3;
        return g;
    }

    const arbres = [];
    for (let essai = 0; essai < 3000 && arbres.length < (tactile ? 50 : 80); essai++) {
        const [x, z] = pointAuHasard();
        if (!placeLibre(x, z, 0.3) || arbres.some(([ax, az]) => Math.hypot(x - ax, z - az) < 0.62)) continue;
        arbres.push([x, z]);
        const taille = 0.75 + hasard() * 0.35;
        arene.add(hasard() < 0.6 ? sapin(x, z, taille) : arbreRond(x, z, taille));
    }
    for (let i = 0, essai = 0; i < 10 && essai < 500; essai++) {
        const [x, z] = pointAuHasard();
        if (!placeLibre(x, z, 0.1)) continue;
        const caillou = maille(new THREE.DodecahedronGeometry(0.16 + hasard() * 0.16, 0), mat("#5a606b"), x, 0.08, z);
        caillou.rotation.set(hasard() * 3, hasard() * 3, 0);
        arene.add(caillou);
        i++;
    }
    const NB_TOUFFES = 220;
    const touffes = new THREE.InstancedMesh(new THREE.ConeGeometry(0.06, 0.24, 4), mat("#3d7458"), NB_TOUFFES);
    for (let n = 0, essai = 0; n < NB_TOUFFES && essai < 5000; essai++) {
        const [x, z] = pointAuHasard();
        if (!placeLibre(x, z, -0.25)) continue;
        touffes.setMatrixAt(n++, m4.compose(v3.set(x, 0.1, z), q.identity(), s3.setScalar(0.7 + hasard() * 0.8)));
    }
    arene.add(touffes);

    /* ---------- Ciel : étoiles et grille dorée en contrebas ---------- */
    const etoilesGeo = new THREE.BufferGeometry();
    const pts = [];
    for (let i = 0; i < 700; i++) {
        const a = hasard() * Math.PI * 2, h = hasard() * 0.9 + 0.05, r = 90;
        pts.push(Math.cos(a) * Math.cos(h) * r, Math.sin(h) * r - 10, Math.sin(a) * Math.cos(h) * r);
    }
    etoilesGeo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    const etoiles = new THREE.Points(etoilesGeo, new THREE.PointsMaterial({ color: "#edeae4", size: 0.35, transparent: true, opacity: 0.75, fog: false }));
    scene.add(etoiles);
    decor((dt) => { etoiles.rotation.y += dt * 0.004; });

    // La même grille que l'arrière-plan de la version lisible
    const grille = new THREE.GridHelper(160, 64, "#d6ad60", "#d6ad60");
    grille.material.transparent = true;
    grille.material.opacity = 0.07;
    grille.position.y = -9;
    scene.add(grille);

    /* ==========================================================================
       5. Les bâtiments : chaque projet devient un lieu de l'arène.
       Chaque modèle est construit façade vers +Z, puis tourné (voir PLAN).
       ========================================================================== */
    const BLEU = { clair: "#9fe6ff", lueur: "#2aa7e0" };
    const ROUGE = { clair: "#ffb3b3", lueur: "#d93a4a" };
    const PIERRE = "#6f7782", PIERRE_SOMBRE = "#4f5661";

    // Une tourelle : socle, fût en pierre cerclé d'or, orbe magique tenu par trois griffes
    function tourelle(g, equipe, texte) {
        g.add(maille(new THREE.CylinderGeometry(0.6, 0.68, 0.22, 6), mat(PIERRE_SOMBRE), 0, 0.11, 0));
        g.add(maille(new THREE.CylinderGeometry(0.33, 0.45, 1.6, 6), mat(PIERRE), 0, 1.02, 0));
        g.add(maille(new THREE.CylinderGeometry(0.47, 0.47, 0.08, 6), dore(), 0, 0.3, 0));
        g.add(maille(new THREE.CylinderGeometry(0.37, 0.37, 0.07, 6), dore(), 0, 1.6, 0));
        g.add(maille(new THREE.CylinderGeometry(0.5, 0.34, 0.24, 6), mat(PIERRE_SOMBRE), 0, 1.92, 0));
        for (let i = 0; i < 3; i++) {
            const a = i * Math.PI * 2 / 3;
            const griffe = maille(new THREE.ConeGeometry(0.06, 0.46, 4), dore(), Math.sin(a) * 0.36, 2.24, Math.cos(a) * 0.36);
            griffe.rotation.set(-0.35 * Math.cos(a), 0, 0.35 * Math.sin(a)); // pointe penchée vers l'orbe
            g.add(griffe);
        }
        const orbe = maille(new THREE.IcosahedronGeometry(0.2, 0), lumineux(equipe.clair, equipe.lueur, 1.6), 0, 2.45, 0);
        orbe.castShadow = false;
        g.add(orbe);
        const phase = hasard() * 6;
        decor((dt, t) => {
            orbe.rotation.y += dt * 1.2;
            orbe.position.y = 2.45 + Math.sin(t * 2 + phase) * 0.06;
        });
        // Plaque au nom du projet, sur la façade
        if (texte) {
            const p = plaque(texte, 0.82, 0.24);
            p.position.set(0, 1.25, 0.43);
            g.add(p);
        }
    }

    // Une base : esplanade octogonale, cristal flottant et trois obélisques à l'arrière
    function base(g, equipe) {
        g.add(maille(new THREE.CylinderGeometry(1.45, 1.55, 0.2, 8), mat(PIERRE_SOMBRE), 0, 0.1, 0));
        const cercle = new THREE.Mesh(new THREE.RingGeometry(1.22, 1.3, 8), dore());
        cercle.rotation.x = -Math.PI / 2;
        cercle.position.y = 0.205;
        g.add(cercle);
        g.add(maille(new THREE.CylinderGeometry(0.5, 0.68, 0.36, 6), mat(PIERRE), 0, 0.38, 0));
        g.add(maille(new THREE.CylinderGeometry(0.55, 0.55, 0.07, 6), dore(), 0, 0.58, 0));
        const matiere = lumineux(equipe.clair, equipe.lueur, 1.5);
        const cristal = maille(new THREE.OctahedronGeometry(0.46, 0), matiere, 0, 1.65, 0);
        cristal.scale.set(0.8, 1.7, 0.8);
        cristal.castShadow = false;
        g.add(cristal);
        const eclats = [0, 1, 2].map(() => {
            const e = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), matiere);
            g.add(e);
            return e;
        });
        const placerEclats = (t) => eclats.forEach((e, i) => {
            const a = t * 0.8 + i * (Math.PI * 2 / 3);
            e.position.set(Math.cos(a) * 0.85, 1.65 + Math.sin(t * 1.3 + i) * 0.2, Math.sin(a) * 0.85);
        });
        placerEclats(0);
        const lumiere = new THREE.PointLight(equipe.lueur, 10, 9, 1.6);
        lumiere.position.y = 1.7;
        g.add(lumiere);
        decor((dt, t) => {
            cristal.rotation.y += dt * 0.6;
            cristal.position.y = 1.65 + Math.sin(t * 1.4) * 0.12;
            placerEclats(t);
        });
        [Math.PI, Math.PI - 0.95, Math.PI + 0.95].forEach((a) => {
            const x = Math.sin(a) * 1.15, z = Math.cos(a) * 1.15;
            g.add(maille(new THREE.CylinderGeometry(0.09, 0.15, 0.9, 4), mat(PIERRE), x, 0.65, z));
            g.add(maille(new THREE.ConeGeometry(0.11, 0.22, 4), dore(), x, 1.21, z));
        });
    }

    // Une fosse : un anneau de pierre autour d'un fond (neige, lave…)
    function fosse(g, fond) {
        const bord = maille(new THREE.TorusGeometry(0.98, 0.17, 5, 16), mat(PIERRE_SOMBRE), 0, 0.08, 0);
        bord.rotation.x = Math.PI / 2;
        g.add(bord);
        g.add(maille(new THREE.CylinderGeometry(0.92, 0.92, 0.06, 16), fond, 0, 0.03, 0));
    }

    const MODELES = {
        // RepTrack, le stage et Alizon : nos trois tourelles, une par voie
        reptrack(g) { tourelle(g, BLEU, "RepTrack"); },
        stage(g) { tourelle(g, BLEU, "Sofop"); },
        alizon(g) { tourelle(g, BLEU, "Alizon"); },

        // Build A Sled : une fosse de neige, pics de glace, traîneau rouge et bonhomme de neige
        traineau(g) {
            fosse(g, mat("#e6ecf2"));
            const glace = lumineux("#bfe6ff", "#3aa0d8", 0.35);
            [[-0.55, -0.5, 0.75, 0.2], [0.55, -0.55, 0.6, -0.25], [-0.72, 0.1, 0.45, 0.3], [0.05, -0.72, 0.85, 0], [0.75, -0.1, 0.42, -0.3]].forEach(([x, z, h, penche]) => {
                const pic = maille(new THREE.ConeGeometry(0.13, h, 5), glace, x, h / 2 + 0.05, z);
                pic.rotation.z = penche;
                g.add(pic);
            });
            const luge = new THREE.Group();
            luge.add(boite(0.55, 0.06, 1.0, "#b5493a", 0, 0.24, 0));
            [-0.22, 0.22].forEach((x) => {
                luge.add(boite(0.04, 0.05, 1.1, "#3a2a20", x, 0.1, 0));
                luge.add(boite(0.04, 0.16, 0.04, "#3a2a20", x, 0.17, 0.3));
                luge.add(boite(0.04, 0.16, 0.04, "#3a2a20", x, 0.17, -0.3));
                const pointe = maille(new THREE.TorusGeometry(0.13, 0.022, 5, 8, Math.PI / 2), mat("#3a2a20"), x, 0.23, 0.55);
                pointe.rotation.set(0, Math.PI / 2, -Math.PI / 2);
                luge.add(pointe);
            });
            luge.position.set(0.25, 0.05, 0.25);
            luge.rotation.y = -0.5;
            luge.scale.setScalar(0.75);
            g.add(luge);
            const bonhomme = new THREE.Group();
            bonhomme.add(maille(new THREE.IcosahedronGeometry(0.3, 1), mat("#f4f7fa"), 0, 0.3, 0));
            bonhomme.add(maille(new THREE.IcosahedronGeometry(0.2, 1), mat("#f4f7fa"), 0, 0.72, 0));
            const nez = maille(new THREE.ConeGeometry(0.04, 0.18, 5), mat("#e07b2e"), 0, 0.72, 0.24);
            nez.rotation.x = Math.PI / 2;
            bonhomme.add(nez);
            bonhomme.position.set(-0.35, 0.05, 0.3);
            bonhomme.scale.setScalar(0.7);
            g.add(bonhomme);
            const froid = new THREE.PointLight("#9fdcff", 2, 3.5, 1.8);
            froid.position.y = 0.9;
            g.add(froid);
        },

        // Microwave Anything : une fosse de lave et son golem, qui chauffent… jusqu'au BOUM ?
        microwave(g) {
            const lave = lumineux("#ff8a3d", "#ff4d12", 1.2);
            fosse(g, lave);
            const golem = new THREE.Group();
            const roche = mat("#3b322e");
            golem.add(maille(new THREE.DodecahedronGeometry(0.36, 0), roche, 0, 0.42, 0));
            golem.add(maille(new THREE.DodecahedronGeometry(0.22, 0), roche, 0, 0.88, 0.05));
            [-1, 1].forEach((cote) => {
                golem.add(maille(new THREE.DodecahedronGeometry(0.15, 0), roche, cote * 0.44, 0.58, 0.05));
                golem.add(maille(new THREE.DodecahedronGeometry(0.12, 0), roche, cote * 0.5, 0.32, 0.12));
            });
            const braise = lumineux("#ffd27a", "#ff7a1a", 2);
            [-0.08, 0.08].forEach((x) => golem.add(maille(new THREE.BoxGeometry(0.06, 0.04, 0.03), braise, x, 0.9, 0.26)));
            golem.add(maille(new THREE.IcosahedronGeometry(0.1, 0), braise, 0, 0.45, 0.31)); // son cœur
            golem.position.y = 0.05;
            g.add(golem);
            const chaleur = new THREE.PointLight("#ff7a2a", 3, 4.5, 1.8);
            chaleur.position.set(0, 0.8, 0.4);
            g.add(chaleur);
            const bulles = [0, 1, 2].map((i) => {
                const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.06, 0), lave);
                g.add(m);
                return { m, angle: i * 2.1 + 0.5, phase: i / 3 };
            });
            decor((dt, t) => {
                // La chaleur monte et redescend, comme le four du jeu avant d'exploser
                const k = 1 + Math.sin(t * 3.2) * 0.3;
                lave.emissiveIntensity = 1.2 * k;
                braise.emissiveIntensity = 2 * k;
                chaleur.intensity = 3 * k;
                golem.scale.y = 1 + Math.sin(t * 1.6) * 0.03;
                bulles.forEach((b) => {
                    const p = (t * 0.6 + b.phase) % 1;
                    b.m.position.set(Math.sin(b.angle) * 0.62, 0.08 + p * 0.35, Math.cos(b.angle) * 0.62);
                    b.m.scale.setScalar(1 - p);
                });
            });
        },

        // Projets de BUT : un camp de jungle où un serpent (le Snake en C) tourne en boucle
        but(g) {
            const CASE = 0.24, N = 6;
            g.add(boite(N * CASE + 0.16, 0.08, N * CASE + 0.16, "#1a1f24", 0, 0.04, 0));
            const pomme = maille(new THREE.IcosahedronGeometry(0.1, 1), mat("#d64545"), 0, 0.2, 0);
            g.add(pomme);
            const chemin = [];
            for (let i = 0; i < N; i++) chemin.push([i, 0]);
            for (let i = 1; i < N; i++) chemin.push([N - 1, i]);
            for (let i = N - 2; i >= 0; i--) chemin.push([i, N - 1]);
            for (let i = N - 2; i > 0; i--) chemin.push([0, i]);
            const versMonde = ([cx, cz]) => [(cx - (N - 1) / 2) * CASE, (cz - (N - 1) / 2) * CASE];
            const anneaux = [];
            for (let i = 0; i < 6; i++) {
                const tete = i === 0;
                const m = boite(CASE * 0.86, 0.18, CASE * 0.86, tete ? "#8fd16f" : "#5fae4e", 0, 0.17, 0);
                if (tete) {
                    m.add(boite(0.04, 0.04, 0.04, "#101010", -0.06, 0.07, 0.08));
                    m.add(boite(0.04, 0.04, 0.04, "#101010", 0.06, 0.07, 0.08));
                }
                anneaux.push(m);
                g.add(m);
            }
            let etape = 0;
            function placer() {
                anneaux.forEach((m, i) => {
                    const [x, z] = versMonde(chemin[(etape - i + chemin.length * 10) % chemin.length]);
                    m.position.x = x;
                    m.position.z = z;
                });
                const [x0, z0] = versMonde(chemin[etape % chemin.length]);
                const [x1, z1] = versMonde(chemin[(etape - 1 + chemin.length) % chemin.length]);
                anneaux[0].rotation.y = Math.atan2(x0 - x1, z0 - z1);
            }
            placer();
            let attente = 0;
            decor((dt) => {
                attente += dt;
                if (attente > 0.32) { attente = 0; etape++; placer(); }
            });
        },

        // Mon parcours : la base alliée, d'où je pars. Me contacter : le cristal adverse, l'objectif final.
        parcours(g) { base(g, BLEU); },
        contact(g) { base(g, ROUGE); }
    };

    // Les tourelles adverses, pour que l'arène ait deux camps
    TOURS_ADVERSES.forEach((t) => {
        const g = new THREE.Group();
        tourelle(g, ROUGE, null);
        g.position.set(t.x, 0, t.z);
        arene.add(g);
    });

    // Construction des lieux + marqueurs (anneau au sol et losange qui flotte)
    const noeuds = {};
    Object.entries(NOEUDS).forEach(([nom, [x, z]]) => { noeuds[nom] = new THREE.Vector3(x, 0, z); });

    const lieux3d = LIEUX.map((lieu) => {
        const plan = PLAN[lieu.id];
        const g = new THREE.Group();
        g.position.set(plan.x, 0, plan.z);
        const approche = noeuds[plan.approche];
        g.rotation.y = plan.face !== undefined ? plan.face : Math.atan2(approche.x - plan.x, approche.z - plan.z);
        const modele = new THREE.Group();
        MODELES[lieu.id](modele);
        g.add(modele);

        const anneau = new THREE.Mesh(new THREE.RingGeometry(plan.rayon - 0.1, plan.rayon, 48), new THREE.MeshBasicMaterial({ color: TURQUOISE.clone(), transparent: true, opacity: 0.5, depthWrite: false }));
        anneau.rotation.x = -Math.PI / 2;
        anneau.position.y = 0.08;
        g.add(anneau);

        const losange = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), new THREE.MeshBasicMaterial({ color: TURQUOISE.clone() }));
        losange.position.y = plan.haut;
        losange.scale.y = 1.5;
        g.add(losange);

        // Zone cliquable invisible, plus grande que le bâtiment (plus facile à viser)
        const zone = new THREE.Mesh(new THREE.CylinderGeometry(plan.rayon, plan.rayon, plan.haut, 10), new THREE.MeshBasicMaterial({ visible: false }));
        zone.position.y = plan.haut / 2;
        zone.userData.lieu = lieu.id;
        g.add(zone);

        arene.add(g);
        return { id: lieu.id, groupe: g, modele, anneau, losange, zone, approche: plan.approche, hauteur: plan.haut, levee: 0 };
    });
    const zones = lieux3d.map((l) => l.zone);

    /* ---------- Les sbires : de petites troupes qui avancent sur les trois voies ---------- */
    function longueurTrace(trace) {
        let total = 0;
        for (let i = 0; i < trace.length - 1; i++) total += Math.hypot(trace[i + 1][0] - trace[i][0], trace[i + 1][1] - trace[i][1]);
        return total;
    }
    // Position et direction à une distance donnée le long d'une voie
    function pointSur(trace, distance) {
        for (let i = 0; i < trace.length - 1; i++) {
            const [x1, z1] = trace[i], [x2, z2] = trace[i + 1];
            const longueur = Math.hypot(x2 - x1, z2 - z1);
            if (distance <= longueur || i === trace.length - 2) {
                const t = Math.min(1, distance / longueur);
                return { x: x1 + (x2 - x1) * t, z: z1 + (z2 - z1) * t, angle: Math.atan2(x2 - x1, z2 - z1) };
            }
            distance -= longueur;
        }
    }
    if (!reduireMouvements) {
        const PERIODE = 16, VITESSE_SBIRES = 0.85, DEPART = 1.9;
        const sbires = [];
        Object.values(VOIES).forEach((voie) => {
            const milieu = longueurTrace(voie) / 2; // les deux camps se rejoignent au milieu de la voie
            [[voie, "#4b8fe0"], [[...voie].reverse(), "#d0505a"]].forEach(([trace, couleur]) => {
                for (let i = 0; i < 3; i++) {
                    const m = new THREE.Group();
                    m.add(maille(new THREE.CapsuleGeometry(0.09, 0.1, 2, 6), mat(couleur), 0, 0.2, 0));
                    m.add(maille(new THREE.ConeGeometry(0.08, 0.12, 4), dore(), 0, 0.38, 0));
                    arene.add(m);
                    sbires.push({ m, trace, milieu, retard: i * 0.6 });
                }
            });
        });
        decor((dt, t) => sbires.forEach((s) => {
            const parcouru = ((t - s.retard) % PERIODE + PERIODE) % PERIODE * VITESSE_SBIRES;
            const d = DEPART + parcouru;
            // Ils apparaissent à la sortie de leur base et disparaissent en se rencontrant
            const taille = Math.min(1, parcouru / 0.3, (s.milieu - d) / 0.3);
            s.m.visible = taille > 0;
            if (!s.m.visible) return;
            const p = pointSur(s.trace, d);
            s.m.position.set(p.x, 0.05 + Math.abs(Math.sin(t * 9 + s.retard * 3)) * 0.04, p.z);
            s.m.rotation.y = p.angle;
            s.m.scale.setScalar(taille);
        }));
    }

    /* ---------- Le personnage ---------- */
    const perso = new THREE.Group();
    const jambes = [-0.09, 0.09].map((x) => {
        const pivot = new THREE.Group();
        pivot.position.set(x, 0.34, 0);
        pivot.add(boite(0.12, 0.34, 0.14, "#2b2e36", 0, -0.17, 0));
        perso.add(pivot);
        return pivot;
    });
    const corps = new THREE.Group();
    corps.add(maille(new THREE.CapsuleGeometry(0.2, 0.22, 3, 8), mat("#e9e4da"), 0, 0.58, 0));
    corps.add(maille(new THREE.IcosahedronGeometry(0.17, 1), mat("#e0b892"), 0, 0.98, 0));
    corps.add(maille(new THREE.SphereGeometry(0.175, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), mat("#2a211b"), 0, 1.0, -0.01));
    corps.add(boite(0.035, 0.035, 0.02, "#101010", -0.06, 0.98, 0.16));
    corps.add(boite(0.035, 0.035, 0.02, "#101010", 0.06, 0.98, 0.16));
    const cape = boite(0.34, 0.46, 0.04, "#22406e", 0, 0.6, -0.21); // cape aux couleurs du camp bleu
    cape.rotation.x = 0.12;
    corps.add(cape);
    perso.add(corps);
    // Cercle doré sous les pieds : on repère toujours son personnage
    const cercle = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.37, 32), new THREE.MeshBasicMaterial({ color: OR, transparent: true, opacity: 0.9, depthWrite: false }));
    cercle.rotation.x = -Math.PI / 2;
    cercle.position.y = 0.03;
    perso.add(cercle);
    perso.position.set(-4.0, 0.05, 4.8);
    scene.add(perso);

    let chemin = [];        // points de passage du personnage
    let regardVers = null;  // ce que le personnage regarde une fois arrivé
    const VITESSE = 3.4;

    const ecartAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a)); // ramène entre -π et π

    const voisins = {};
    Object.keys(noeuds).forEach((n) => { voisins[n] = []; });
    ARETES.forEach(([a, b]) => { voisins[a].push(b); voisins[b].push(a); });

    function noeudLePlusProche(p) {
        let meilleur = null;
        for (const n in noeuds) if (!meilleur || p.distanceTo(noeuds[n]) < p.distanceTo(noeuds[meilleur])) meilleur = n;
        return meilleur;
    }

    // Plus court chemin dans le graphe (algorithme de Dijkstra), en partant du point de passage le plus proche
    function itineraire(depart, arrivee) {
        const distance = {}, suivant = {};
        const restants = new Set(Object.keys(noeuds));
        restants.forEach((n) => { distance[n] = Infinity; });
        distance[arrivee] = 0;
        while (restants.size) {
            let u = null;
            restants.forEach((n) => { if (u === null || distance[n] < distance[u]) u = n; });
            restants.delete(u);
            voisins[u].forEach((v) => {
                const d = distance[u] + noeuds[u].distanceTo(noeuds[v]);
                if (d < distance[v]) { distance[v] = d; suivant[v] = u; }
            });
        }
        // On remonte de proche en proche jusqu'à l'arrivée
        const points = [];
        for (let n = noeudLePlusProche(depart); n; n = suivant[n]) points.push(noeuds[n].clone().setY(perso.position.y));
        return points;
    }

    function marcherVersLieu(l) {
        chemin = itineraire(perso.position, l.approche);
        regardVers = l.groupe.position;
    }

    let foulee = 0;
    animations.push((dt) => {
        const cible = chemin[0];
        if (cible) {
            const d = v3.copy(cible).sub(perso.position);
            d.y = 0;
            const reste = d.length();
            if (reste < 0.05) {
                chemin.shift();
            } else {
                d.multiplyScalar(Math.min(1, VITESSE * dt / reste));
                perso.position.add(d);
                tournerVers(Math.atan2(d.x, d.z), dt);
                foulee += dt * 11;
            }
        } else if (regardVers) {
            tournerVers(Math.atan2(regardVers.x - perso.position.x, regardVers.z - perso.position.z), dt);
        }
        // Balancement des jambes pendant la marche, retour au repos à l'arrêt
        const marche = chemin.length > 0 && !reduireMouvements;
        const amplitude = marche ? 0.55 : 0;
        jambes[0].rotation.x += (Math.sin(foulee) * amplitude - jambes[0].rotation.x) * 0.3;
        jambes[1].rotation.x += (-Math.sin(foulee) * amplitude - jambes[1].rotation.x) * 0.3;
        corps.position.y = marche ? Math.abs(Math.sin(foulee)) * 0.05 : 0;
    });
    function tournerVers(angle, dt) {
        perso.rotation.y += ecartAngle(angle - perso.rotation.y) * Math.min(1, dt * 10);
    }

    // Le cercle turquoise qui confirme un déplacement, là où l'on a cliqué
    const marqueClic = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.28, 24), new THREE.MeshBasicMaterial({ color: TURQUOISE, transparent: true, opacity: 0, depthWrite: false }));
    marqueClic.rotation.x = -Math.PI / 2;
    scene.add(marqueClic);
    let vieClic = 1;
    animations.push((dt) => {
        vieClic = Math.min(1, vieClic + dt / 0.5);
        marqueClic.material.opacity = 1 - vieClic;
        marqueClic.scale.setScalar(1.6 - vieClic * 1.1);
    });

    /* ---------- Caméra : orbite autour de l'arène, avec amorti ---------- */
    const EL_DEPART = 0.78;
    const cam = {
        az: 0, el: EL_DEPART, r: 22, cible: new THREE.Vector3(0, -0.3, 0),
        azVoulu: 0, elVoulu: EL_DEPART, rVoulu: 22, cibleVoulue: new THREE.Vector3(0, -0.3, 0),
        rBase: 22
    };
    const decalage = { x: 0, y: 0, xVoulu: 0, yVoulu: 0 };
    let largeur = 1, hauteur = 1;

    function redimensionner() {
        largeur = window.innerWidth;
        hauteur = window.innerHeight;
        renderer.setSize(largeur, hauteur, false);
        camera.aspect = largeur / hauteur;
        camera.fov = camera.aspect < 1 ? 45 : 35;
        // Recul assez grand pour que l'arène tienne dans l'écran, en largeur comme en hauteur.
        // Sur ordinateur, la liste des lieux occupe la gauche : l'arène doit tenir dans le reste.
        const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
        const libre = largeur > 760 ? largeur - 320 : largeur;
        const ancien = cam.rBase;
        cam.rBase = Math.max(9.1 / tan, 11 / (tan * libre / hauteur));
        cam.rVoulu *= cam.rBase / ancien;
        cam.r *= cam.rBase / ancien;
        // Le brouillard commence derrière l'arène : il n'estompe que la grille et le lointain
        scene.fog.near = cam.rBase + 8;
        scene.fog.far = cam.rBase + 55;
        camera.updateProjectionMatrix();
        calculerDecalage();
    }

    // L'arène se centre dans l'espace vraiment libre : entre la liste (à gauche)
    // et la fiche (à droite) ; sur téléphone, au-dessus de la fiche ouverte en bas.
    function calculerDecalage() {
        if (largeur <= 760) {
            decalage.xVoulu = 0;
            decalage.yVoulu = selection ? hauteur * 0.24 : 0;
            return;
        }
        const gauche = ui.lieux.open ? ui.lieux.getBoundingClientRect().right : 0;
        const droite = selection ? ui.panneau.getBoundingClientRect().left : largeur;
        decalage.xVoulu = largeur / 2 - (gauche + droite) / 2;
        decalage.yVoulu = 0;
    }
    ui.lieux.addEventListener("toggle", calculerDecalage);

    function positionnerCamera() {
        const c = Math.cos(cam.el);
        camera.position.set(
            cam.cible.x + Math.sin(cam.az) * c * cam.r,
            cam.cible.y + Math.sin(cam.el) * cam.r,
            cam.cible.z + Math.cos(cam.az) * c * cam.r
        );
        camera.lookAt(cam.cible);
        if (Math.abs(decalage.x) > 0.5 || Math.abs(decalage.y) > 0.5) {
            camera.setViewOffset(largeur, hauteur, decalage.x, decalage.y, largeur, hauteur);
        } else {
            camera.clearViewOffset();
        }
    }

    redimensionner();
    cam.r = cam.rVoulu = cam.rBase;
    // Entrée en scène : la caméra plonge vers l'arène (un seul mouvement, sauf si l'animation est réduite)
    if (!reduireMouvements) {
        cam.az = 1.3;
        cam.el = 1.25;
        cam.r = cam.rBase * 2.2;
    }
    window.addEventListener("resize", redimensionner);

    /* ---------- Souris, doigt et clavier ---------- */
    const raycaster = new THREE.Raycaster();
    const pointeur = new THREE.Vector2();
    const pointeurs = new Map(); // pour le pincement à deux doigts
    let glisse = null;
    let pincement = null;
    let survolScene = null; // lieu sous la souris dans la scène

    function viser(e) {
        pointeur.set((e.clientX / largeur) * 2 - 1, -(e.clientY / hauteur) * 2 + 1);
        raycaster.setFromCamera(pointeur, camera);
    }
    function lieuSous(e) {
        viser(e);
        const touche = raycaster.intersectObjects(zones, false)[0];
        return touche ? touche.object.userData.lieu : null;
    }

    canvas.addEventListener("pointerdown", (e) => {
        canvas.setPointerCapture(e.pointerId);
        pointeurs.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pointeurs.size === 2) {
            const [a, b] = [...pointeurs.values()];
            pincement = { d: Math.hypot(a.x - b.x, a.y - b.y), r: cam.rVoulu };
            glisse = null;
            return;
        }
        glisse = { x: e.clientX, y: e.clientY, az: cam.azVoulu, el: cam.elVoulu, bouge: 0 };
    });

    canvas.addEventListener("pointermove", (e) => {
        if (pointeurs.has(e.pointerId)) pointeurs.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pincement && pointeurs.size === 2) {
            const [a, b] = [...pointeurs.values()];
            const d = Math.hypot(a.x - b.x, a.y - b.y);
            cam.rVoulu = THREE.MathUtils.clamp(pincement.r * pincement.d / d, cam.rBase * 0.45, cam.rBase * 1.5);
            return;
        }
        if (glisse) {
            const dx = e.clientX - glisse.x, dy = e.clientY - glisse.y;
            glisse.bouge = Math.max(glisse.bouge, Math.hypot(dx, dy));
            if (glisse.bouge > 6) {
                canvas.classList.add("is-glisse");
                cam.azVoulu = glisse.az - dx * 0.006;
                cam.elVoulu = THREE.MathUtils.clamp(glisse.el + dy * 0.004, 0.35, 1.3);
                masquerAide();
            }
            return;
        }
        if (e.pointerType === "mouse") {
            const id = lieuSous(e);
            survolScene = id;
            canvas.classList.toggle("is-pointe", id !== null);
        }
    });

    function finPointeur(e) {
        pointeurs.delete(e.pointerId);
        if (pointeurs.size < 2) pincement = null;
        if (glisse && glisse.bouge <= 6 && e.type === "pointerup") cliquer(e);
        glisse = null;
        canvas.classList.remove("is-glisse");
    }
    canvas.addEventListener("pointerup", finPointeur);
    canvas.addEventListener("pointercancel", finPointeur);
    canvas.addEventListener("pointerleave", () => { survolScene = null; canvas.classList.remove("is-pointe"); });

    function cliquer(e) {
        const id = lieuSous(e);
        if (id) {
            ouvrirLieu(id, { focus: false });
            return;
        }
        // Clic sur le sol : le personnage s'y rend, par les chemins si c'est loin
        const sur = raycaster.intersectObject(sol, false)[0];
        if (sur && sur.point.y > -0.05) {
            const p = sur.point.setY(perso.position.y);
            const angle = Math.atan2(p.z, p.x), max = rayonForme(angle) - 0.6;
            if (Math.hypot(p.x, p.z) > max) p.set(Math.cos(angle) * max, p.y, Math.sin(angle) * max);
            chemin = perso.position.distanceTo(p) < 2.2 ? [] : itineraire(perso.position, noeudLePlusProche(p));
            chemin.push(p);
            regardVers = null;
            marqueClic.position.set(p.x, 0.09, p.z);
            vieClic = 0;
            fermerLieu();
            masquerAide();
        }
    }

    canvas.addEventListener("wheel", (e) => {
        e.preventDefault();
        cam.rVoulu = THREE.MathUtils.clamp(cam.rVoulu * (1 + e.deltaY * 0.001), cam.rBase * 0.45, cam.rBase * 1.5);
        masquerAide();
    }, { passive: false });

    // Flèches : tourner autour de l'arène ; + et - : zoomer (hors champs de saisie et fenêtres ouvertes)
    document.addEventListener("keydown", (e) => {
        if (e.target.closest && e.target.closest("input, textarea, dialog")) return;
        if (e.key === "ArrowLeft") cam.azVoulu -= 0.3;
        else if (e.key === "ArrowRight") cam.azVoulu += 0.3;
        else if (e.key === "+" || e.key === "=") cam.rVoulu = Math.max(cam.rBase * 0.45, cam.rVoulu * 0.9);
        else if (e.key === "-") cam.rVoulu = Math.min(cam.rBase * 1.5, cam.rVoulu * 1.1);
        else return;
        masquerAide();
    });

    /* ---------- Fête quand les 8 lieux sont trouvés : une gerbe de paillettes dorées ---------- */
    let paillettes = null;
    function lancerPaillettes() {
        const N = 90;
        const geo = new THREE.BufferGeometry();
        const positions = new Float32Array(N * 3);
        const vitesses = [];
        for (let i = 0; i < N; i++) {
            const a = Math.random() * Math.PI * 2, v = 2 + Math.random() * 3;
            vitesses.push(new THREE.Vector3(Math.cos(a) * v * 0.5, 5 + Math.random() * 4, Math.sin(a) * v * 0.5));
            positions.set([perso.position.x, 1.2, perso.position.z], i * 3);
        }
        geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
        const points = new THREE.Points(geo, new THREE.PointsMaterial({ color: OR, size: 0.16, transparent: true }));
        scene.add(points);
        paillettes = { points, vitesses, vie: 0 };
    }
    animations.push((dt) => {
        if (!paillettes) return;
        paillettes.vie += dt;
        const p = paillettes.points.geometry.attributes.position;
        paillettes.vitesses.forEach((v, i) => {
            v.y -= 9.8 * dt;
            p.setXYZ(i, p.getX(i) + v.x * dt, p.getY(i) + v.y * dt, p.getZ(i) + v.z * dt);
        });
        p.needsUpdate = true;
        paillettes.points.material.opacity = Math.max(0, 1 - paillettes.vie / 2.2);
        if (paillettes.vie > 2.2) {
            scene.remove(paillettes.points);
            paillettes.points.geometry.dispose();
            paillettes = null;
        }
    });

    /* ---------- Boucle d'animation ---------- */
    const horloge = new THREE.Timer();
    let temps = 0;
    let premiereImage = true;
    const projete = new THREE.Vector3();

    renderer.setAnimationLoop((instant) => {
        horloge.update(instant);
        const dt = Math.min(horloge.getDelta(), 0.05);
        temps += dt;

        // Amorti : la caméra rejoint doucement sa position voulue
        const k = 1 - Math.exp(-dt * 3.2);
        cam.az += (cam.azVoulu - cam.az) * k;
        cam.el += (cam.elVoulu - cam.el) * k;
        cam.r += (cam.rVoulu - cam.r) * k;
        cam.cible.lerp(cam.cibleVoulue, k);
        decalage.x += (decalage.xVoulu - decalage.x) * k;
        decalage.y += (decalage.yVoulu - decalage.y) * k;
        positionnerCamera();

        // État visuel de chaque lieu : survolé, ouvert, trouvé
        const actif = survolScene || survol;
        lieux3d.forEach((l, i) => {
            const estSurvole = actif === l.id, estOuvert = selection === l.id, estTrouve = trouves.includes(l.id);
            const couleur = estTrouve ? OR : TURQUOISE;
            l.anneau.material.color.copy(couleur);
            l.losange.material.color.copy(couleur);
            l.anneau.material.opacity += ((estSurvole || estOuvert ? 1 : estTrouve ? 0.35 : 0.55) - l.anneau.material.opacity) * 0.2;
            l.levee += ((estSurvole ? 0.12 : 0) - l.levee) * 0.25;
            l.modele.position.y = l.levee;
            l.losange.rotation.y += dt * (estSurvole || estOuvert ? 4 : 1.2);
            l.losange.position.y = l.hauteur + (reduireMouvements ? 0 : Math.sin(temps * 2 + i) * 0.1);
            l.losange.visible = !estOuvert;
        });

        animations.forEach((f) => f(dt, temps));

        // Étiquette HTML au-dessus du lieu survolé
        if (actif && actif !== selection) {
            const l = lieux3d.find((x) => x.id === actif);
            l.losange.getWorldPosition(projete).project(camera);
            ui.etiquette.textContent = LIEUX.find((x) => x.id === actif).nom;
            ui.etiquette.style.transform = "translate(" + ((projete.x + 1) / 2 * largeur) + "px," + ((1 - projete.y) / 2 * hauteur - 14) + "px) translate(-50%, -100%)";
            ui.etiquette.classList.add("is-visible");
        } else {
            ui.etiquette.classList.remove("is-visible");
        }

        renderer.render(scene, camera);
        if (premiereImage) {
            premiereImage = false;
            ui.chargement.classList.add("is-fini");
            setTimeout(() => { ui.chargement.hidden = true; }, 600);
        }
    });

    // Interface utilisée par la partie HTML (section 2)
    return {
        // La caméra glisse vers le lieu et s'en approche, comme dans un jeu d'arène
        allerAuLieu(id) {
            const l = lieux3d.find((x) => x.id === id);
            marcherVersLieu(l);
            cam.rVoulu = cam.rBase * 0.6;
            cam.cibleVoulue.set(l.groupe.position.x, 0.5, l.groupe.position.z);
            calculerDecalage();
        },
        recentrer() {
            cam.rVoulu = cam.rBase;
            cam.cibleVoulue.set(0, -0.3, 0);
            calculerDecalage();
        },
        lancerPaillettes
    };
}

function feuDArtifice() {
    if (scene3d && !reduireMouvements) scene3d.lancerPaillettes();
}
