import { test } from "node:test";
import assert from "node:assert/strict";
import { creerProgression, estRepondu, DUREE_MS } from "../js/progression.js";

function stockageFactice() {
  const map = new Map();
  return {
    map,
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(k, v); },
    removeItem(k) { map.delete(k); },
  };
}

function horlogeFactice(depart) {
  let t = depart;
  return {
    now: () => t,
    avancer: (ms) => { t += ms; },
  };
}

const T0 = Date.parse("2026-01-01T00:00:00.000Z");

test("estRepondu exige la clé points", () => {
  assert.equal(estRepondu({ points: 0 }), true);
  assert.equal(estRepondu({ brique: "role" }), false);
  assert.equal(estRepondu(undefined), false);
  assert.equal(estRepondu(null), false);
});

test("enregistrer fusionne et persiste", () => {
  const st = stockageFactice();
  const p = creerProgression("educateurs_cesa", st, () => T0);
  p.enregistrer("C1", { brique: "role" });
  p.enregistrer("C1", { extrait: 1, points: 2 });
  const p2 = creerProgression("educateurs_cesa", st, () => T0);
  assert.deepEqual(p2.reponse("C1"), { brique: "role", extrait: 1, points: 2 });
  assert.equal(p2.existe(), true);
});

test("purge après 12 h + 1 minute", () => {
  const st = stockageFactice();
  const h = horlogeFactice(T0);
  const p = creerProgression("educateurs_cesa", st, () => h.now());
  p.enregistrer("C1", { points: 2 });
  h.avancer(DUREE_MS + 60 * 1000);
  assert.equal(p.purgerSiExpiree(), true);
  assert.equal(p.existe(), false);
});

test("pas de purge à 12 h - 1 minute", () => {
  const st = stockageFactice();
  const h = horlogeFactice(T0);
  const p = creerProgression("educateurs_cesa", st, () => h.now());
  p.enregistrer("C1", { points: 2 });
  h.avancer(DUREE_MS - 60 * 1000);
  assert.equal(p.purgerSiExpiree(), false);
  assert.equal(p.existe(), true);
});

test("stockage en erreur : repli en mémoire", () => {
  const st = {
    getItem() { throw new Error("refusé"); },
    setItem() { throw new Error("refusé"); },
    removeItem() { throw new Error("refusé"); },
  };
  const p = creerProgression("educateurs_cesa", st, () => T0);
  assert.doesNotThrow(() => p.enregistrer("C1", { points: 1 }));
  assert.deepEqual(p.reponse("C1"), { points: 1 });
  assert.equal(p.enMemoire(), true);
});

test("JSON corrompu traité comme progression vide", () => {
  const st = stockageFactice();
  st.setItem("rotaconfor:educateurs_cesa", "{pas du json");
  const p = creerProgression("educateurs_cesa", st, () => T0);
  assert.equal(p.existe(), false);
  assert.deepEqual(p.lire().reponses, {});
});

test("effacerJeu ne touche que les ids donnés", () => {
  const st = stockageFactice();
  const p = creerProgression("educateurs_cesa", st, () => T0);
  p.enregistrer("C1", { points: 2 });
  p.enregistrer("C2", { points: 1 });
  p.enregistrer("D1", { points: 3 });
  p.effacerJeu(["C1", "C2"]);
  const p2 = creerProgression("educateurs_cesa", st, () => T0);
  assert.equal(p2.reponse("C1"), undefined);
  assert.equal(p2.reponse("C2"), undefined);
  assert.deepEqual(p2.reponse("D1"), { points: 3 });
});
