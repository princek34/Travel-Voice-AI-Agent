import pytest
from backend.app.tools.currency import CurrencyTool, CurrencyInput
from backend.app.tools.base import ToolValidationError


@pytest.mark.asyncio
async def test_currency_tool_execution():
    tool = CurrencyTool()
    res = await tool.execute({
        "from_currency": "USD",
        "to_currency": "EUR",
        "amount": 100.0
    })
    
    assert res["from_currency"] == "USD"
    assert res["to_currency"] == "EUR"
    assert res["original_amount"] == 100.0
    assert res["exchange_rate"] > 0
    assert res["converted_amount"] > 0
    assert "formatted_string" in res


@pytest.mark.asyncio
async def test_currency_tool_validation():
    tool = CurrencyTool()
    with pytest.raises(ToolValidationError):
        await tool.execute({
            "from_currency": "US",
            "to_currency": "INVALID",
            "amount": -5.0
        })


def test_currency_tool_schema():
    tool = CurrencyTool()
    schema = tool.get_schema()
    assert schema["type"] == "function"
    assert schema["function"]["name"] == "currency_convert"
