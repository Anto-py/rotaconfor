export const DUREE_MS = 12 * 60 * 60 * 1000;

export function estRepondu(reponse) {
  return !!reponse && typeof reponse === "object" && Object.prototype.hasOwnProperty.call(reponse, "points");
}

function progressionVide(idPublic) {
  return { version: 1, public: idPublic, derniere_activite: null, reponses: {} };
}

export function creerProgression(idPublic, stockage = globalThis.localStorage, maintenant = () => Date.now()) {
  const cle = "rotaconfor:" + idPublic;
  let enMemoireActive = !stockage;
  let memoire = progressionVide(idPublic);

  function lireStockage() {
    if (enMemoireActive) return;
    try {
      const brut = stockage.getItem(cle);
      if (brut === null || brut === undefined) return;
      const obj = JSON.parse(brut);
      if (!obj || obj.version !== 1 || obj.public !== idPublic) return;
      memoire = {
        version: 1,
        public: idPublic,
        derniere_activite: obj.derniere_activite ?? null,
        reponses: obj.reponses && typeof obj.reponses === "object" ? obj.reponses : {},
      };
    } catch (e) {
      enMemoireActive = true;
    }
  }

  function persister() {
    if (enMemoireActive) return;
    try {
      stockage.setItem(cle, JSON.stringify(memoire));
    } catch (e) {
      enMemoireActive = true;
    }
  }

  function retirer() {
    if (enMemoireActive) return;
    try {
      stockage.removeItem(cle);
    } catch (e) {
      enMemoireActive = true;
    }
  }

  lireStockage();

  return {
    lire() {
      return memoire;
    },
    reponse(id) {
      return memoire.reponses[id];
    },
    enregistrer(id, champs) {
      const ancien = memoire.reponses[id];
      const copie = ancien ? { ...ancien } : {};
      Object.assign(copie, champs);
      memoire = {
        ...memoire,
        derniere_activite: new Date(maintenant()).toISOString(),
        reponses: { ...memoire.reponses, [id]: copie },
      };
      persister();
    },
    existe() {
      return Object.keys(memoire.reponses).length > 0;
    },
    purgerSiExpiree() {
      if (!memoire.derniere_activite) return false;
      const ecart = maintenant() - Date.parse(memoire.derniere_activite);
      if (Number.isFinite(ecart) && ecart > DUREE_MS) {
        memoire = progressionVide(idPublic);
        retirer();
        return true;
      }
      return false;
    },
    effacerTout() {
      memoire = progressionVide(idPublic);
      retirer();
    },
    effacerJeu(ids) {
      const restants = { ...memoire.reponses };
      for (const id of ids) delete restants[id];
      memoire = { ...memoire, reponses: restants };
      persister();
    },
    enMemoire() {
      return enMemoireActive;
    },
  };
}
