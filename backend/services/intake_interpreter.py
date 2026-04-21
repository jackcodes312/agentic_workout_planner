def interpret_intake(intake: dict) -> dict:
    goals = ensure_list(intake.get("goals"))
    equipment = ensure_list(intake.get("equipment"))
    preferred_days = ensure_list(intake.get("constraints", {}).get("preferredDays"))
    training_styles = ensure_list(intake.get("preferences", {}).get("trainingStyles"))
    workouts_per_week = int(intake.get("constraints", {}).get("workoutsPerWeek") or 0)
    session_duration = intake.get("constraints", {}).get("sessionDuration", "unspecified")
    inferred_priority = infer_priority(goals)

    return {
        "athleteProfile": {
            "name": intake.get("profile", {}).get("name", "Unknown athlete"),
            "experienceLevel": intake.get("profile", {}).get("experienceLevel", "unspecified"),
            "primaryObjective": inferred_priority["primaryObjective"],
            "secondaryObjectives": inferred_priority["secondaryObjectives"],
        },
        "practicalConstraints": {
            "workoutsPerWeek": workouts_per_week,
            "sessionDuration": session_duration,
            "preferredDays": preferred_days,
            "scheduleFit": (
                "enough preferred days selected"
                if len(preferred_days) >= workouts_per_week
                else "planner should distribute sessions carefully and may need flexible days"
            ),
            "equipmentAccess": equipment if equipment else ["unspecified"],
        },
        "trainingPreferences": {
            "favoriteMovements": intake.get("preferences", {}).get("favoriteMovements", "none provided"),
            "avoidances": intake.get("preferences", {}).get("avoidances", "none provided"),
            "motivation": intake.get("preferences", {}).get("motivation", "none provided"),
            "preferredStyles": training_styles if training_styles else ["unspecified"],
        },
        "planningSignals": {
            "goals": goals,
            "recoveryBias": "higher" if "Mobility and recovery" in training_styles else "standard",
            "impactPreference": "low-impact preferred" if "Low impact" in training_styles else "standard tolerance",
            "equipmentComplexity": (
                "broad exercise library available"
                if "Full gym" in equipment
                else "exercise selection should respect limited setup"
            ),
            "volumeTolerance": infer_volume_tolerance(
                intake.get("profile", {}).get("experienceLevel"), workouts_per_week
            ),
        },
        "rawIntake": intake,
    }


def infer_priority(goals: list) -> dict:
    if not goals:
        return {"primaryObjective": "general fitness", "secondaryObjectives": []}
    return {"primaryObjective": goals[0], "secondaryObjectives": goals[1:]}


def infer_volume_tolerance(experience_level: str, workouts_per_week: int) -> str:
    if experience_level == "beginner":
        return "caution: requested frequency may be ambitious" if workouts_per_week >= 5 else "conservative"
    if experience_level == "advanced":
        return "higher"
    return "moderate-to-high" if workouts_per_week >= 5 else "moderate"


def ensure_list(value) -> list:
    return value if isinstance(value, list) else []
