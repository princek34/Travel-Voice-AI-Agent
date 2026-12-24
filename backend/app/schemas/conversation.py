import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field
from backend.app.schemas.itinerary import ItinerarySchema
from backend.app.schemas.tool import ToolCallSchema, ToolResultSchema


class MessageCreate(BaseModel):
    role: str = Field(..., description="user | assistant | system | tool")
    content: str = Field(..., description="Visual text or markdown content")
    spoken_text: Optional[str] = Field(default=None, description="Concise text optimized for TTS")
    tool_calls: Optional[List[ToolCallSchema]] = None
    tool_results: Optional[List[ToolResultSchema]] = None


class MessageRead(BaseModel):
    id: str
    conversation_id: str
    role: str
    content: str
    spoken_text: Optional[str] = None
    tool_calls_json: Optional[List[Dict[str, Any]]] = None
    tool_results_json: Optional[List[Dict[str, Any]]] = None
    created_at: datetime.datetime

    class Config:
        from_attributes = True


class ConversationCreate(BaseModel):
    user_id: Optional[str] = None
    active_trip_id: Optional[str] = None
    title: Optional[str] = "New Travel Planning Session"


class ConversationRead(BaseModel):
    id: str
    user_id: Optional[str] = None
    active_trip_id: Optional[str] = None
    title: str
    status: str
    created_at: datetime.datetime
    updated_at: datetime.datetime
    messages: List[MessageRead] = []

    class Config:
        from_attributes = True


class ChatTurnRequest(BaseModel):
    """
    Inbound user turn via REST API.
    """
    conversation_id: Optional[str] = Field(default=None, description="Active conversation session ID")
    user_id: Optional[str] = Field(default=None, description="User ID if authenticated")
    message: str = Field(..., min_length=1, max_length=2000, description="User text or voice transcript")
    is_voice: bool = Field(default=False, description="Whether prompt originated from microphone input")
    trip_id: Optional[str] = Field(default=None, description="Active trip being planned/modified")


class ChatTurnResponse(BaseModel):
    """
    Outbound response returned to user client.
    """
    conversation_id: str
    message_id: str
    role: str = "assistant"
    visual_content: str = Field(..., description="Rich markdown and explanations")
    spoken_text: str = Field(..., description="Concise spoken summary (max 2-3 sentences for audio playback)")
    tool_calls: List[ToolCallSchema] = Field(default_factory=list)
    tool_results: List[ToolResultSchema] = Field(default_factory=list)
    itinerary: Optional[ItinerarySchema] = Field(default=None, description="Updated structured itinerary if modified")
    active_trip_id: Optional[str] = None
    provider_name: Optional[str] = None
    model_name: Optional[str] = None
    is_live_llm: bool = False


class ConversationSummary(BaseModel):
    id: str
    title: str
    active_trip_id: Optional[str] = None
    message_count: int = 0
    created_at: datetime.datetime
    updated_at: datetime.datetime
