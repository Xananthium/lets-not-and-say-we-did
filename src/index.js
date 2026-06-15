import {
  buildAgentInput,
  createQuestionnaireState,
  normalizeStep,
  recordAnswer
} from "./core.js";

export {
  buildAgentInput,
  createQuestionnaireState,
  createStaticAgent,
  normalizeStep,
  recordAnswer
} from "./core.js";

export class LetsNotQuestionnaire extends EventTarget {
  constructor(root, options) {
    super();

    if (!(root instanceof Element)) {
      throw new TypeError("A DOM root element is required.");
    }

    if (!options || typeof options.agent !== "function") {
      throw new TypeError("Pass an agent(input) function that returns questionnaire JSON.");
    }

    this.root = root;
    this.agent = options.agent;
    this.leadingQuestions = options.leadingQuestions || [];
    this.leadingAnswers = [];
    this.state = createQuestionnaireState({ limit: options.limit });
    this.labels = {
      start: "Begin",
      next: "Next",
      finish: "Finish",
      ...options.labels
    };
  }

  start() {
    if (this.leadingQuestions.length > 0) {
      this.renderLeadingQuestion(0);
      return;
    }

    this.next();
  }

  async next() {
    if (this.state.complete) {
      this.finish({
        summary: "Question limit reached.",
        payload: { answers: this.state.answers }
      });
      return;
    }

    this.renderLoading();
    const agentInput = buildAgentInput(this.state, this.leadingAnswers);
    const step = normalizeStep(await this.agent(agentInput));

    if (step.type === "complete") {
      this.finish(step);
      return;
    }

    if (step.type === "form") {
      this.renderForm(step);
      return;
    }

    this.renderQuestion(step);
  }

  renderLeadingQuestion(index) {
    const question = this.leadingQuestions[index];
    const step = normalizeStep({
      type: "question",
      id: question.id || `leading_${index + 1}`,
      questionType: question.questionType || "text",
      prompt: question.prompt,
      options: question.options
    });

    this.renderQuestion(step, (answer) => {
      this.leadingAnswers.push({
        stepId: step.id,
        prompt: step.prompt,
        answer
      });

      if (index + 1 < this.leadingQuestions.length) {
        this.renderLeadingQuestion(index + 1);
        return;
      }

      this.next();
    });
  }

  renderQuestion(step, onAnswer = null) {
    const field = this.createInput(step);
    const form = this.createShell(step.prompt, step.helpText);

    form.body.append(field.wrapper);
    form.form.addEventListener("submit", (event) => {
      event.preventDefault();
      const answer = field.read();

      if (onAnswer) {
        onAnswer(answer);
        return;
      }

      this.state = recordAnswer(this.state, step, answer);
      this.dispatch("answer", { step, answer, state: this.state });
      this.next();
    });

    this.replace(form.form);
  }

  renderForm(step) {
    const form = this.createShell(step.prompt);
    const fields = step.fields.map((field) => this.createField(field));

    for (const field of fields) {
      form.body.append(field.wrapper);
    }

    form.form.addEventListener("submit", (event) => {
      event.preventDefault();
      const answer = {};

      for (const field of fields) {
        answer[field.id] = field.read();
      }

      this.state = recordAnswer(this.state, step, answer);
      this.dispatch("answer", { step, answer, state: this.state });
      this.next();
    });

    this.replace(form.form);
  }

  renderLoading() {
    const node = document.createElement("div");
    node.className = "lets-not-status";
    node.textContent = "Getting it straight...";
    this.replace(node);
  }

  finish(step) {
    this.state = {
      ...this.state,
      complete: true,
      result: step.payload ?? { answers: this.state.answers }
    };

    const node = document.createElement("section");
    node.className = "lets-not-complete";

    const title = document.createElement("h2");
    title.textContent = "Complete";

    const summary = document.createElement("p");
    summary.textContent = step.summary || "Enough signal gathered.";

    node.append(title, summary);
    this.replace(node);
    this.dispatch("complete", { state: this.state, step });
  }

  createShell(prompt, helpText = "") {
    const form = document.createElement("form");
    form.className = "lets-not-step";

    const title = document.createElement("h2");
    title.textContent = prompt;
    form.append(title);

    if (helpText) {
      const help = document.createElement("p");
      help.className = "lets-not-help";
      help.textContent = helpText;
      form.append(help);
    }

    const body = document.createElement("div");
    body.className = "lets-not-body";
    form.append(body);

    const submit = document.createElement("button");
    submit.type = "submit";
    submit.textContent = this.labels.next;
    form.append(submit);

    return { form, body };
  }

  createInput(step) {
    return this.createField({
      id: step.id,
      label: step.prompt,
      inputType: step.questionType,
      options: step.options,
      required: true
    }, true);
  }

  createField(field, hideLabel = false) {
    const wrapper = document.createElement("label");
    wrapper.className = hideLabel ? "lets-not-field lets-not-field-hidden-label" : "lets-not-field";

    const label = document.createElement("span");
    label.textContent = field.label;
    wrapper.append(label);

    let input;
    if (field.inputType === "textarea") {
      input = document.createElement("textarea");
      input.rows = 5;
    } else if (field.inputType === "choice" || field.inputType === "multi_choice") {
      input = document.createElement("select");
      input.multiple = field.inputType === "multi_choice";
      for (const option of field.options || []) {
        const optionNode = document.createElement("option");
        optionNode.value = option.value;
        optionNode.textContent = option.label;
        input.append(optionNode);
      }
    } else {
      input = document.createElement("input");
      input.type = field.inputType || "text";
    }

    input.name = field.id;
    input.required = field.required;
    wrapper.append(input);

    return {
      id: field.id,
      wrapper,
      read: () => input.multiple
        ? Array.from(input.selectedOptions).map((option) => option.value)
        : input.value
    };
  }

  replace(node) {
    this.root.replaceChildren(node);
  }

  dispatch(name, detail) {
    this.dispatchEvent(new CustomEvent(name, { detail }));
  }
}

export function mountLetsNotQuestionnaire(root, options) {
  const questionnaire = new LetsNotQuestionnaire(root, options);
  questionnaire.start();
  return questionnaire;
}
