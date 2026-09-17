import { test } from "node:test";
import assert from "node:assert/strict";
import { routineStepBounds, hairCareStepBounds, type SkinTimeBudget, type HairTimeBudget } from "../src/domain/beautyTime.js";
import { buildRoutineSchema } from "../src/ai/schemas.js";

const SKIN_TIMES: SkinTimeBudget[] = ["5", "10", "15", "30plus"];
const HAIR_TIMES: HairTimeBudget[] = ["quotidien", "15-30-semaine", "30-60-semaine", "1h-plus-semaine"];

test("routineStepBounds : min <= max pour toute entrée, y compris null", () => {
  for (const t of [...SKIN_TIMES, null]) {
    const b = routineStepBounds(t);
    assert.ok(b.min <= b.max, `${t}: ${b.min}..${b.max}`);
    assert.ok(b.min >= 1);
  }
});

test("routineStepBounds : un temps plus long n'autorise jamais moins d'étapes", () => {
  const bounds = SKIN_TIMES.map(routineStepBounds);
  for (let i = 1; i < bounds.length; i++) {
    assert.ok(bounds[i]!.max >= bounds[i - 1]!.max, `${SKIN_TIMES[i]} devrait autoriser au moins autant d'étapes que ${SKIN_TIMES[i - 1]}`);
  }
});

test("hairCareStepBounds : min <= max sur les trois volets, pour toute entrée y compris null", () => {
  for (const t of [...HAIR_TIMES, null]) {
    const b = hairCareStepBounds(t);
    for (const part of [b.daily, b.weekly, b.washDay]) assert.ok(part.min <= part.max, `${t}: ${part.min}..${part.max}`);
  }
});

test("un temps court borne réellement le schéma de routine, pas juste le prompt", () => {
  const bounds = { matin: routineStepBounds("5"), soir: routineStepBounds("5") };
  const schema = buildRoutineSchema(["a1", "a2"], bounds);
  const tooLong = {
    matin: Array.from({ length: bounds.matin.max + 1 }, () => ({ step: "x", why: "y", adviceIds: [] })),
    soir: [{ step: "x", why: "y", adviceIds: [] }, { step: "x", why: "y", adviceIds: [] }],
  };
  assert.equal(schema.safeParse(tooLong).success, false, "un tableau plus long que le maximum autorisé doit être rejeté");
  const okShape = {
    matin: Array.from({ length: bounds.matin.max }, () => ({ step: "x", why: "y", adviceIds: [] })),
    soir: Array.from({ length: bounds.soir.min }, () => ({ step: "x", why: "y", adviceIds: [] })),
  };
  assert.equal(schema.safeParse(okShape).success, true);
});
