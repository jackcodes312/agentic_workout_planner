import anthropic as anthropic_sdk
from backend.config.env import ANTHROPIC_API_KEY, ANTHROPIC_MODEL


class MissingApiKeyError(Exception):
    pass


async def call_anthropic(system: str, user: str, max_tokens: int = 1400) -> dict:
    if not ANTHROPIC_API_KEY:
        raise MissingApiKeyError(
            "ANTHROPIC_API_KEY is not configured. Add it to your .env file."
        )

    client = anthropic_sdk.AsyncAnthropic(api_key=ANTHROPIC_API_KEY)

    response = await client.messages.create(
        model=ANTHROPIC_MODEL,
        max_tokens=max_tokens,
        system=system,
        messages=[{"role": "user", "content": user}],
    )

    text = "\n\n".join(
        block.text for block in response.content if block.type == "text"
    )

    return {
        "id": response.id,
        "model": response.model,
        "usage": {
            "input_tokens": response.usage.input_tokens,
            "output_tokens": response.usage.output_tokens,
        },
        "text": text,
    }
