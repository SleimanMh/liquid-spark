"""The boat's main loop: obey commands, report readings, survive losing the internet."""

import logging
from collections import deque
from typing import Protocol

from .cloud import Command, Offline
from .vehicle import Reading, Vehicle

log = logging.getLogger("boat")

REPORT_EVERY = 5.0  # seconds between readings
CHECK_EVERY = 1.0  # seconds between checks for commands
RETRY_AFTER = 3.0  # seconds to wait after losing the connection
BATCH = 500


class CloudLink(Protocol):
    def send_readings(self, readings: list[Reading]) -> None: ...
    def get_commands(self) -> list[Command]: ...
    def finish(self, command: Command, *, ok: bool = True, note: str | None = None) -> None: ...


class BoatService:
    """Call tick() a few times a second with a clock that only moves forward."""

    def __init__(self, vehicle: Vehicle, cloud: CloudLink, now: float) -> None:
        self._vehicle, self._cloud = vehicle, cloud
        self._last_tick = self._next_report = self._next_check = now
        self._online: bool | None = None
        self.unsent: deque[Reading] = deque(maxlen=20_000)  # about a day without internet

    def tick(self, now: float) -> None:
        self._vehicle.update(now - self._last_tick)
        self._last_tick = now

        if now >= self._next_report:
            self.unsent.append(self._vehicle.reading())
            self._next_report = now + REPORT_EVERY

        if now >= self._next_check:
            try:
                self._obey()
                self._send()
            except Offline as reason:
                if self._online is not False:
                    log.warning("No connection (%s). Saving readings until it returns.", reason)
                self._online = False
                self._next_check = now + RETRY_AFTER
            else:
                if not self._online:
                    log.info("Connected to Supabase")
                self._online = True
                self._next_check = now + CHECK_EVERY

    def _obey(self) -> None:
        # If the connection drops before finish() arrives, the same command comes again.
        # That is safe, because stopping or starting twice changes nothing.
        for command in self._cloud.get_commands():
            try:
                self._vehicle.execute(command.type)
            except ValueError as error:
                self._cloud.finish(command, ok=False, note=str(error))
                continue
            reading = self._vehicle.reading()
            self.unsent.append(reading)  # show the new state right away
            self._cloud.finish(command)
            log.info("Command: %s. The boat is now %s", command.type, reading.mode)

    def _send(self) -> None:
        while self.unsent:
            batch = [self.unsent[i] for i in range(min(BATCH, len(self.unsent)))]
            self._cloud.send_readings(batch)
            for _ in batch:
                self.unsent.popleft()
            last = batch[-1]
            log.info(
                "Sent %d reading(s)  %.5f, %.5f  battery %.0f%%  %s",
                len(batch), last.lat, last.lng, last.battery, last.mode,
            )  # fmt: skip
