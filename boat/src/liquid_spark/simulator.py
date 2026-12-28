"""A pretend boat that drives a search pattern on a lake."""

import math
import random
from datetime import UTC, datetime

from .vehicle import Reading

METRES_PER_DEGREE = 111_320


class SimulatedBoat:
    SPEED = 1.2  # m/s
    TURN_RATE = 40.0  # degrees per second
    BATTERY_PER_SECOND = 1 / 60  # about 1% a minute while driving
    # Search pattern in metres (east, north) from the start point, repeated forever.
    PATTERN = ((120, 0), (120, 25), (0, 25), (0, 50), (120, 50), (120, 75), (0, 75), (0, 0))

    def __init__(self, lat: float, lng: float) -> None:
        self._lat0, self._lng0 = lat, lng
        self.east = self.north = 0.0
        self.heading, self.battery, self.turbidity = 90.0, 100.0, 15.8
        self.mode = "SEARCH"
        self._target = 0

    def execute(self, command: str) -> None:
        modes = {"stop": "STOPPED", "start": "SEARCH"}
        if command not in modes:
            raise ValueError(f"Unknown command: {command}")
        self.mode = modes[command]

    def update(self, seconds: float) -> None:
        # Small steps, so a slow internet reply does not make the boat jump off its path.
        while seconds > 0:
            step = min(seconds, 0.5)
            seconds -= step
            driving = self.mode == "SEARCH"
            self.battery -= step * self.BATTERY_PER_SECOND * (1 if driving else 0.1)
            if self.battery < 5:
                self.battery = 100.0  # pretend somebody swapped it
            self.turbidity = min(40.0, max(5.0, self.turbidity + random.gauss(0, 0.12)))
            if driving:
                self._drive(step)

    def _drive(self, step: float) -> None:
        east, north = self.PATTERN[self._target]
        d_east, d_north = east - self.east, north - self.north
        if math.hypot(d_east, d_north) < 3:
            self._target = (self._target + 1) % len(self.PATTERN)
            return
        wanted = math.degrees(math.atan2(d_east, d_north))
        turn = (wanted - self.heading + 180) % 360 - 180
        limit = self.TURN_RATE * step
        self.heading = (self.heading + max(-limit, min(limit, turn))) % 360
        self.east += math.sin(math.radians(self.heading)) * self.SPEED * step
        self.north += math.cos(math.radians(self.heading)) * self.SPEED * step

    def reading(self) -> Reading:
        metres_per_lng = METRES_PER_DEGREE * math.cos(math.radians(self._lat0))
        return Reading(
            recorded_at=datetime.now(UTC),
            lat=round(self._lat0 + self.north / METRES_PER_DEGREE, 7),
            lng=round(self._lng0 + self.east / metres_per_lng, 7),
            heading=round(self.heading, 1) % 360,
            speed=self.SPEED if self.mode == "SEARCH" else 0.0,
            battery=round(self.battery, 1),
            turbidity=round(self.turbidity, 1),
            mode=self.mode,
        )
