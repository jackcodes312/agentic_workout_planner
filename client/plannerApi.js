export async function requestWorkoutPlan(intake) {
  const response = await fetch("/api/plan-request", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ intake }),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Failed to contact planning endpoint.");
  }

  return result;
}
