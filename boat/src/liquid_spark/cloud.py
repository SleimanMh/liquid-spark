"""Talks to Supabase: sends readings and collects commands."""

from collections.abc import Sequence
from dataclasses import asdict, dataclass
from typing import Any

import requests

from .vehicle import Reading


class Offline(Exception):
    """No internet, or Supabase is not answering. Worth trying again."""


class SetupError(Exception):
    """Something is configured wrong. Trying again will not help."""


@dataclass(frozen=True)
class Command:
    id: int
    type: str


class Cloud:
    def __init__(self, url: str, key: str, email: str, password: str, device_id: str) -> None:
        self._url = url.rstrip("/")
        self._key, self._email, self._password = key, email, password
        self._device_id = device_id
        self._http = requests.Session()
        self._token: str | None = None

    def send_readings(self, readings: Sequence[Reading]) -> None:
        rows = [
            {**asdict(r), "device_id": self._device_id, "recorded_at": r.recorded_at.isoformat()}
            for r in readings
        ]
        # A batch may arrive twice when the connection drops, so the database skips repeats.
        self._call(
            "/rest/v1/telemetry?on_conflict=device_id,recorded_at",
            rows,
            prefer="resolution=ignore-duplicates,return=minimal",
        )

    def get_commands(self) -> list[Command]:
        rows = self._call("/rest/v1/rpc/claim_commands", {"p_device": self._device_id}) or []
        return [Command(id=row["id"], type=row["type"]) for row in rows]

    def finish(self, command: Command, *, ok: bool = True, note: str | None = None) -> None:
        self._call("/rest/v1/rpc/finish_command", {"p_id": command.id, "p_ok": ok, "p_note": note})

    def _post(self, path: str, body: Any, headers: dict[str, str]) -> requests.Response:
        try:
            reply = self._http.post(
                self._url + path, json=body, headers={"apikey": self._key, **headers}, timeout=5
            )
        except requests.RequestException as error:
            raise Offline(type(error).__name__) from error
        if reply.status_code >= 500 or reply.status_code == 429:
            raise Offline(f"Supabase answered {reply.status_code}")
        return reply

    def _log_in(self) -> str:
        reply = self._post(
            "/auth/v1/token?grant_type=password", {"email": self._email, "password": self._password}, {}
        )
        if not reply.ok:
            raise SetupError(
                "The boat could not log in. Check SUPABASE_KEY, BOAT_EMAIL and BOAT_PASSWORD in .env.\n"
                f"  Supabase said: {reply.text[:200]}"
            )
        return str(reply.json()["access_token"])

    def _call(self, path: str, body: Any, prefer: str | None = None) -> Any:
        reply = self._authorized(path, body, prefer)
        if reply.status_code == 401:  # a login lasts about an hour, so log in again
            self._token = None
            reply = self._authorized(path, body, prefer)
        if not reply.ok:
            raise SetupError(
                "Supabase refused the request. Check that DEVICE_ID is linked to this boat's email.\n"
                f"  Supabase said: {reply.text[:300]}"
            )
        return reply.json() if reply.content else None

    def _authorized(self, path: str, body: Any, prefer: str | None) -> requests.Response:
        if self._token is None:
            self._token = self._log_in()
        headers = {"Authorization": f"Bearer {self._token}"}
        if prefer:
            headers["Prefer"] = prefer
        return self._post(path, body, headers)
