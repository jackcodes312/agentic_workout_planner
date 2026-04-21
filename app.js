import { requestWorkoutPlan } from "./client/plannerApi.js";
import { renderWorkoutPlan } from "./client/workoutRenderer.js";

const form = document.getElementById("training-plan-form");
const payloadPreview = document.getElementById("payload-preview");
const briefPreview = document.getElementById("brief-preview");
const llmResponsePreview = document.getElementById("llm-response-preview");
const statusCard = document.getElementById("status-card");
const demoButton = document.getElementById("load-demo-data");
const sendToLlmButton = document.getElementById("send-to-llm");
const routineDisplay = document.getElementById("routine-display");

const STORAGE_KEY = "agentic-workout-planner-intake";
const SUBMISSIONS_KEY = "agentic-workout-planner-submissions";

const checkboxGroups = ["preferredDays", "goals", "equipment", "styles"];
const textFields = [
  "name",
  "experienceLevel",
  "sessionDuration",
  "favoriteMovements",
  "avoidances",
  "motivation",
];

function getCheckboxValues(name) {
  return Array.from(form.querySelectorAll(`input[name="${name}"]:checked`)).map(
    (input) => input.value
  );
}

function getRadioValue(name) {
  return form.querySelector(`input[name="${name}"]:checked`)?.value ?? "";
}

function getTrimmedValue(name) {
  const field = form.elements.namedItem(name);
  return typeof field?.value === "string" ? field.value.trim() : "";
}

function buildPayload() {
  const workoutsPerWeek = Number(getRadioValue("workoutsPerWeek") || 0);

  return {
    submittedAt: new Date().toISOString(),
    profile: {
      name: getTrimmedValue("name"),
      experienceLevel: getTrimmedValue("experienceLevel"),
    },
    constraints: {
      workoutsPerWeek,
      sessionDuration: getTrimmedValue("sessionDuration"),
      preferredDays: getCheckboxValues("preferredDays"),
    },
    goals: getCheckboxValues("goals"),
    equipment: getCheckboxValues("equipment"),
    preferences: {
      trainingStyles: getCheckboxValues("styles"),
      favoriteMovements: getTrimmedValue("favoriteMovements"),
      avoidances: getTrimmedValue("avoidances"),
      motivation: getTrimmedValue("motivation"),
    },
    plannerNotes: buildPlannerNotes(workoutsPerWeek),
  };
}

function buildPlannerNotes(workoutsPerWeek) {
  const preferredDays = getCheckboxValues("preferredDays");
  const goals = getCheckboxValues("goals");
  const equipment = getCheckboxValues("equipment");

  return {
    scheduleConfidence:
      preferredDays.length >= workoutsPerWeek && workoutsPerWeek > 0 ? "high" : "needs-review",
    goalCount: goals.length,
    equipmentProfile:
      equipment.length === 0 ? "unspecified" : equipment.includes("Full gym") ? "full-access" : "limited-access",
    subjectiveContextIncluded: ["favoriteMovements", "avoidances", "motivation"].some(
      (field) => getTrimmedValue(field).length > 0
    ),
  };
}

function renderPayload(payload) {
  payloadPreview.textContent = JSON.stringify(payload, null, 2);
  const submissionCount = getStoredSubmissions().length;

  const hasRequiredFields =
    payload.profile.experienceLevel &&
    payload.constraints.workoutsPerWeek &&
    payload.constraints.sessionDuration;

  statusCard.textContent = hasRequiredFields
    ? `Structured intake captured. This payload is ready for a planning agent. Saved submissions: ${submissionCount}.`
    : "Add experience level, weekly frequency, and session duration to complete the core intake.";
}

function renderPlanningBrief(data) {
  briefPreview.textContent = JSON.stringify(data, null, 2);
}

function renderLlmResponse(data) {
  llmResponsePreview.textContent = JSON.stringify(data, null, 2);
}

function persistFormState() {
  const state = {
    workoutsPerWeek: getRadioValue("workoutsPerWeek"),
  };

  textFields.forEach((name) => {
    state[name] = getTrimmedValue(name);
  });

  checkboxGroups.forEach((name) => {
    state[name] = getCheckboxValues(name);
  });

  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function restoreFormState() {
  const rawState = localStorage.getItem(STORAGE_KEY);

  if (!rawState) {
    renderPayload(buildPayload());
    return;
  }

  try {
    const state = JSON.parse(rawState);

    Object.entries(state).forEach(([name, value]) => {
      if (Array.isArray(value)) {
        value.forEach((entry) => {
          const input = form.querySelector(`input[name="${name}"][value="${entry}"]`);
          if (input) {
            input.checked = true;
          }
        });
        return;
      }

      const radioInput = form.querySelector(`input[name="${name}"][value="${value}"]`);
      if (radioInput) {
        radioInput.checked = true;
        return;
      }

      const field = form.elements.namedItem(name);
      if (field && "value" in field) {
        field.value = value;
      }
    });
  } catch (error) {
    localStorage.removeItem(STORAGE_KEY);
  }

  renderPayload(buildPayload());
}

function getStoredSubmissions() {
  try {
    return JSON.parse(localStorage.getItem(SUBMISSIONS_KEY)) ?? [];
  } catch (error) {
    localStorage.removeItem(SUBMISSIONS_KEY);
    return [];
  }
}

function storeSubmission(payload) {
  const submissions = getStoredSubmissions();
  submissions.push(payload);
  localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify(submissions));
}

function populateDemoData() {
  const demoState = {
    name: "Jordan",
    experienceLevel: "intermediate",
    workoutsPerWeek: "4",
    sessionDuration: "45-60 min",
    preferredDays: ["Monday", "Tuesday", "Thursday", "Saturday"],
    goals: ["Build muscle", "Get stronger", "Move better and stay healthy"],
    equipment: ["Dumbbells", "Barbell and rack", "Resistance bands"],
    styles: ["Strength-focused", "Mobility and recovery"],
    favoriteMovements:
      "I like upper-body lifting, sled pushes, split squats, and a little mobility work at the end.",
    avoidances:
      "Please limit high-impact plyometrics and keep overhead volume moderate because my shoulders get cranky.",
    motivation:
      "I need a plan that feels organized and progressive without being so aggressive that I burn out after two weeks.",
  };

  form.reset();

  Object.entries(demoState).forEach(([name, value]) => {
    if (Array.isArray(value)) {
      value.forEach((entry) => {
        const input = form.querySelector(`input[name="${name}"][value="${entry}"]`);
        if (input) {
          input.checked = true;
        }
      });
      return;
    }

    const radioInput = form.querySelector(`input[name="${name}"][value="${value}"]`);
    if (radioInput) {
      radioInput.checked = true;
      return;
    }

    const field = form.elements.namedItem(name);
    if (field && "value" in field) {
      field.value = value;
    }
  });

  const payload = buildPayload();
  persistFormState();
  renderPayload(payload);
  renderPlanningBrief({
    hint: "Use Send to Anthropic to generate an interpreted brief and model output preview.",
  });
  renderLlmResponse({
    hint: "No model call has been made yet.",
  });
  renderWorkoutPlan(routineDisplay, null);
}

async function sendPayloadToLlm() {
  const payload = buildPayload();

  if (
    !payload.profile.experienceLevel ||
    !payload.constraints.workoutsPerWeek ||
    !payload.constraints.sessionDuration
  ) {
    statusCard.textContent =
      "Complete experience level, workouts per week, and session duration before sending to Anthropic.";
    return;
  }

  statusCard.textContent = "Preparing interpretation and contacting Anthropic...";
  renderPayload(payload);
  renderPlanningBrief({ status: "Building planning brief..." });
  renderLlmResponse({ status: "Awaiting model response..." });
  renderWorkoutPlan(routineDisplay, null);

  try {
    const result = await requestWorkoutPlan(payload);

    renderPlanningBrief(result.interpretedIntake);
    renderLlmResponse({
      requestId: result.requestId,
      model: result.model,
      usage: result.usage,
      reflection: result.reflection,
      plannerOutput: result.plannerOutput,
      promptPreview: result.plannerPromptPreview || null,
      error: result.error || null,
    });
    renderWorkoutPlan(routineDisplay, result.renderedPlan);

    statusCard.textContent = result.error
      ? "Planning prompt is prepared, but the Anthropic API key is not configured yet."
      : "Anthropic planning and reflection completed. The reviewed weekly routine is shown below.";
  } catch (error) {
    renderLlmResponse({
      error: error.message,
    });
    renderWorkoutPlan(routineDisplay, null);
    statusCard.textContent = "The Anthropic call did not complete. Check the API configuration and server logs.";
  }
}

form.addEventListener("input", () => {
  persistFormState();
  renderPayload(buildPayload());
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const payload = buildPayload();
  storeSubmission(payload);
  persistFormState();
  renderPayload(payload);
});

demoButton.addEventListener("click", populateDemoData);
sendToLlmButton.addEventListener("click", sendPayloadToLlm);

restoreFormState();
renderPlanningBrief({
  hint: "The backend will convert the raw intake into a cleaner planning brief before prompting the model.",
});
renderLlmResponse({
  hint: "The backend will return the generated plan, the reflection pass, and any API configuration errors here.",
});
renderWorkoutPlan(routineDisplay, null);
