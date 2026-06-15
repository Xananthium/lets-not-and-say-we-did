export const DEFAULT_LIMIT = 8;

export function createQuestionnaireState(options = {}) {
  const limit = Number.isInteger(options.limit) && options.limit > 0
    ? options.limit
    : DEFAULT_LIMIT;

  return {
    limit,
    askedCount: 0,
    answers: [],
    complete: false,
    result: null
  };
}

export function normalizeStep(step) {
  if (!step || typeof step !== "object") {
    throw new TypeError("Agent response must be an object.");
  }

  if (step.type === "complete") {
    return {
      type: "complete",
      summary: stringOrEmpty(step.summary),
      payload: step.payload ?? null
    };
  }

  if (step.type === "form") {
    const fields = Array.isArray(step.fields) ? step.fields : [];
    if (fields.length === 0) {
      throw new TypeError("Form steps require at least one field.");
    }

    return {
      type: "form",
      id: requiredId(step.id, "form"),
      prompt: requiredText(step.prompt, "form prompt"),
      fields: fields.map(normalizeField)
    };
  }

  if (step.type === "question") {
    const questionType = step.questionType || "text";
    const normalized = {
      type: "question",
      id: requiredId(step.id, "question"),
      questionType,
      prompt: requiredText(step.prompt, "question prompt"),
      helpText: stringOrEmpty(step.helpText)
    };

    if (questionType === "choice" || questionType === "multi_choice") {
      normalized.options = normalizeOptions(step.options);
    }

    return normalized;
  }

  throw new TypeError(`Unsupported step type: ${step.type}`);
}

export function recordAnswer(state, step, answer) {
  if (state.complete) {
    return state;
  }

  const entry = {
    stepId: step.id,
    prompt: step.prompt,
    answer,
    answeredAt: new Date().toISOString()
  };

  const nextAnswers = [...state.answers, entry];
  const askedCount = state.askedCount + 1;

  return {
    ...state,
    askedCount,
    answers: nextAnswers,
    complete: askedCount >= state.limit
  };
}

export function buildAgentInput(state, leadingAnswers = []) {
  return {
    mode: "guided_questionnaire",
    instruction: "Return one JSON step only: a question, a form, or complete.",
    limit: state.limit,
    askedCount: state.askedCount,
    leadingAnswers,
    answers: state.answers,
    responseShape: {
      type: "question|form|complete",
      questionTypes: ["text", "textarea", "choice", "multi_choice", "email", "url", "number"],
      completionRule: "Return complete when enough information has been gathered."
    }
  };
}

export function createStaticAgent(steps) {
  const queue = [...steps];

  return async () => {
    if (queue.length === 0) {
      return {
        type: "complete",
        summary: "No more questions.",
        payload: {}
      };
    }

    return queue.shift();
  };
}

function normalizeField(field) {
  return {
    id: requiredId(field.id, "field"),
    label: requiredText(field.label, "field label"),
    inputType: field.inputType || "text",
    required: Boolean(field.required),
    options: field.options ? normalizeOptions(field.options) : undefined
  };
}

function normalizeOptions(options) {
  if (!Array.isArray(options) || options.length === 0) {
    throw new TypeError("Choice steps require at least one option.");
  }

  return options.map((option) => {
    if (typeof option === "string") {
      return { value: option, label: option };
    }

    return {
      value: requiredText(option.value, "option value"),
      label: requiredText(option.label ?? option.value, "option label")
    };
  });
}

function requiredId(value, label) {
  const text = requiredText(value, `${label} id`);
  if (!/^[a-zA-Z][a-zA-Z0-9_-]*$/.test(text)) {
    throw new TypeError(`${label} id must start with a letter and contain only letters, numbers, underscores, or hyphens.`);
  }
  return text;
}

function requiredText(value, label) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new TypeError(`${label} is required.`);
  }
  return value.trim();
}

function stringOrEmpty(value) {
  return typeof value === "string" ? value.trim() : "";
}
