import { BRIQUES } from "../jeux.js";
import { pointsDetective } from "../score.js";
import { estRepondu } from "../progression.js";
import { el, texteRiche, brique, comparaison, enTeteExercice, message } from "../ui.js";

const INITIALES = { role: "R", tache: "T", contexte: "C", format: "F" };
const DELAI_SAISIE = 400;

// Enregistrement de secours : fonction à exécuter si la page disparaît pendant le délai.
let enregistrerEnAttente = null;
let pagehideInstalle = false;
function installerPagehide() {
  if (pagehideInstalle) return;
  pagehideInstalle = true;
  window.addEventListener("pagehide", () => {
    if (typeof enregistrerEnAttente === "function") enregistrerEnAttente();
    enregistrerEnAttente = null;
  });
}

function nomsBriques(donnees) {
  const map = new Map();
  for (const b of donnees.modele.briques) map.set(b.id, b.nom);
  return map;
}

function texteVide(texte) {
  return String(texte ?? "").trim() === "";
}

// Affiche l'écran du détective pour l'exercice courant.
export function afficher(conteneur, contexte) {
  // Changement d'exercice pendant une frappe : on enregistre tout de suite.
  if (typeof enregistrerEnAttente === "function") {
    try { enregistrerEnAttente(); } catch { /* ignore */ }
  }
  enregistrerEnAttente = null;
  installerPagehide();

  const { donnees, progression, route } = contexte;
  const exercice = donnees.detective.find((e) => e.id === route.exercice);
  conteneur.replaceChildren();
  const section = el("section", { class: "ecran-detective" });
  conteneur.append(section);
  if (!exercice) {
    section.append(message("Cet exercice n'existe pas", "erreur"));
    return;
  }
  const reponse = progression.reponse(exercice.id);
  const noms = nomsBriques(donnees);

  section.append(enTeteExercice({
    idJeu: "detective",
    exercices: donnees.detective,
    exercice,
    reponses: progression.lire().reponses,
  }));

  section.append(el("p", { class: "consigne" },
    "Voici la réponse de l'IA. Retrouve le prompt qui l'a produite."));

  section.append(el("div", { class: "reponse-ia" }, texteRiche(exercice.reponse)));

  let etape = 1;
  if (reponse && reponse.revele === true) {
    etape = estRepondu(reponse) ? 3 : 2;
  }

  if (etape === 1) {
    etape1(section, exercice, noms, reponse, progression, conteneur, contexte);
  } else if (etape === 2) {
    etape2(section, exercice, noms, reponse, progression, conteneur, contexte);
  } else {
    etatRepondu(section, exercice, noms, reponse, donnees);
  }
}

// Saisie initiale : tableau de quatre chaînes dans l'ordre de BRIQUES.
function saisieInitiale(reponse) {
  const saisie = reponse && Array.isArray(reponse.saisie) ? reponse.saisie : [];
  return BRIQUES.map((_, i) => (typeof saisie[i] === "string" ? saisie[i] : ""));
}

// État 1 : reconstitution du prompt.
function etape1(section, exercice, noms, reponse, progression, conteneur, contexte) {
  section.append(el("p", { class: "consigne" },
    "Pour chaque brique, écris ce que tu devines du prompt."));

  const saisies = saisieInitiale(reponse);
  const zones = [];

  for (let i = 0; i < BRIQUES.length; i++) {
    const id = BRIQUES[i];
    const nom = noms.get(id) || id;
    const idChamp = `saisie-${exercice.id}-${id}`;
    const zone = el("textarea", {
      id: idChamp,
      class: "champ-brique__saisie",
      rows: "3",
    });
    zone.value = saisies[i] || "";
    zones.push(zone);

    const label = el("label", { class: "champ-brique__label", for: idChamp },
      el("span", { class: "brique__pastille", "aria-hidden": "true" }, INITIALES[id] || "?"),
      el("span", { class: "brique__nom" }, nom),
    );

    section.append(el("div", { class: "champ-brique champ-brique--" + id }, label, zone));
  }

  const actions = el("div", { class: "actions" });
  const boutonReveler = el("button", { type: "button", class: "retro-btn", disabled: true },
    "Révéler le prompt");
  actions.append(boutonReveler);
  section.append(actions);

  function valeursCourantes() {
    return zones.map((z) => z.value);
  }

  // Révéler devient actif dès qu'UN champ contient du texte (une brique non trouvée reste permise).
  function rafraichirBouton() {
    boutonReveler.disabled = zones.every((z) => z.value.trim() === "");
  }

  let minuteur = null;

  function annulerMinuteur() {
    if (minuteur !== null) {
      clearTimeout(minuteur);
      minuteur = null;
    }
  }

  function enregistrerSaisieMaintenant() {
    progression.enregistrer(exercice.id, { saisie: valeursCourantes() });
  }

  zones.forEach((zone) => {
    zone.addEventListener("input", () => {
      rafraichirBouton();
      annulerMinuteur();
      enregistrerEnAttente = enregistrerSaisieMaintenant;
      minuteur = setTimeout(() => {
        minuteur = null;
        enregistrerSaisieMaintenant();
        enregistrerEnAttente = null;
      }, DELAI_SAISIE);
    });
  });

  boutonReveler.addEventListener("click", () => {
    annulerMinuteur();
    enregistrerEnAttente = null;
    progression.enregistrer(exercice.id, { saisie: valeursCourantes(), revele: true });
    afficher(conteneur, contexte);
  });

  rafraichirBouton();
}

// Construit le contenu d'un panneau de prompt (quatre briques).
function panneauPrompt(exercice, noms, saisie, marquerVides) {
  const enfants = [];
  for (let i = 0; i < BRIQUES.length; i++) {
    const id = BRIQUES[i];
    const nom = noms.get(id) || id;
    const texte = saisie ? saisie[i] : "";
    const vide = texteVide(texte);
    const affichage = vide ? "(vide)" : texte;
    const node = brique(id, nom, affichage);
    if (vide && marquerVides) {
      node.classList.add("brique--vide");
    }
    enfants.push(node);
  }
  return el("div", { class: "prompt-detective" }, enfants);
}

// Comparaison, autocorrection et encadré, communs aux états 2 et 3.
// En lecture seule, les cases reflètent la réponse enregistrée et sont toutes désactivées.
// Retourne lire() : { cases, bonus } tels qu'affichés.
function correction(section, exercice, noms, reponse, lectureSeule) {
  const saisie = saisieInitiale(reponse);
  section.append(comparaison(
    [
      { etiquette: "Ma version", contenu: panneauPrompt(exercice, noms, saisie, true) },
      { etiquette: "L'original", contenu: panneauPrompt(exercice, noms, BRIQUES.map((id) => exercice.prompt[id]), false) },
    ],
    { actif: 1, libelle: "Ma version et l'original" },
  ).element);

  const enregistrees = lectureSeule && Array.isArray(reponse.cases) ? reponse.cases : [];
  const fieldset = el("fieldset", { class: "autocorrection" },
    el("legend", {}, "Autocorrection : coche les briques dont tu avais l'idée essentielle."));
  const inputs = BRIQUES.map((id, i) => {
    const nom = noms.get(id) || id;
    const vide = texteVide(saisie[i]);
    const input = el("input", {
      type: "checkbox",
      disabled: vide || lectureSeule,
      checked: !vide && enregistrees[i] === true,
    });
    fieldset.append(el("label", { class: "case" },
      input,
      el("span", { class: "brique__pastille brique__pastille--" + id, "aria-hidden": "true" }, INITIALES[id]),
      el("span", {}, vide ? `Brique non trouvée : ${nom}` : `J'avais l'idée essentielle : ${nom}`),
    ));
    return { input, vide };
  });
  section.append(fieldset);

  const inputBonus = el("input", { type: "checkbox", disabled: lectureSeule, checked: lectureSeule && reponse.bonus === true });
  section.append(el("div", { class: "encadre-invisible" },
    el("h2", {}, "Ce que la réponse ne laissait pas voir"),
    el("p", {}, texteRiche(exercice.invisible)),
    el("label", { class: "case" }, inputBonus, el("span", {}, "Je l'avais soupçonné")),
  ));

  return () => ({
    cases: inputs.map(({ input, vide }) => !vide && input.checked),
    bonus: inputBonus.checked,
  });
}

// État 2 : autocorrection.
function etape2(section, exercice, noms, reponse, progression, conteneur, contexte) {
  const lire = correction(section, exercice, noms, reponse, false);
  const valider = el("button", { type: "button", class: "retro-btn" }, "Valider");
  valider.addEventListener("click", () => {
    const { cases, bonus } = lire();
    const points = pointsDetective({ cases, bonus });
    progression.enregistrer(exercice.id, { cases, bonus, points });
    afficher(conteneur, contexte);
  });
  section.append(el("div", { class: "actions" }, valider));
}

// État 3 : lecture seule.
function etatRepondu(section, exercice, noms, reponse, donnees) {
  const { cases } = correction(section, exercice, noms, reponse, true)();
  const nombre = cases.filter(Boolean).length;
  section.append(el("p", { class: "rappel-choix" },
    `Tu avais l'idée essentielle de ${nombre} ${nombre <= 1 ? "brique" : "briques"} sur 4.`));

  const index = donnees.detective.findIndex((e) => e.id === exercice.id);
  const suivant = donnees.detective[index + 1];
  const lien = suivant
    ? el("a", { class: "retro-btn", href: `#detective/${suivant.id}` }, "Exercice suivant")
    : el("a", { class: "retro-btn", href: "#detective/fin" }, "Voir mon bilan");
  section.append(el("div", { class: "actions" }, lien));
}
