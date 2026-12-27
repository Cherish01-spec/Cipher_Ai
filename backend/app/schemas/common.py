from pydantic import BaseModel, ConfigDict, field_validator


class RequestBody(BaseModel):
    # The original API accepted scalar JSON values in string fields.
    model_config = ConfigDict(coerce_numbers_to_str=True)

    @field_validator("*", mode="before")
    @classmethod
    def scalar(cls, value: object) -> object:
        return str(value).lower() if isinstance(value, bool) else value
