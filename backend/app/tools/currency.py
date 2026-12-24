from __future__ import annotations

from typing import Any, ClassVar, Optional
from pydantic import BaseModel, Field

from backend.app.tools.base import BaseTool
from backend.app.tools.providers.base import BaseTravelProvider
from backend.app.tools.providers.live import build_verification_meta, fetch_live_exchange_rate
from backend.app.tools.providers.mock import MockTravelProvider


class CurrencyInput(BaseModel):
    from_currency: str = Field(..., min_length=3, max_length=3, description="Source 3-letter currency code (e.g. 'USD', 'EUR', 'GBP')")
    to_currency: str = Field(..., min_length=3, max_length=3, description="Target 3-letter currency code (e.g. 'JPY', 'INR', 'CAD')")
    amount: float = Field(default=1.0, ge=0.01, description="Amount to convert")


class CurrencyTool(BaseTool[CurrencyInput, dict]):
    """
    Currency conversion tool fetching live ECB/Frankfurter or ExchangeRate-API rates
    with explicit provenance metadata and reference fallback.
    """

    name: ClassVar[str] = "currency_convert"
    description: ClassVar[str] = (
        "Convert monetary budget amounts between global currencies (USD, EUR, GBP, JPY, CAD, AUD, INR) "
        "and fetch live verified exchange rates."
    )
    input_model: ClassVar[type[BaseModel]] = CurrencyInput
    timeout_seconds: ClassVar[float] = 6.0

    def __init__(self, provider: Optional[BaseTravelProvider] = None) -> None:
        self.provider = provider
        self._fallback_provider = provider or MockTravelProvider()

    async def _run(self, input_data: CurrencyInput) -> dict[str, Any]:
        from_curr = input_data.from_currency.upper()
        to_curr = input_data.to_currency.upper()

        if self.provider is None:
            live = await fetch_live_exchange_rate(from_curr, to_curr, input_data.amount)
            if live:
                rate = float(live["rate"])
                converted = float(live["converted_amount"])
                return {
                    "provider": "live",
                    "from_currency": from_curr,
                    "to_currency": to_curr,
                    "original_amount": input_data.amount,
                    "exchange_rate": rate,
                    "converted_amount": converted,
                    "formatted_string": f"{input_data.amount:,.2f} {from_curr} = {converted:,.2f} {to_curr}",
                    "summary": f"1 {from_curr} = {rate:.4f} {to_curr}",
                    **{k: live[k] for k in ("is_live", "verification_status", "source_name", "source_url", "last_updated", "verification_note")},
                }

        payload = {
            "from_currency": from_curr,
            "to_currency": to_curr,
            "amount": input_data.amount,
        }

        raw_res = await self._fallback_provider.request("currency", payload)
        rate = float(raw_res.get("rate", 1.0))
        converted = round(input_data.amount * rate, 2)
        is_live = getattr(self._fallback_provider, "is_live", False)

        return {
            "provider": getattr(self._fallback_provider, "name", "mock"),
            "from_currency": from_curr,
            "to_currency": to_curr,
            "original_amount": input_data.amount,
            "exchange_rate": rate,
            "converted_amount": converted,
            "formatted_string": f"{input_data.amount:,.2f} {from_curr} = {converted:,.2f} {to_curr}",
            "summary": f"1 {from_curr} = {rate:.4f} {to_curr}",
            **build_verification_meta(
                is_live=is_live,
                verification_status="live_verified" if is_live else "reference_estimate",
                source_name="Live Provider" if is_live else "Baseline Reference Exchange Rate (Offline Fallback)",
                source_url=f"https://www.xe.com/currencyconverter/convert/?Amount={input_data.amount}&From={from_curr}&To={to_curr}",
                verification_note=(
                    "Fetched live exchange rate."
                    if is_live
                    else "Live FX API unreachable; using baseline reference rate. Confirm exact bank/card rate before paying."
                ),
            ),
        }
