import test from "node:test";
import assert from "node:assert/strict";
import { BLOCK_TYPES } from "../src/data/fbs-catalog.js";
import { buildLayoutSolution } from "../src/core/calculator.js";

const fbs24 = BLOCK_TYPES.find(block => block.id === "fbs24");
const fbs12 = BLOCK_TYPES.find(block => block.id === "fbs12");

test("средняя опора выбирает один подходящий блок и соблюдает зазоры", () => {
  const sol = buildLayoutSolution(
    4150, 2100, 0, 2.5, "symmetric",
    { combo: [fbs24, fbs12], span: 3560, blockCount: 2, count24: 1, count12: 1 },
    { combo: [fbs24], span: 2380, blockCount: 1, count24: 1, count12: 0 },
    true
  );

  assert.ok(sol);
  assert.equal(sol.centerSupport.blocks.length, 1);
  assert.equal(sol.centerSupport.blocks[0].code, "ФБС 24.4.6-т");
  assert.equal(sol.centerSupport.axis, "horizontal");
  assert.equal(sol.centerSupport.clearance, 590);
  assert.equal(sol.placedBlocks.filter(block => block.isCenterSupport).length, 1);
  assert.equal(sol.totalBlocks, 7);
});

test("при достаточной длине средняя опора состоит из нескольких блоков", () => {
  const sol = buildLayoutSolution(
    5000, 2100, 0, 2.5, "symmetric",
    { combo: [fbs24, fbs24], span: 4760, blockCount: 2, count24: 2, count12: 0 },
    { combo: [fbs24], span: 2380, blockCount: 1, count24: 1, count12: 0 },
    true
  );

  assert.ok(sol);
  assert.equal(sol.centerSupport.blocks.length, 2);
  assert.deepEqual(sol.centerSupport.blocks.map(block => block.code), [
    "ФБС 24.4.6-т", "ФБС 12.4.6-т"
  ]);
  assert.equal(sol.centerSupport.totalLength, 3560);
  assert.equal(sol.centerSupport.clearance, 600);
  assert.equal(sol.placedBlocks.filter(block => block.isCenterSupport).length, 2);
});

test("при большей ширине средняя опора ориентируется вдоль вертикальной оси", () => {
  const sol = buildLayoutSolution(
    2100, 4150, 0, 2.5, "symmetric",
    { combo: [fbs24], span: 2380, blockCount: 1, count24: 1, count12: 0 },
    { combo: [fbs24, fbs12], span: 3560, blockCount: 2, count24: 1, count12: 1 },
    true
  );

  assert.ok(sol);
  assert.equal(sol.centerSupport.axis, "vertical");
  assert.equal(sol.centerSupport.clearance, 590);
  assert.equal(sol.centerSupport.blocks.length, 1);
  assert.equal(sol.centerSupport.w, 400);
  assert.equal(sol.centerSupport.h, 2380);
});

test("средняя опора не создаётся, если нельзя обеспечить два зазора по 500 мм", () => {
  const sol = buildLayoutSolution(
    4150, 2100, 0, 2.5, "symmetric",
    { combo: [fbs12], span: 1180, blockCount: 1, count24: 0, count12: 1 },
    { combo: [fbs24], span: 2380, blockCount: 1, count24: 1, count12: 0 },
    true
  );

  assert.equal(sol, null);
});
