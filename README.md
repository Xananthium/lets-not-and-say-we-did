# Let's Not and Say We Did

We do not need a chatbot here.

We need the part where the page asks the right question, receives the answer, lets inference think for one clean breath, then comes back with the next useful thing. Maybe that next thing is a multiple-choice question. Maybe it is a full little form. Maybe it is silence because enough has been gathered and the work can begin.

That is this repo.

It is a browser-first questionnaire shell for agent-generated JSON. The person gets a focused interface. The agent gets structured history. Nobody has to pretend a blank chat window is product design.

## What It Does

- Starts with your leading questions
- Enforces a maximum number of total questions
- Sends leading answers and follow-up answers to your inference adapter
- Accepts one JSON step back: `question`, `form`, or `complete`
- Renders that step as real UI
- Emits structured answers and completion events
- Runs without a framework

## Install

From the public repo:

```bash
npm install github:Xananthium/lets-not-and-say-we-did
```

Or point straight at the source while you are wiring a prototype:

```html
<script type="module">
  import { mountLetsNotQuestionnaire } from "./src/index.js";
</script>
```

## The Shape

Your agent returns one step at a time:

```json
{
  "type": "question",
  "id": "site_goal",
  "questionType": "choice",
  "prompt": "What is the page supposed to make true?",
  "options": [
    { "value": "bookings", "label": "More bookings" },
    { "value": "trust", "label": "More trust" }
  ]
}
```

Or a full form:

```json
{
  "type": "form",
  "id": "handoff",
  "prompt": "Give me the pieces I still need.",
  "fields": [
    { "id": "business_name", "label": "Business name", "required": true },
    { "id": "contact_email", "label": "Best email", "inputType": "email", "required": true }
  ]
}
```

Or completion:

```json
{
  "type": "complete",
  "summary": "Enough signal gathered.",
  "payload": {
    "ready": true
  }
}
```

## Wire It Up

```js
import { mountLetsNotQuestionnaire } from "./src/index.js";

mountLetsNotQuestionnaire(document.querySelector("#questionnaire"), {
  limit: 6,
  leadingQuestions: [
    {
      id: "starting_point",
      prompt: "What are we trying to understand first?"
    }
  ],
  agent: async (input) => {
    const response = await fetch("/api/questionnaire/next", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(input)
    });

    return response.json();
  }
});
```

The tool gives your agent this:

```json
{
  "mode": "guided_questionnaire",
  "instruction": "Return one JSON step only: a question, a form, or complete.",
  "limit": 6,
  "askedCount": 2,
  "leadingAnswers": [],
  "answers": []
}
```

The agent gives back one clean object. The page renders it. The user answers. Repeat until the limit is reached or the agent says complete.

No fake conversation. No infinite scroll. No "anything else?" purgatory.

Just the question that earns its place.

## Run the Demo

Open `examples/basic.html` from a local static server:

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080/examples/basic.html`.

## Test

```bash
npm test
```

That runs the Node unit tests and a Playwright browser test against
`examples/basic.html`. To run only the browser proof:

```bash
npm run test:e2e
```

## License

MIT.
