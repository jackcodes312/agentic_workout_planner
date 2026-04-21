export function renderWorkoutPlan(container, renderedPlan) {
  if (!renderedPlan || !Array.isArray(renderedPlan.days) || renderedPlan.days.length === 0) {
    container.innerHTML = '<div class="routine-empty">No weekly routine has been generated yet.</div>';
    return;
  }

  const rationale = renderedPlan.rationale
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join("");
  const openQuestions = renderedPlan.openQuestions
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join("");

  container.innerHTML = `
    <div class="routine-summary">
      <p class="routine-summary-title">Programming direction</p>
      <p>${escapeHtml(renderedPlan.programmingDirection || "")}</p>
      <p class="routine-summary-athlete">${escapeHtml(renderedPlan.athleteSummary || "")}</p>
    </div>

    ${rationale ? `<div class="routine-notes"><p class="routine-section-label">Why this split works</p><ul>${rationale}</ul></div>` : ""}

    <div class="routine-grid">
      ${renderedPlan.days.map(renderDayCard).join("")}
    </div>

    ${openQuestions ? `<div class="routine-notes"><p class="routine-section-label">Open questions</p><ul>${openQuestions}</ul></div>` : ""}
  `;
}

function renderDayCard(day) {
  return `
    <article class="routine-card">
      <div class="routine-card-header">
        <p class="routine-day">${escapeHtml(day.dayLabel)}</p>
        <h4>${escapeHtml(day.sessionTitle)}</h4>
        <p class="routine-meta">${escapeHtml(day.focus)} • ${escapeHtml(day.duration)}</p>
      </div>

      <section class="routine-section">
        <p class="routine-section-label">Warm-up</p>
        <ul>${day.warmup.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
      </section>

      ${day.mainBlocks
        .map(
          (block) => `
            <section class="routine-section">
              <p class="routine-section-label">${escapeHtml(block.blockTitle || "Main Block")}</p>
              <div class="exercise-stack">
                ${(Array.isArray(block.exercises) ? block.exercises : [])
                  .map(
                    (exercise) => `
                      <div class="exercise-row">
                        <div>
                          <p class="exercise-name">${escapeHtml(exercise.name || "Exercise")}</p>
                          <p class="exercise-notes">${escapeHtml(exercise.notes || "")}</p>
                        </div>
                        <p class="exercise-prescription">${escapeHtml(
                          `${exercise.sets || ""} x ${exercise.reps || ""} • ${exercise.intensity || ""}`
                        )}</p>
                      </div>
                    `
                  )
                  .join("")}
              </div>
            </section>
          `
        )
        .join("")}

      <section class="routine-section">
        <p class="routine-section-label">Finish</p>
        <ul>${day.finisherOrCooldown.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
      </section>
    </article>
  `;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
