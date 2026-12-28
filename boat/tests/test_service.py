from liquid_spark.cloud import Command, Offline
from liquid_spark.service import BoatService
from liquid_spark.simulator import SimulatedBoat
from liquid_spark.vehicle import Reading


class FakeCloud:
    def __init__(self) -> None:
        self.online = True
        self.finish_fails = False
        self.waiting: list[Command] = []
        self.received: list[Reading] = []
        self.finished: list[tuple[str, bool]] = []

    def _check(self) -> None:
        if not self.online:
            raise Offline("test")

    def send_readings(self, readings: list[Reading]) -> None:
        self._check()
        self.received += readings

    def get_commands(self) -> list[Command]:
        self._check()
        return list(self.waiting)

    def finish(self, command: Command, *, ok: bool = True, note: str | None = None) -> None:
        if self.finish_fails:
            raise Offline("test")
        self.waiting.remove(command)
        self.finished.append((command.type, ok))


def setup() -> tuple[SimulatedBoat, FakeCloud, BoatService]:
    boat, cloud = SimulatedBoat(33.5692, 35.6942), FakeCloud()
    return boat, cloud, BoatService(boat, cloud, now=0)


def drive(service: BoatService, start: int, end: int) -> None:
    for tenth in range(start * 10, end * 10):
        service.tick(tenth / 10)


def test_reports_every_five_seconds() -> None:
    _, cloud, service = setup()
    drive(service, 0, 20)
    assert len(cloud.received) == 4


def test_obeys_stop_within_about_a_second_and_reports_it() -> None:
    boat, cloud, service = setup()
    drive(service, 0, 7)
    cloud.waiting = [Command(1, "stop")]
    drive(service, 7, 9)
    assert boat.mode == "STOPPED"
    assert cloud.finished == [("stop", True)]
    assert cloud.received[-1].mode == "STOPPED"


def test_keeps_driving_and_loses_no_reading_without_internet() -> None:
    boat, cloud, service = setup()
    drive(service, 0, 10)
    cloud.online = False
    east = boat.east
    drive(service, 10, 60)
    assert boat.east > east
    assert len(service.unsent) == 10
    cloud.online = True
    drive(service, 60, 70)
    assert not service.unsent
    assert len(cloud.received) == 14
    assert cloud.received == sorted(cloud.received, key=lambda r: r.recorded_at)


def test_a_command_whose_answer_was_lost_is_answered_later() -> None:
    boat, cloud, service = setup()
    cloud.waiting = [Command(1, "stop")]
    cloud.finish_fails = True
    drive(service, 0, 2)
    assert boat.mode == "STOPPED"
    cloud.finish_fails = False
    drive(service, 2, 8)
    assert cloud.finished == [("stop", True)]


def test_reports_commands_it_does_not_know_as_failed() -> None:
    boat, cloud, service = setup()
    cloud.waiting = [Command(1, "fly"), Command(2, "stop")]
    drive(service, 0, 2)
    assert cloud.finished == [("fly", False), ("stop", True)]
    assert boat.mode == "STOPPED"
