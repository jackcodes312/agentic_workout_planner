import json


def build_planning_prompt(interpreted_intake: dict) -> dict:
    return {
        "system": " ".join([
            "You are a careful strength and conditioning planning assistant.",
            "Use the user's constraints as hard rules whenever possible.",
            "Use the subjective preferences to personalize exercise choices and coaching tone.",
            "Do not claim medical certainty. Respect avoidances and recovery constraints.",
            "Return valid JSON only with no markdown fences or extra commentary.",
        ]),
        "user": "\n".join([
            "Create a first-pass weekly training plan from this interpreted intake.",
            "Return JSON with this exact top-level shape:",
            json.dumps(_get_plan_json_shape(), indent=2),
            "Requirements:",
            "- weeklyPlan must contain exactly the requested number of workout days when possible.",
            "- Use preferred days when they are available and plausible.",
            "- Each session should include title, focus, duration, warmup, mainBlocks, and finisherOrCooldown.",
            "- mainBlocks must be an array of objects with blockTitle and exercises.",
            "- Each exercise should have name, sets, reps, intensity, and notes.",
            "- Add rationale explaining why the split fits the user.",
            "- Add openQuestions when the intake leaves meaningful ambiguity.",
            "",
            json.dumps(interpreted_intake, indent=2),
        ]),
    }


def build_reflection_prompt(interpreted_intake: dict, planner_output: dict) -> dict:
    return {
        "system": " ".join([
            "You are a skeptical training-plan reviewer.",
            "Evaluate plausibility, safety, schedule fit, and consistency with the user's stated preferences.",
            "Return valid JSON only.",
        ]),
        "user": "\n".join([
            "Review this generated workout plan against the intake.",
            "Return JSON with this exact shape:",
            json.dumps(_get_reflection_json_shape(), indent=2),
            "Focus on contradictions, overreach, frequency mismatches, equipment mismatches, unsafe progressions, and ignored user preferences.",
            "",
            "Interpreted intake:",
            json.dumps(interpreted_intake, indent=2),
            "",
            "Generated plan:",
            json.dumps(planner_output, indent=2),
        ]),
    }


def _get_plan_json_shape() -> dict:
    return {
        "athleteSummary": "string",
        "programmingDirection": "string",
        "rationale": ["string"],
        "weeklyPlan": [
            {
                "dayLabel": "Monday",
                "sessionTitle": "Upper Strength",
                "focus": "string",
                "duration": "45-60 min",
                "warmup": ["string"],
                "mainBlocks": [
                    {
                        "blockTitle": "Primary Strength",
                        "exercises": [
                            {
                                "name": "Incline dumbbell press",
                                "sets": "3",
                                "reps": "8-10",
                                "intensity": "RPE 7",
                                "notes": "string",
                            }
                        ],
                    }
                ],
                "finisherOrCooldown": ["string"],
            }
        ],
        "openQuestions": ["string"],
    }


def _get_reflection_json_shape() -> dict:
    return {
        "plausibility": "strong | mixed | weak",
        "summary": "string",
        "issues": [
            {
                "severity": "high | medium | low",
                "category": "schedule | equipment | recovery | safety | preferences | structure",
                "description": "string",
            }
        ],
        "validatedStrengths": ["string"],
        "recommendedAdjustments": ["string"],
    }
