import pytest
from pydantic import BaseModel

from app.tools.base import BaseTool
from app.tools.registry import (
    DuplicateToolError,
    ToolNotFoundError,
    ToolRegistry,
)


class EchoInput(BaseModel):
    message: str


class EchoTool(BaseTool[EchoInput, dict]):
    name = "echo"
    description = "Echo a message."
    input_model = EchoInput

    async def _run(self, input_data: EchoInput) -> dict:
        return {
            "message": input_data.message,
        }


class SecondTool(BaseTool[EchoInput, dict]):
    name = "second"
    description = "Second test tool."
    input_model = EchoInput

    async def _run(self, input_data: EchoInput) -> dict:
        return {
            "message": input_data.message.upper(),
        }


def test_register_and_get_tool():
    registry = ToolRegistry()
    tool = EchoTool()

    registry.register(tool)

    assert registry.has("echo")
    assert registry.get("echo") is tool
    assert registry.count() == 1


def test_register_many_tools():
    registry = ToolRegistry()

    registry.register_many(
        [
            EchoTool(),
            SecondTool(),
        ]
    )

    assert registry.count() == 2
    assert registry.list_names() == ["echo", "second"]


def test_duplicate_registration_is_rejected():
    registry = ToolRegistry()

    registry.register(EchoTool())

    with pytest.raises(DuplicateToolError):
        registry.register(EchoTool())


def test_unknown_tool_is_rejected():
    registry = ToolRegistry()

    with pytest.raises(ToolNotFoundError):
        registry.get("unknown_tool")


def test_unregister_tool():
    registry = ToolRegistry()

    registry.register(EchoTool())

    assert registry.has("echo")

    registry.unregister("echo")

    assert not registry.has("echo")
    assert registry.count() == 0


@pytest.mark.asyncio
async def test_registry_executes_tool():
    registry = ToolRegistry()

    registry.register(EchoTool())

    result = await registry.execute(
        "echo",
        {
            "message": "Hello Travel AI",
        },
    )

    assert result == {
        "message": "Hello Travel AI",
    }


def test_registry_generates_tool_schemas():
    registry = ToolRegistry()

    registry.register_many(
        [
            EchoTool(),
            SecondTool(),
        ]
    )

    schemas = registry.get_schemas()

    assert len(schemas) == 2

    assert schemas[0]["type"] == "function"
    assert schemas[0]["function"]["name"] == "echo"

    assert schemas[1]["type"] == "function"
    assert schemas[1]["function"]["name"] == "second"


def test_registry_clear():
    registry = ToolRegistry()

    registry.register_many(
        [
            EchoTool(),
            SecondTool(),
        ]
    )

    assert registry.count() == 2

    registry.clear()

    assert registry.count() == 0
    assert registry.list_names() == []