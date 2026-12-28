"""What every boat must be able to do, whether simulated or real."""

from dataclasses import dataclass
from datetime import datetime
from typing import Protocol


@dataclass(frozen=True)
class Reading:
    recorded_at: datetime
    lat: float
    lng: float
    heading: float  # degrees, 0 = north
    speed: float  # m/s
    battery: float  # percent
    turbidity: float  # NTU
    mode: str  # SEARCH or STOPPED


class Vehicle(Protocol):
    """The simulator implements this now. The Pixhawk version will implement it next."""

    def update(self, seconds: float) -> None:
        """Advances by this much time. A real boat has nothing to do here."""

    def execute(self, command: str) -> None:
        """Carries out a command. Raises ValueError if the boat does not know it."""

    def reading(self) -> Reading:
        """Measures everything now."""
