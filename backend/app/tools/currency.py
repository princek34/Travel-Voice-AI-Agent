from __future__ import annotations

from typing import Any, ClassVar, Optional
from pydantic import BaseModel, Field

from backend.app.tools.base import BaseTool
from backend.app.tools.providers.base import BaseTravelProvider
from backend.app.tools.providers.mock import MockTravelProvider


class CurrencyInput(BaseModel):
    from_currency: str = Field(..., min_length=3, max_length=3, description="Source 3-letter currency code (e.g. 'USD', 'EUR', 'GBP')")
    to_currency: str = Field(..., min_length=3, max_length=3, description="Target 3-letter currency code (e.g. 'JPY', 'INR', 'CAD')")
    amount: float = Field(default=1.0, ge=0.01, description="Amount to convert")


class CurrencyTool(BaseTool[CurrencyInput, dict]):
    """
    Currency conversion and exchange rate calculation tool for multi-currency travel budgets.
    """

    name: ClassVar[str] = "currency_convert"
    description: ClassVar[str] = (
        "Convert monetary budget amounts between global currencies (USD, EUR, GBP, JPY, CAD, AUD, INR) "
        "and fetch real-time or baseline exchange rates."
    )
    input_model: ClassVar[type[BaseModel]] = CurrencyInput
    timeout_seconds: ClassVar[float] = 4.0

    def __init__(self, provider: Optional[BaseTravelProvider] = None) -> None:
        self.provider = provider or MockTravelProvider()

    async def _run(self, input_data: CurrencyInput) -> dict[str, Any]:
        from_curr = input_data.from_currency.upper()
        to_curr = input_data.to_currency.upper()

        payload = {
            "from_currency": from_curr,
            "to_currency": to_curr,
            "amount": input_data.amount,
        }

        raw_res = await self.provider.request("currency", payload)
        rate = float(raw_res.get("rate", 1.0))
        converted = round(input_data.amount * rate, 2)

        return {
            "provider": getattr(self.provider, "name", "mock"),
            "from_currency": from_curr,
            "to_currency": to_curr,
            "original_amount": input_data.amount,
            "exchange_rate": rate,
            "converted_amount": converted,
            "formatted_string": f"{input_data.amount:,.2f} {from_curr} = {converted:,.2f} {to_curr}",
            "summary": f"1 {from_curr} = {rate:.4f} {to_curr}",
            "is_live": getattr(self.provider, "is_live", False),
        }
