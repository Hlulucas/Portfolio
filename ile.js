/* Lucas Hurtrel — Portfolio : l'île en 3D.
   Une petite île flottante où chaque objet représente un projet.
   - Three.js dessine la scène ; tout le texte reste en HTML (liste et fiche),
     donc lisible, accessible et utilisable même si la 3D ne s'affiche pas.
   - Glisser : tourner autour de l'île. Molette ou pincer : zoomer.
   - Clic sur un objet : le personnage y va et la fiche du projet s'ouvre.
   - Clic sur l'herbe : le personnage s'y promène.
   Couleurs : turquoise = on peut cliquer, or = lieu déjà trouvé. */
import * as THREE from "./vendor/three.min.js";

/* ==========================================================================
   1. Contenu : les lieux de l'île (un lieu = un projet ou une page)
   ========================================================================== */
const LIEUX = [
    {
        id: "reptrack",
        nom: "Le parc de street-workout",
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
        nom: "L'usine",
        titre: "Stage chez Sofop Taliaplast",
        sous: "Stage de développeur, 12 semaines, 2026",
        texte: "Des outils internes pour un industriel : un tableau de bord qui centralise les outils métiers et un moteur de recherche pour le catalogue produits, avec exports et documents PDF générés automatiquement.",
        chips: ["PHP", "MySQL", "JavaScript", "TCPDF"],
        liens: [{ texte: "Lire l'étude de cas", href: "projets.html#stage" }]
    },
    {
        id: "alizon",
        nom: "Le marché",
        titre: "Alizon",
        sous: "Projet de groupe, SAE 3 et 4 du BUT",
        texte: "Une marketplace complète qui met en relation vendeurs et clients, conçue et développée à sept : catalogue, panier, suivi de commande, espace vendeur et avis.",
        chips: ["PHP", "PostgreSQL", "C", "SCSS"],
        liens: [{ texte: "Lire l'étude de cas", href: "projets.html#alizon" }]
    },
    {
        id: "traineau",
        nom: "La piste enneigée",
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
        nom: "La cuisine",
        titre: "Microwave Anything!",
        sous: "Jeu Roblox multijoueur, en développement",
        texte: "On met des objets absurdes au micro-ondes : le multiplicateur grimpe pendant la cuisson, mais le four peut exploser à tout moment. Il faut appuyer sur STOP avant le BOUM.",
        chips: ["Luau", "Roblox Studio"],
        liens: [{ texte: "Lire l'étude de cas", href: "projets.html#microwave" }]
    },
    {
        id: "but",
        nom: "Le terrier du serpent",
        titre: "Projets de BUT",
        sous: "BUT Informatique, IUT de Lannion, 2024 – 2026",
        texte: "Six projets, un par compétence : un Snake en C dans le terminal puis sa version autonome, des scripts Bash avec Docker, une base de données, un site sur les JO et un team building.",
        chips: ["C", "Bash", "SQL", "HTML / CSS"],
        liens: [{ texte: "Voir les six projets", href: "projets.html#titre-but" }]
    },
    {
        id: "parcours",
        nom: "Le carrefour",
        titre: "Mon parcours",
        sous: "Formations et expériences",
        texte: "En 2e année de BTS SIO option SLAM au lycée Carcouët, après deux ans de BUT Informatique à Lannion et un stage de développeur web de 12 semaines.",
        chips: ["BTS SIO SLAM", "BUT Informatique"],
        liens: [{ texte: "Voir mon parcours", href: "competences.html" }]
    },
    {
        id: "contact",
        nom: "La boîte aux lettres",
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

/* Dimensions de l'île (1 unité ≈ 1 mètre) */
const RAYON_ILE = 7.5;      // rayon du plateau d'herbe
const RAYON_LIEUX = 4.8;    // les lieux sont posés sur ce cercle
const RAYON_MARCHE = 6.0;   // le personnage fait le tour de l'île sur ce cercle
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
    lieux: document.querySelector(".ile-lieux"),
    panneau: document.querySelector("[data-panneau]"),
    etiquette: document.querySelector("[data-etiquette]"),
    aide: document.querySelector("[data-aide]"),
    chargement: document.querySelector("[data-chargement]"),
    erreur: document.querySelector("[data-erreur]")
};

/* Lieux déjà trouvés, gardés dans le navigateur du visiteur */
const CLE = "lh-ile-v1";
let trouves = [];
try { trouves = JSON.parse(localStorage.getItem(CLE)) || []; } catch (e) { trouves = []; }

let selection = null;   // id du lieu ouvert
let survol = null;      // id du lieu sous la souris

// Petit écran : la liste est repliée par défaut (elle prendrait trop de place)
if (matchMedia("(max-width: 760px)").matches) ui.lieux.open = false;
if (tactile) ui.aide.textContent = "Glisse pour tourner autour de l'île. Touche un objet pour ouvrir son projet.";

function echapper(texte) {
    return texte.replace(/&/g, "&amp;").replace(/</g, "&lt;");
}

function remplirListe() {
    ui.liste.innerHTML = LIEUX.map((l) =>
        '<li><button type="button" data-lieu="' + l.id + '"' +
        (trouves.includes(l.id) ? ' class="is-trouve"' : "") +
        (selection === l.id ? ' aria-current="true"' : "") + ">" +
        '<span class="ile-pastille" aria-hidden="true"></span>' +
        '<span class="ile-liste-texte"><strong>' + echapper(l.titre) + "</strong>" +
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
    console.warn("Île 3D indisponible :", erreur);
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

    // Fonctions appelées à chaque image (fumée, serpent, marqueurs…)
    const animations = [];
    const decor = (f) => { if (!reduireMouvements) animations.push(f); };

    /* ---------- Outils de construction ---------- */
    // Générateur pseudo-aléatoire avec graine : l'île est la même à chaque visite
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
    function maille(geometrie, materiau, x = 0, y = 0, z = 0) {
        const m = new THREE.Mesh(geometrie, materiau);
        m.position.set(x, y, z);
        m.castShadow = true;
        m.receiveShadow = true;
        return m;
    }
    const boite = (l, h, p, couleur, x, y, z) => maille(new THREE.BoxGeometry(l, h, p), mat(couleur), x, y, z);
    const cylindre = (r, h, couleur, x, y, z, segments = 8) => maille(new THREE.CylinderGeometry(r, r, h, segments), mat(couleur), x, y, z);
    // Barre horizontale le long de l'axe X
    function barre(r, longueur, couleur, x, y, z) {
        const m = cylindre(r, longueur, couleur, x, y, z, 6);
        m.rotation.z = Math.PI / 2;
        return m;
    }
    // Petit panneau de bois avec du texte dessiné dans un canvas
    function panneauTexte(texte, largeur, hauteur) {
        const c = document.createElement("canvas");
        c.width = 512;
        c.height = Math.round(512 * hauteur / largeur);
        const ctx = c.getContext("2d");
        const police = "700 " + Math.round(c.height * 0.5) + 'px "Cinzel"';
        const dessiner = () => {
            ctx.fillStyle = "#c9a26b";
            ctx.fillRect(0, 0, c.width, c.height);
            ctx.fillStyle = "#2a1d10";
            ctx.font = police + ", system-ui, sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(texte, c.width / 2, c.height / 2 + 2);
        };
        dessiner();
        const texture = new THREE.CanvasTexture(c);
        texture.colorSpace = THREE.SRGBColorSpace;
        // La police du site arrive peut-être après : on redessine le texte une fois chargée
        document.fonts.load(police).then(() => { dessiner(); texture.needsUpdate = true; });
        const face = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.9 });
        const bois = mat("#a8814f");
        return maille(new THREE.BoxGeometry(largeur, hauteur, 0.05), [bois, bois, bois, bois, face, face]);
    }

    /* ---------- Lumières : clair de lune + lampadaires ---------- */
    scene.add(new THREE.HemisphereLight("#9fb4d8", "#3b2f24", 1.1));
    const lune = new THREE.DirectionalLight("#cfdcff", 2.2);
    lune.position.set(-9, 16, 7);
    lune.castShadow = true;
    lune.shadow.mapSize.set(tactile ? 1024 : 2048, tactile ? 1024 : 2048);
    Object.assign(lune.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 45 });
    lune.shadow.bias = -0.0005;
    lune.shadow.normalBias = 0.03;
    scene.add(lune);
    // Reflet doré venu d'en dessous (la grille) : fait ressortir le dessous rocheux
    const reflet = new THREE.DirectionalLight("#d6ad60", 1.4);
    reflet.position.set(2, -10, 3);
    scene.add(reflet);

    /* ---------- L'île ---------- */
    const ile = new THREE.Group();
    scene.add(ile);

    // Bord irrégulier : le rayon varie doucement selon l'angle
    const bord = (angle) => 1 + 0.035 * Math.sin(angle * 3 + 0.4) + 0.025 * Math.sin(angle * 7 + 1.3);
    // Bruit stable selon la position (les sommets en double bougent pareil)
    const bruit = (x, y, z) => {
        const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
        return s - Math.floor(s);
    };

    // Plateau d'herbe (dessus) et de terre (côtés)
    const plateau = new THREE.CylinderGeometry(RAYON_ILE, RAYON_ILE * 0.95, 0.8, 18, 1);
    const pos = plateau.attributes.position;
    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), z = pos.getZ(i);
        const k = bord(Math.atan2(z, x));
        pos.setX(i, x * k);
        pos.setZ(i, z * k);
    }
    plateau.computeVertexNormals();
    const sol = maille(plateau, [mat("#4a3a2c"), mat("#3c5a45"), mat("#4a3a2c")], 0, -0.4, 0);
    ile.add(sol);

    // Dessous rocheux en pointe, de plus en plus sombre vers le bas
    const rocher = new THREE.ConeGeometry(RAYON_ILE * 0.95, 6.5, 18, 5);
    const posR = rocher.attributes.position;
    const couleurs = [];
    const haut = new THREE.Color("#6a5543"), bas = new THREE.Color("#1d1814");
    for (let i = 0; i < posR.count; i++) {
        let x = posR.getX(i), y = posR.getY(i), z = posR.getZ(i);
        const base = y < -3.2; // la base du cône (collée au plateau une fois retournée)
        const k = base ? bord(Math.atan2(-z, x)) : 1 + (bruit(x, y, z) - 0.5) * 0.35;
        x *= k;
        z *= k;
        if (!base) y += (bruit(z, x, y) - 0.5) * 0.5;
        posR.setXYZ(i, x, y, z);
        const t = (y + 3.25) / 6.5; // 0 en bas (base), 1 en haut (pointe) avant retournement
        const c = haut.clone().lerp(bas, Math.min(1, t * 1.2));
        couleurs.push(c.r, c.g, c.b);
    }
    rocher.setAttribute("color", new THREE.Float32BufferAttribute(couleurs, 3));
    rocher.computeVertexNormals();
    const dessous = maille(rocher, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }), 0, -0.8 - 3.25, 0);
    dessous.rotation.x = Math.PI;
    dessous.castShadow = false;
    ile.add(dessous);

    // Petits rochers qui flottent autour
    for (let i = 0; i < 5; i++) {
        const a = i * 1.37 + 0.5, r = RAYON_ILE + 1.6 + hasard() * 2;
        const caillou = maille(new THREE.DodecahedronGeometry(0.35 + hasard() * 0.4, 0), mat("#4b3f35"), Math.sin(a) * r, -1.5 - hasard() * 3, Math.cos(a) * r);
        caillou.rotation.set(hasard() * 3, hasard() * 3, 0);
        const y0 = caillou.position.y, phase = hasard() * 6;
        decor((dt, t) => { caillou.position.y = y0 + Math.sin(t * 0.6 + phase) * 0.25; caillou.rotation.y += dt * 0.1; });
        scene.add(caillou);
    }

    // Placette centrale
    ile.add(maille(new THREE.CylinderGeometry(1.5, 1.55, 0.08, 10), mat("#6f675b"), 0, 0.04, 0));
    ile.add(maille(new THREE.CylinderGeometry(0.55, 0.55, 0.1, 10), mat("#5a534a"), 0, 0.05, 0));

    // Cristal magique au-dessus de la placette : il éclaire l'île d'une lumière bleutée
    ile.add(maille(new THREE.CylinderGeometry(0.4, 0.55, 0.34, 6), mat("#6f675b"), 0, 0.27, 0));
    const cristal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.42, 0),
        new THREE.MeshStandardMaterial({ color: "#8eeaff", emissive: "#2bb7d6", emissiveIntensity: 1.5, flatShading: true, roughness: 0.3 })
    );
    cristal.scale.set(0.8, 1.6, 0.8);
    cristal.position.y = 1.6;
    ile.add(cristal);
    const eclats = [0, 1, 2].map((i) => {
        const e = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), cristal.material);
        ile.add(e);
        return e;
    });
    const placerEclats = (t) => eclats.forEach((e, i) => {
        const a = t * 0.8 + i * (Math.PI * 2 / 3);
        e.position.set(Math.cos(a) * 0.75, 1.6 + Math.sin(t * 1.3 + i) * 0.2, Math.sin(a) * 0.75);
    });
    placerEclats(0);
    const lumiereCristal = new THREE.PointLight("#5fd8f0", 9, 9, 1.6);
    lumiereCristal.position.y = 1.6;
    ile.add(lumiereCristal);
    decor((dt, t) => {
        cristal.rotation.y += dt * 0.6;
        cristal.position.y = 1.6 + Math.sin(t * 1.4) * 0.12;
        placerEclats(t);
    });

    // Angle de chaque lieu sur l'île (le premier face à la caméra au départ)
    const angleDu = (i) => i * (Math.PI * 2 / LIEUX.length);

    // Chemins de pierres entre la placette et chaque lieu (une seule géométrie répétée)
    const pierres = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.23, 0.06, 6), mat("#8f8676"), LIEUX.length * 3);
    pierres.receiveShadow = true;
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
    LIEUX.forEach((_, i) => {
        [1.95, 2.6, 3.25].forEach((d, j) => {
            const a = angleDu(i) + (hasard() - 0.5) * 0.08;
            q.setFromEuler(e3.set(0, hasard() * 3, 0));
            const s = 0.85 + hasard() * 0.35;
            m4.compose(v3.set(Math.sin(a) * d, 0.03, Math.cos(a) * d), q, s3.set(s, 1, s));
            pierres.setMatrixAt(i * 3 + j, m4);
        });
    });
    ile.add(pierres);

    // Touffes d'herbe, en évitant les lieux, les chemins et la placette
    const touffes = new THREE.InstancedMesh(new THREE.ConeGeometry(0.07, 0.22, 4), mat("#4f7a57"), 140);
    let n = 0;
    while (n < 140) {
        const a = hasard() * Math.PI * 2, d = 1.8 + hasard() * (RAYON_ILE - 2.2);
        const lieuProche = LIEUX.some((_, i) => {
            const al = angleDu(i);
            return Math.hypot(Math.sin(a) * d - Math.sin(al) * RAYON_LIEUX, Math.cos(a) * d - Math.cos(al) * RAYON_LIEUX) < 1.4 ||
                (d < 4 && Math.abs(Math.atan2(Math.sin(a - al), Math.cos(a - al))) < 0.16);
        });
        if (lieuProche) continue;
        m4.compose(v3.set(Math.sin(a) * d, 0.1, Math.cos(a) * d), q.identity(), s3.setScalar(0.7 + hasard() * 0.8));
        touffes.setMatrixAt(n++, m4);
    }
    ile.add(touffes);

    // Sapins et lampadaires sur le pourtour, entre les lieux (le chemin du personnage reste libre)
    function sapin(x, z, taille) {
        const g = new THREE.Group();
        g.add(cylindre(0.08, 0.4, "#5a3d2a", 0, 0.2, 0, 5));
        g.add(maille(new THREE.ConeGeometry(0.46, 0.85, 6), mat("#2f5a43"), 0, 0.75, 0));
        g.add(maille(new THREE.ConeGeometry(0.33, 0.65, 6), mat("#386b4e"), 0, 1.18, 0));
        g.position.set(x, 0, z);
        g.scale.setScalar(taille);
        g.rotation.y = hasard() * 3;
        return g;
    }
    function lampadaire(x, z) {
        const g = new THREE.Group();
        g.add(cylindre(0.05, 1.7, "#2b2d33", 0, 0.85, 0, 6));
        g.add(boite(0.28, 0.06, 0.28, "#2b2d33", 0, 1.72, 0));
        g.add(maille(new THREE.BoxGeometry(0.2, 0.22, 0.2), mat("#ffe3a8", { emissive: "#ffc56b", emissiveIntensity: 2 }), 0, 1.58, 0));
        const lumiere = new THREE.PointLight("#ffc56b", 6, 7, 1.6);
        lumiere.position.set(0, 1.5, 0);
        g.add(lumiere);
        g.position.set(x, 0, z);
        return g;
    }
    LIEUX.forEach((_, i) => {
        const a = angleDu(i) + Math.PI / LIEUX.length; // entre deux lieux
        const r = 6.75;
        if (i % 3 === 1) ile.add(lampadaire(Math.sin(a) * 6.5, Math.cos(a) * 6.5));
        else ile.add(sapin(Math.sin(a) * r, Math.cos(a) * r, 0.9 + hasard() * 0.25));
        const a2 = a + 0.2 * (i % 2 ? 1 : -1);
        ile.add(sapin(Math.sin(a2) * 6.95, Math.cos(a2) * 6.95, 0.7 + hasard() * 0.2));
    });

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
       4. Les lieux : chaque projet devient un objet de son univers.
       Chaque objet est construit face à +Z, puis tourné vers l'extérieur de l'île.
       ========================================================================== */
    const MODELES = {
        // RepTrack : barre de traction et barres parallèles
        reptrack(g) {
            g.add(boite(1.8, 0.05, 1.5, "#2b2e33", 0, 0.025, 0.1));
            g.add(cylindre(0.06, 2.0, "#7c8794", -0.75, 1.0, -0.35));
            g.add(cylindre(0.06, 2.0, "#7c8794", 0.75, 1.0, -0.35));
            g.add(barre(0.045, 1.62, "#b9c1cb", 0, 1.95, -0.35));
            [-0.28, 0.28].forEach((x) => {
                const b = barre(0.035, 0.95, "#b9c1cb", x, 0.95, 0.45);
                b.rotation.set(0, Math.PI / 2, Math.PI / 2);
                g.add(b);
                g.add(cylindre(0.04, 0.95, "#7c8794", x, 0.47, 0.1));
                g.add(cylindre(0.04, 0.95, "#7c8794", x, 0.47, 0.8));
            });
        },
        // Stage : petite usine au toit en dents de scie, fenêtres allumées, cheminée qui fume
        stage(g) {
            g.add(boite(1.7, 0.95, 1.15, "#8a8d92", 0, 0.475, 0));
            // Toit en dents de scie : un triangle rectangle « extrudé » sur la profondeur
            const triangle = new THREE.Shape();
            triangle.moveTo(0, 0);
            triangle.lineTo(0.566, 0);
            triangle.lineTo(0.566, 0.36);
            triangle.closePath();
            const dentGeo = new THREE.ExtrudeGeometry(triangle, { depth: 1.15, bevelEnabled: false });
            dentGeo.translate(0, 0, -0.575);
            for (let i = 0; i < 3; i++) g.add(maille(dentGeo, mat("#6b6f76"), -0.85 + i * 0.567, 0.95, 0));
            const fenetre = mat("#ffe0a0", { emissive: "#ffb347", emissiveIntensity: 1.4 });
            [-0.5, 0, 0.5].forEach((x) => g.add(maille(new THREE.BoxGeometry(0.3, 0.26, 0.02), fenetre, x, 0.6, 0.58)));
            g.add(boite(0.34, 0.45, 0.02, "#3a3d42", 0.55, 0.225, 0.58));
            g.add(cylindre(0.13, 1.3, "#6b5a4d", -0.55, 1.2, -0.35));
            const bouffees = [0, 1, 2, 3].map((i) => {
                const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 0), new THREE.MeshStandardMaterial({ color: "#a9a7a3", flatShading: true, transparent: true, opacity: 0.5 }));
                m.position.set(-0.55, 1.9, -0.35);
                g.add(m);
                return { m, phase: i / 4 };
            });
            decor((dt, t) => bouffees.forEach((b) => {
                const p = (t * 0.25 + b.phase) % 1;
                b.m.position.set(-0.55 + p * 0.35, 1.9 + p * 1.3, -0.35 - p * 0.15);
                b.m.scale.setScalar(0.6 + p * 1.6);
                b.m.material.opacity = 0.55 * (1 - p);
            }));
        },
        // Alizon : étal de marché avec auvent rayé et caisses de fruits
        alizon(g) {
            g.add(boite(1.6, 0.65, 0.6, "#8b5a2b", 0, 0.325, 0.1));
            [[-0.75, -0.25], [0.75, -0.25], [-0.75, 0.4], [0.75, 0.4]].forEach(([x, z]) => g.add(cylindre(0.04, 1.55, "#6a4423", x, 0.775, z, 5)));
            for (let i = 0; i < 6; i++) {
                const bande = boite(0.3, 0.05, 0.95, i % 2 ? "#efe6d2" : "#c0533f", -0.75 + i * 0.3, 1.62, 0.12);
                bande.rotation.x = 0.22;
                g.add(bande);
            }
            const enseigne = panneauTexte("Alizon", 1.0, 0.26);
            enseigne.position.set(0, 1.92, -0.2);
            g.add(enseigne);
            [["#e08a2e", -0.45], ["#7fae4a", 0], ["#d64545", 0.45]].forEach(([couleur, x]) => {
                g.add(boite(0.36, 0.14, 0.3, "#a87a4a", x, 0.72, 0.2));
                for (let k = 0; k < 3; k++) g.add(maille(new THREE.IcosahedronGeometry(0.07, 0), mat(couleur), x - 0.1 + k * 0.1, 0.83, 0.2 + (k % 2) * 0.06));
            });
        },
        // Build A Sled : coin de neige, traîneau rouge, bonhomme de neige
        traineau(g) {
            g.add(maille(new THREE.CylinderGeometry(1.15, 1.22, 0.08, 10), mat("#e6ecf2"), 0, 0.04, 0));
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
            luge.position.set(0.25, 0, 0.15);
            luge.rotation.y = -0.5;
            g.add(luge);
            const bonhomme = new THREE.Group();
            bonhomme.add(maille(new THREE.IcosahedronGeometry(0.3, 1), mat("#f4f7fa"), 0, 0.3, 0));
            bonhomme.add(maille(new THREE.IcosahedronGeometry(0.2, 1), mat("#f4f7fa"), 0, 0.72, 0));
            const nez = maille(new THREE.ConeGeometry(0.04, 0.18, 5), mat("#e07b2e"), 0, 0.72, 0.24);
            nez.rotation.x = Math.PI / 2;
            bonhomme.add(nez);
            bonhomme.position.set(-0.55, 0, -0.35);
            g.add(bonhomme);
            const s = sapin(0.6, -0.6, 0.75);
            s.add(maille(new THREE.ConeGeometry(0.2, 0.3, 6), mat("#f4f7fa"), 0, 1.42, 0));
            g.add(s);
        },
        // Microwave Anything : un micro-ondes qui chauffe sur un plan de travail
        microwave(g) {
            g.add(boite(1.3, 0.85, 0.8, "#3a3f47", 0, 0.425, 0));
            g.add(boite(1.36, 0.05, 0.86, "#c9c4ba", 0, 0.875, 0));
            g.add(boite(0.85, 0.52, 0.6, "#d9d9d6", 0, 1.16, 0));
            const vitre = new THREE.MeshStandardMaterial({ color: "#ffcf87", emissive: "#ff9a3c", emissiveIntensity: 1.2, flatShading: true });
            g.add(maille(new THREE.BoxGeometry(0.5, 0.34, 0.02), vitre, -0.1, 1.16, 0.305));
            g.add(boite(0.2, 0.42, 0.02, "#2b2e33", 0.29, 1.16, 0.305));
            g.add(maille(new THREE.IcosahedronGeometry(0.045, 0), mat("#e0453a", { emissive: "#e0453a", emissiveIntensity: 0.6 }), 0.29, 1.05, 0.32));
            const lueur = new THREE.PointLight("#ff9a3c", 2.5, 3.5, 1.8);
            lueur.position.set(-0.1, 1.15, 0.6);
            g.add(lueur);
            decor((dt, t) => {
                const k = 1 + Math.sin(t * 3.2) * 0.3;
                vitre.emissiveIntensity = 1.2 * k;
                lueur.intensity = 2.5 * k;
            });
        },
        // Projets de BUT : un Snake qui tourne sur un plateau de terminal
        but(g) {
            const CASE = 0.24, N = 6;
            g.add(boite(N * CASE + 0.16, 0.08, N * CASE + 0.16, "#15171a", 0, 0.04, 0));
            const pomme = maille(new THREE.IcosahedronGeometry(0.1, 1), mat("#d64545"), 0, 0.2, 0);
            g.add(pomme);
            // Parcours en boucle sur le tour du plateau (comme une partie de Snake)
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
                    const c = chemin[(etape - i + chemin.length * 10) % chemin.length];
                    const [x, z] = versMonde(c);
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
        // Parcours : un poteau indicateur avec les étapes
        parcours(g) {
            g.add(cylindre(0.07, 2.0, "#6a4a30", 0, 1.0, 0, 6));
            [["BTS SIO", 1.7, 0.5], ["BUT Info", 1.38, -0.6], ["Stage", 1.06, 2.4]].forEach(([texte, y, angle]) => {
                const p = panneauTexte(texte, 0.95, 0.24);
                p.position.set(0.42, 0, 0);
                const bras = new THREE.Group();
                bras.add(p);
                const pointe = maille(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 3), mat("#a8814f"), 0.95, 0, 0);
                pointe.rotation.x = Math.PI / 2;
                pointe.rotation.y = Math.PI / 2;
                bras.add(pointe);
                bras.position.y = y;
                bras.rotation.y = angle;
                g.add(bras);
            });
            for (let i = 0; i < 5; i++) {
                const a = i * 1.3;
                g.add(maille(new THREE.IcosahedronGeometry(0.06, 0), mat(i % 2 ? "#e9d9a6" : "#c98bb0"), Math.sin(a) * 0.45, 0.08, Math.cos(a) * 0.45));
            }
        },
        // Contact : une boîte aux lettres, drapeau levé, et un avion en papier qui tourne
        contact(g) {
            g.add(cylindre(0.06, 1.05, "#5a4632", 0, 0.52, 0, 6));
            g.add(boite(0.46, 0.32, 0.7, "#efe6d2", 0, 1.2, 0));
            // Toit arrondi : un cylindre couché, sa moitié basse est cachée dans la boîte
            const toit = maille(new THREE.CylinderGeometry(0.23, 0.23, 0.7, 10), mat("#efe6d2"), 0, 1.36, 0);
            toit.rotation.x = Math.PI / 2;
            g.add(toit);
            g.add(boite(0.36, 0.3, 0.02, "#2b2e33", 0, 1.2, 0.36));
            g.add(boite(0.03, 0.42, 0.04, "#d64545", 0.25, 1.45, -0.1));
            g.add(boite(0.03, 0.14, 0.18, "#d64545", 0.25, 1.6, -0.02));
            // Avion en papier : deux triangles
            const forme = new THREE.BufferGeometry();
            forme.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.22, -0.14, 0.02, -0.12, 0, -0.03, -0.1, 0, 0, 0.22, 0, -0.03, -0.1, 0.14, 0.02, -0.12], 3));
            forme.computeVertexNormals();
            const avion = new THREE.Mesh(forme, new THREE.MeshStandardMaterial({ color: "#f4f1ea", side: THREE.DoubleSide, flatShading: true }));
            avion.castShadow = true;
            g.add(avion);
            const placerAvion = (t) => {
                const a = t * 0.9;
                avion.position.set(Math.cos(a) * 0.75, 1.95 + Math.sin(t * 1.7) * 0.08, Math.sin(a) * 0.75);
                avion.rotation.set(0, -a + Math.PI, -0.35);
            };
            placerAvion(0);
            decor((dt, t) => placerAvion(t));
        }
    };

    // Construction des lieux + marqueurs (anneau au sol et losange qui flotte)
    const lieux3d = LIEUX.map((lieu, i) => {
        const angle = angleDu(i);
        const g = new THREE.Group();
        g.position.set(Math.sin(angle) * RAYON_LIEUX, 0, Math.cos(angle) * RAYON_LIEUX);
        g.rotation.y = angle; // face avant (+Z) tournée vers l'extérieur
        const modele = new THREE.Group();
        MODELES[lieu.id](modele);
        g.add(modele);

        const anneau = new THREE.Mesh(new THREE.RingGeometry(1.18, 1.3, 48), new THREE.MeshBasicMaterial({ color: TURQUOISE.clone(), transparent: true, opacity: 0.5, depthWrite: false }));
        anneau.rotation.x = -Math.PI / 2;
        anneau.position.y = 0.03;
        g.add(anneau);

        const losange = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), new THREE.MeshBasicMaterial({ color: TURQUOISE.clone() }));
        losange.position.y = 2.75;
        losange.scale.y = 1.5;
        g.add(losange);

        // Zone cliquable invisible, plus grande que l'objet (plus facile à viser)
        const zone = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 3, 10), new THREE.MeshBasicMaterial({ visible: false }));
        zone.position.y = 1.5;
        zone.userData.lieu = lieu.id;
        g.add(zone);

        ile.add(g);
        return { id: lieu.id, angle, groupe: g, modele, anneau, losange, zone, levee: 0 };
    });
    const zones = lieux3d.map((l) => l.zone);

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
    perso.add(corps);
    const aDepart = 0.35;
    perso.position.set(Math.sin(aDepart) * RAYON_MARCHE, 0, Math.cos(aDepart) * RAYON_MARCHE);
    perso.rotation.y = aDepart; // regarde la caméra au départ
    scene.add(perso);

    let chemin = [];        // points de passage du personnage
    let regardVers = null;  // ce que le personnage regarde une fois arrivé
    const VITESSE = 3.2;

    const ecartAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a)); // ramène entre -π et π

    // Le personnage fait le tour de l'île par l'extérieur pour ne pas traverser les objets
    function marcherVersLieu(l) {
        const p = perso.position;
        const a0 = Math.atan2(p.x, p.z), r0 = Math.hypot(p.x, p.z);
        chemin = [];
        if (r0 < RAYON_MARCHE - 0.6) {
            // Depuis l'intérieur : sortir par l'espace libre le plus proche entre deux lieux
            const pasAngle = Math.PI * 2 / LIEUX.length;
            const sortie = Math.round((a0 - pasAngle / 2) / pasAngle) * pasAngle + pasAngle / 2;
            chemin.push(new THREE.Vector3(Math.sin(sortie) * RAYON_MARCHE, 0, Math.cos(sortie) * RAYON_MARCHE));
            ajouterArc(sortie, RAYON_MARCHE, l.angle);
        } else {
            ajouterArc(a0, r0, l.angle);
        }
        regardVers = l.groupe.position;
    }
    function ajouterArc(aDebut, rDebut, aFin) {
        const delta = ecartAngle(aFin - aDebut);
        const pas = Math.max(1, Math.ceil(Math.abs(delta) / 0.2));
        for (let i = 1; i <= pas; i++) {
            const a = aDebut + delta * i / pas, r = rDebut + (RAYON_MARCHE - rDebut) * i / pas;
            chemin.push(new THREE.Vector3(Math.sin(a) * r, 0, Math.cos(a) * r));
        }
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

    /* ---------- Caméra : orbite autour de l'île, avec amorti ---------- */
    const cam = {
        az: aDepart, el: 0.42, r: 22, cible: new THREE.Vector3(0, -0.4, 0),
        azVoulu: aDepart, elVoulu: 0.42, rVoulu: 22, cibleVoulue: new THREE.Vector3(0, -0.4, 0),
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
        // Recul assez grand pour que l'île tienne dans l'écran, en largeur comme en hauteur
        const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
        const ancien = cam.rBase;
        cam.rBase = Math.max(7.4 / tan, 9 / (tan * camera.aspect));
        cam.rVoulu *= cam.rBase / ancien;
        cam.r *= cam.rBase / ancien;
        // Le brouillard commence derrière l'île : il n'estompe que la grille et le lointain
        scene.fog.near = cam.rBase + 8;
        scene.fog.far = cam.rBase + 55;
        camera.updateProjectionMatrix();
        calculerDecalage();
    }

    // L'île se centre dans l'espace vraiment libre : entre la liste (à gauche)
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
    // Entrée en scène : la caméra plonge vers l'île (un seul mouvement, sauf si l'animation est réduite)
    if (!reduireMouvements) {
        cam.az = aDepart + 1.3;
        cam.el = 1.15;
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
            cam.rVoulu = THREE.MathUtils.clamp(pincement.r * pincement.d / d, cam.rBase * 0.5, cam.rBase * 1.5);
            return;
        }
        if (glisse) {
            const dx = e.clientX - glisse.x, dy = e.clientY - glisse.y;
            glisse.bouge = Math.max(glisse.bouge, Math.hypot(dx, dy));
            if (glisse.bouge > 6) {
                canvas.classList.add("is-glisse");
                cam.azVoulu = glisse.az - dx * 0.006;
                cam.elVoulu = THREE.MathUtils.clamp(glisse.el + dy * 0.004, 0.25, 1.2);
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
        // Clic sur l'herbe : le personnage s'y rend (en restant sur l'île)
        const sur = raycaster.intersectObject(sol, false)[0];
        if (sur && sur.point.y > -0.05) {
            const p = sur.point;
            const r = Math.hypot(p.x, p.z);
            const max = RAYON_ILE - 0.6;
            if (r > max) p.multiplyScalar(max / r);
            chemin = [new THREE.Vector3(p.x, 0, p.z)];
            regardVers = null;
            fermerLieu();
            masquerAide();
        }
    }

    canvas.addEventListener("wheel", (e) => {
        e.preventDefault();
        cam.rVoulu = THREE.MathUtils.clamp(cam.rVoulu * (1 + e.deltaY * 0.001), cam.rBase * 0.5, cam.rBase * 1.5);
        masquerAide();
    }, { passive: false });

    // Flèches : tourner autour de l'île ; + et - : zoomer (hors champs de saisie et fenêtres ouvertes)
    document.addEventListener("keydown", (e) => {
        if (e.target.closest && e.target.closest("input, textarea, dialog")) return;
        if (e.key === "ArrowLeft") cam.azVoulu -= 0.3;
        else if (e.key === "ArrowRight") cam.azVoulu += 0.3;
        else if (e.key === "+" || e.key === "=") cam.rVoulu = Math.max(cam.rBase * 0.5, cam.rVoulu * 0.9);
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
            l.losange.position.y = 2.75 + (reduireMouvements ? 0 : Math.sin(temps * 2 + i) * 0.1);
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
        allerAuLieu(id) {
            const l = lieux3d.find((x) => x.id === id);
            marcherVersLieu(l);
            cam.azVoulu = cam.az + ecartAngle(l.angle - cam.az);
            cam.rVoulu = cam.rBase * 0.72;
            cam.cibleVoulue.set(Math.sin(l.angle) * RAYON_LIEUX * 0.6, 0.6, Math.cos(l.angle) * RAYON_LIEUX * 0.6);
            calculerDecalage();
        },
        recentrer() {
            cam.rVoulu = cam.rBase;
            cam.cibleVoulue.set(0, -0.4, 0);
            calculerDecalage();
        },
        lancerPaillettes
    };
}

function feuDArtifice() {
    if (scene3d && !reduireMouvements) scene3d.lancerPaillettes();
}
