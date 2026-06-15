import test from "node:test";
import assert from "node:assert/strict";
import {
  buildAgentInput,
  createQuestionnaireState,
  createStaticAgent,
  normalizeStep,
  recordAnswer
} from "../src/core.js";

test("normalizes a choice question", () => {
  const step = normalizeStep({
    type: "question",
    id: "goal",
    questionType: "choice",
    prompt: "What do you need?",
    options: ["clarity", "speed"]
  });

  assert.equal(step.type, "question");
  assert.deepEqual(step.options, [
    { value: "clarity", label: "clarity" },
    { value: "speed", label: "speed" }
  ]);
});

test("rejects malformed question ids", () => {
  assert.throws(() => normalizeStep({
    type: "question",
    id: "1bad",
    prompt: "Nope"
  }), /id must start/);
});

test("records answers and completes at the configured limit", () => {
  const state = createQuestionnaireState({ limit: 1 });
  const step = normalizeStep({
    type: "question",
    id: "budget",
    prompt: "What is the limit?"
  });

  const next = recordAnswer(state, step, "$500");

  assert.equal(next.complete, true);
  assert.equal(next.answers.length, 1);
  assert.equal(next.answers[0].answer, "$500");
});

test("builds explicit agent input", () => {
  const input = buildAgentInput(createQuestionnaireState({ limit: 3 }), [
    { stepId: "start", prompt: "Start?", answer: "yes" }
  ]);

  assert.equal(input.mode, "guided_questionnaire");
  assert.equal(input.limit, 3);
  assert.equal(input.leadingAnswers.length, 1);
  assert.match(input.instruction, /Return one JSON step/);
});

test("static agent drains into completion", async () => {
  const agent = createStaticAgent([
    { type: "complete", summary: "Done" }
  ]);

  assert.equal((await agent()).summary, "Done");
  assert.equal((await agent()).type, "complete");
});
