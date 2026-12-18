import test from "node:test";
import assert from "node:assert/strict";
import { validateInputParameters, validateSolution } from "../src/core/validation.js";

test("валидные исходные параметры принимаются", () => {
  assert.deepEqual(
    validateInputParameters({
      ktpLengthMm: 4150,
      ktpWidthMm: 2100,
      jointGapMm: 0,
      groundLeadM: 2.5
    }),
    { valid: true, errors: [] }
  );
});

test("длина и ширина ниже 500 мм отклоняются", () => {
  assert.match(
    validateInputParameters({ ktpLengthMm: 499, ktpWidthMm: 2100, jointGapMm: 0, groundLeadM: 2.5 }).errors[0],
    /Длина/
  );
  assert.match(
    validateInputParameters({ ktpLengthMm: 4150, ktpWidthMm: 499, jointGapMm: 0, groundLeadM: 2.5 }).errors[0],
    /Ширина/
  );
});

test("пустые и нечисловые значения отклоняются", () => {
  for (const value of [NaN, Infinity, -Infinity]) {
    assert.equal(
      validateInputParameters({ ktpLengthMm: value, ktpWidthMm: 2100, jointGapMm: 0, groundLeadM: 2.5 }).valid,
      false
    );
  }
});

test("шов блоков ограничен диапазоном 0–50 мм", () => {
  for (const value of [-0.1, 50.1, NaN]) {
    assert.equal(
      validateInputParameters({ ktpLengthMm: 4150, ktpWidthMm: 2100, jointGapMm: value, groundLeadM: 2.5 }).valid,
      false
    );
  }
  for (const value of [0, 25, 50]) {
    assert.equal(
      validateInputParameters({ ktpLengthMm: 4150, ktpWidthMm: 2100, jointGapMm: value, groundLeadM: 2.5 }).valid,
      true
    );
  }
});

test("длина подводов ЗУ ограничена диапазоном 0–50 м", () => {
  for (const value of [-0.1, 50.1, NaN]) {
    assert.equal(
      validateInputParameters({ ktpLengthMm: 4150, ktpWidthMm: 2100, jointGapMm: 0, groundLeadM: value }).valid,
      false
    );
  }
  for (const value of [0, 2.5, 50]) {
    assert.equal(
      validateInputParameters({ ktpLengthMm: 4150, ktpWidthMm: 2100, jointGapMm: 0, groundLeadM: value }).valid,
      true
    );
  }
});

test("пустое решение и решение без блоков отклоняются", () => {
  assert.equal(validateSolution(null).valid, false);
  assert.equal(validateSolution({ fundL: 4000, fundB: 2000, ktpL: 4150, ktpB: 2100, totalBlocks: 6, placedBlocks: [] }).valid, false);
});

test("структурно корректное решение принимается", () => {
  assert.deepEqual(
    validateSolution({
      fundL: 4360,
      fundB: 2380,
      ktpL: 4150,
      ktpB: 2100,
      totalBlocks: 6,
      placedBlocks: [{ id: "FBS" }]
    }),
    { valid: true, errors: [] }
  );
});
