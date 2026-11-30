import { test } from "node:test";
import assert from "node:assert/strict";
import { BRIQUES, JEUX, jeu, jeuSuivant } from "../js/jeux.js";

test("BRIQUES dans l'ordre attendu", () => {
  assert.deepEqual(BRIQUES, ["role", "tache", "contexte", "format"]);
});

test("jeu retrouve par id", () => {
  assert.equal(jeu("saboteur").nom, "Le saboteur");
  assert.equal(jeu("inconnu"), undefined);
});

test("jeuSuivant chaîne vers le détective", () => {
  assert.equal(jeuSuivant("chainon").id, "detective");
});

test("jeuSuivant après le saboteur vaut null", () => {
  assert.equal(jeuSuivant("saboteur"), null);
});
