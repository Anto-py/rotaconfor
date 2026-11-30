import { BRIQUES } from "./jeux.js";

const DIFFICULTES = ["facile", "moyen", "difficile", "expert"];

function chaineNonVide(v) {
  return typeof v === "string" && v.trim() !== "";
}

function estObjet(v) {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

function verifierPrompt(prompt, etiquette, erreurs) {
  if (!estObjet(prompt)) {
    erreurs.push(etiquette + " : prompt manquant ou invalide");
    return;
  }
  const cles = Object.keys(prompt);
  for (const b of BRIQUES) {
    if (!cles.includes(b)) erreurs.push(etiquette + " : prompt sans la brique " + b);
    else if (!chaineNonVide(prompt[b])) erreurs.push(etiquette + " : brique " + b + " vide ou invalide");
  }
  if (cles.length !== BRIQUES.length) {
    erreurs.push(etiquette + " : prompt doit avoir exactement les 4 briques " + BRIQUES.join(", "));
  }
}

function verifierCommuns(ex, etiquette, erreurs) {
  if (!chaineNonVide(ex.titre)) erreurs.push(etiquette + " : titre manquant ou invalide");
  if (!DIFFICULTES.includes(ex.difficulte)) {
    erreurs.push(etiquette + " : difficulté invalide (" + String(ex.difficulte) + ")");
  }
}

export function valider(donnees) {
  const erreurs = [];
  if (!estObjet(donnees)) return ["données : objet attendu"];

  if (!estObjet(donnees.public)) {
    erreurs.push("public : objet attendu");
  } else {
    if (!chaineNonVide(donnees.public.id)) erreurs.push("public : id manquant ou invalide");
    if (!chaineNonVide(donnees.public.nom)) erreurs.push("public : nom manquant ou invalide");
  }

  if (!estObjet(donnees.modele)) {
    erreurs.push("modele : objet attendu");
  } else if (!Array.isArray(donnees.modele.briques)) {
    erreurs.push("modele : briques doit être un tableau");
  } else {
    if (donnees.modele.briques.length !== BRIQUES.length) {
      erreurs.push("modele : briques doit contenir exactement 4 briques");
    } else {
      for (let i = 0; i < BRIQUES.length; i++) {
        const b = donnees.modele.briques[i];
        if (!estObjet(b) || b.id !== BRIQUES[i]) {
          erreurs.push("modele : brique " + (i + 1) + " doit être " + BRIQUES[i]);
        }
      }
    }
  }

  if (!Array.isArray(donnees.types_fautes)) {
    erreurs.push("types_fautes : tableau attendu");
  } else {
    donnees.types_fautes.forEach((t, i) => {
      if (!estObjet(t) || !chaineNonVide(t.type) || !chaineNonVide(t.exemple)) {
        erreurs.push("types_fautes[" + i + "] : type et exemple attendus");
      }
    });
  }

  const ids = new Set();

  function verifierIdUnique(ex, etiquette) {
    if (ids.has(ex.id)) erreurs.push(etiquette + " : id en double (" + ex.id + ")");
    else ids.add(ex.id);
  }

  for (const nom of ["chainon", "detective", "saboteur"]) {
    if (!Array.isArray(donnees[nom])) {
      erreurs.push(nom + " : tableau attendu");
    }
  }

  if (Array.isArray(donnees.chainon)) {
    for (const ex of donnees.chainon) {
      const etiquette = "chainon " + (estObjet(ex) && chaineNonVide(ex.id) ? ex.id : "?");
      if (!estObjet(ex) || !chaineNonVide(ex.id)) {
        erreurs.push(etiquette + " : id manquant ou invalide");
        continue;
      }
      verifierIdUnique(ex, etiquette);
      verifierCommuns(ex, etiquette, erreurs);
      verifierPrompt(ex.prompt, etiquette, erreurs);
      if (!chaineNonVide(ex.reponse_a)) erreurs.push(etiquette + " : reponse_a manquante ou invalide");
      if (!chaineNonVide(ex.reponse_b)) erreurs.push(etiquette + " : reponse_b manquante ou invalide");
      if (!chaineNonVide(ex.solution)) erreurs.push(etiquette + " : solution manquante ou invalide");
      if (!BRIQUES.includes(ex.brique_manquante)) {
        erreurs.push(etiquette + " : brique_manquante invalide");
      }
      if (!Array.isArray(ex.extraits)) {
        erreurs.push(etiquette + " : extraits doit être un tableau");
      } else {
        if (ex.extraits.length !== 3) {
          erreurs.push(etiquette + " : " + ex.extraits.length + " extraits, 3 attendus");
        }
        let justes = 0;
        ex.extraits.forEach((e, i) => {
          if (!estObjet(e) || !chaineNonVide(e.texte)) {
            erreurs.push(etiquette + " : extrait " + (i + 1) + " sans texte");
            return;
          }
          if (e.juste === true) justes += 1;
          if (chaineNonVide(ex.reponse_b) && !ex.reponse_b.includes(e.texte)) {
            erreurs.push(etiquette + " : extrait " + (i + 1) + " absent de reponse_b");
          }
          // Le surlignage découpe reponse_b autour de l'extrait : un « | » couperait un tableau en deux.
          if (e.texte.includes("|")) {
            erreurs.push(etiquette + " : extrait " + (i + 1) + " pris dans un tableau, à choisir hors tableau");
          }
        });
        if (justes !== 1) {
          erreurs.push(etiquette + " : " + justes + " extraits justes, un seul attendu");
        }
      }
    }
  }

  if (Array.isArray(donnees.detective)) {
    for (const ex of donnees.detective) {
      const etiquette = "detective " + (estObjet(ex) && chaineNonVide(ex.id) ? ex.id : "?");
      if (!estObjet(ex) || !chaineNonVide(ex.id)) {
        erreurs.push(etiquette + " : id manquant ou invalide");
        continue;
      }
      verifierIdUnique(ex, etiquette);
      verifierCommuns(ex, etiquette, erreurs);
      verifierPrompt(ex.prompt, etiquette, erreurs);
      if (!chaineNonVide(ex.reponse)) erreurs.push(etiquette + " : reponse manquante ou invalide");
      // Exactement un des deux : « invisible » (ce que la réponse ne laissait pas voir) ou « ajouts » (ce que l'IA a ajouté), chacun nourrit l'encadré de leçon.
      const nInvisible = chaineNonVide(ex.invisible) ? 1 : 0;
      const nAjouts = chaineNonVide(ex.ajouts) ? 1 : 0;
      if (nInvisible + nAjouts !== 1) {
        erreurs.push(etiquette + " : un seul des champs invisible ou ajouts attendu, " + (nInvisible + nAjouts) + " trouvé(s)");
      }
    }
  }

  if (Array.isArray(donnees.saboteur)) {
    for (const ex of donnees.saboteur) {
      const etiquette = "saboteur " + (estObjet(ex) && chaineNonVide(ex.id) ? ex.id : "?");
      if (!estObjet(ex) || !chaineNonVide(ex.id)) {
        erreurs.push(etiquette + " : id manquant ou invalide");
        continue;
      }
      verifierIdUnique(ex, etiquette);
      verifierCommuns(ex, etiquette, erreurs);
      if (!chaineNonVide(ex.cadre)) erreurs.push(etiquette + " : cadre manquant ou invalide");
      if (!chaineNonVide(ex.correction)) erreurs.push(etiquette + " : correction manquante ou invalide");
      if (!Array.isArray(ex.prompts)) {
        erreurs.push(etiquette + " : prompts doit être un tableau");
      } else {
        if (ex.prompts.length !== 3) {
          erreurs.push(etiquette + " : " + ex.prompts.length + " prompts, 3 attendus");
        }
        ex.prompts.forEach((p, i) => verifierPrompt(p, etiquette + " prompt " + (i + 1), erreurs));
      }
      if (![1, 2, 3].includes(ex.sabote)) {
        erreurs.push(etiquette + " : sabote doit valoir 1, 2 ou 3");
      }
      if (!estObjet(ex.verdicts)) {
        erreurs.push(etiquette + " : verdicts doit être un objet");
      } else {
        let fautives = 0;
        for (const b of BRIQUES) {
          const v = ex.verdicts[b];
          if (!estObjet(v) || typeof v.fautive !== "boolean") {
            erreurs.push(etiquette + " : verdict " + b + " doit porter fautive booléen");
          } else if (v.fautive) {
            fautives += 1;
          }
        }
        if (fautives === 0) {
          erreurs.push(etiquette + " : aucune brique fautive");
        }
      }
    }
  }

  return erreurs;
}

export async function charger(idPublic, fetchFn = globalThis.fetch) {
  const url = "donnees/" + idPublic + ".json";
  let reponse;
  try {
    reponse = await fetchFn(url);
  } catch (e) {
    throw new Error("Impossible de charger " + url + " : " + e.message);
  }
  if (!reponse || !reponse.ok) {
    throw new Error("Impossible de charger " + url + " (statut " + (reponse && reponse.status) + ")");
  }
  let donnees;
  try {
    donnees = await reponse.json();
  } catch (e) {
    throw new Error("Fichier " + url + " illisible : " + e.message);
  }
  const erreurs = valider(donnees);
  if (erreurs.length > 0) {
    throw new Error("Fichier " + url + " non conforme : " + erreurs.join(" ; "));
  }
  return donnees;
}
