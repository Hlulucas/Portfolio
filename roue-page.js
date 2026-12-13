/* Lucas Hurtrel — Portfolio : la page « La roue aux jetons ».
   Monte la roue (roue.js) et remplit le tableau des chances à partir de la roue elle-même. */
import { creerRoue, tableDesChances, formaterPourcent } from "./roue.js";

creerRoue(document.querySelector("[data-roue]"));

const { lignes, retour } = tableDesChances();
document.querySelector("[data-chances]").innerHTML = lignes.map((l) =>
    "<tr>" +
    '<th scope="row"><span class="roue-pastille" style="--fond:' + l.couleur + ";--encre:" + l.encre + '">' + l.texte + "</span>" + l.nom + "</th>" +
    "<td>" + l.cases + " sur 24</td>" +
    "<td>" + formaterPourcent(l.chance) + "</td>" +
    "<td>" + (l.gain === 0 ? "Rien" : "Mise × " + String(l.gain).replace(".", ",")) + "</td>" +
    "</tr>"
).join("");
document.querySelector("[data-retour-theorique]").textContent = formaterPourcent(retour);
document.querySelector("[data-retour-phrase]").textContent =
    "En moyenne, sur 1 000 jetons misés, la roue en rend " + Math.round(retour * 1000) +
    " : la différence est l'avantage de la maison, comme sur tout jeu de casino.";
