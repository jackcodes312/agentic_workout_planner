import json

from backend.services.intake_interpreter import interpret_intake
from backend.services.anthropic_client import call_anthropic, MissingApiKeyError
from backend.prompts.planner_prompts import build_planning_prompt, build_reflection_prompt


async def run_planner_pipeline(intake: dict) -> dict:
    interpreted_intake = interpret_intake(intake)
    planning_prompt = build_planning_prompt(interpreted_intake)

    try:
        planner_call = await call_anthropic(
            system=planning_prompt["system"],
            user=planning_prompt["user"],
            max_tokens=8000,
        )
    except MissingApiKeyError as e:
        return {
            "requestId": None,
            "model": None,
            "usage": None,
            "interpretedIntake": interpreted_intake,
            "plannerOutput": None,
            "reflection": None,
            "renderedPlan": None,
            "plannerPromptPreview": planning_prompt,
            "error": str(e),
        }

    planner_output = _parse_json_with_fallback(planner_call["text"])
    reflection_prompt = build_reflection_prompt(interpreted_intake, planner_output)

    reflection_call = await call_anthropic(
        system=reflection_prompt["system"],
        user=reflection_prompt["user"],
        max_tokens=2000,
    )
    reflection = _parse_json_with_fallback(reflection_call["text"])

    return {
        "requestId": planner_call["id"],
        "model": planner_call["model"],
        "usage": {
            "input_tokens": (
                int(planner_call["usage"].get("input_tokens", 0))
                + int(reflection_call["usage"].get("input_tokens", 0))
            ),
            "output_tokens": (
                int(planner_call["usage"].get("output_tokens", 0))
                + int(reflection_call["usage"].get("output_tokens", 0))
            ),
            "reflection_input_tokens": int(reflection_call["usage"].get("input_tokens", 0)),
            "reflection_output_tokens": int(reflection_call["usage"].get("output_tokens", 0)),
        },
        "interpretedIntake": interpreted_intake,
        "plannerOutput": planner_output,
        "reflection": reflection,
        "renderedPlan": _build_rendered_plan(planner_output),
        "error": None,
    }


def _parse_json_with_fallback(text: str) -> dict:
    if not text:
        return {"parseError": "Model returned empty response.", "rawText": text}
    stripped = text.strip()
    if stripped.startswith("```"):
        stripped = stripped.split("\n", 1)[-1]
        stripped = stripped.rsplit("```", 1)[0].strip()
    try:
        return json.loads(stripped)
    except (json.JSONDecodeError, TypeError):
        return {"parseError": "Model did not return valid JSON.", "rawText": text}


def _build_rendered_plan(planner_output: dict) -> dict:
    weekly_plan = planner_output.get("weeklyPlan", [])
    if not isinstance(weekly_plan, list):
        weekly_plan = []

    return {
        "athleteSummary": planner_output.get("athleteSummary", "Training plan summary unavailable."),
        "programmingDirection": planner_output.get("programmingDirection", ""),
        "rationale": planner_output.get("rationale", []) if isinstance(planner_output.get("rationale"), list) else [],
        "days": [
            {
                "id": f"{session.get('dayLabel', 'day')}-{i + 1}",
                "dayLabel": session.get("dayLabel", f"Day {i + 1}"),
                "sessionTitle": session.get("sessionTitle", "Training Session"),
                "focus": session.get("focus", ""),
                "duration": session.get("duration", ""),
                "warmup": session.get("warmup", []) if isinstance(session.get("warmup"), list) else [],
                "mainBlocks": session.get("mainBlocks", []) if isinstance(session.get("mainBlocks"), list) else [],
                "finisherOrCooldown": session.get("finisherOrCooldown", []) if isinstance(session.get("finisherOrCooldown"), list) else [],
            }
            for i, session in enumerate(weekly_plan)
        ],
        "openQuestions": planner_output.get("openQuestions", []) if isinstance(planner_output.get("openQuestions"), list) else [],
    }
