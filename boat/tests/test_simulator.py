import pytest

from liquid_spark.simulator import SimulatedBoat


def test_stays_inside_the_search_area() -> None:
    boat = SimulatedBoat(33.5692, 35.6942)
    for _ in range(5000):
        boat.update(1)
        assert -5 < boat.east < 125
        assert -5 < boat.north < 80


def test_readings_fit_the_database_limits() -> None:
    boat = SimulatedBoat(33.5692, 35.6942)
    for _ in range(3000):
        boat.update(5)
        reading = boat.reading()
        assert 0 <= reading.heading < 360
        assert 0 <= reading.battery <= 100
        assert reading.turbidity >= 0


def test_stop_holds_position_and_start_moves_again() -> None:
    boat = SimulatedBoat(33.5692, 35.6942)
    boat.update(10)
    boat.execute("stop")
    stopped = boat.reading()
    boat.update(60)
    assert (boat.reading().lat, boat.reading().lng) == (stopped.lat, stopped.lng)
    assert boat.reading().speed == 0

    boat.execute("start")
    boat.update(10)
    assert (boat.reading().lat, boat.reading().lng) != (stopped.lat, stopped.lng)


def test_refuses_unknown_commands() -> None:
    with pytest.raises(ValueError, match="Unknown command: fly"):
        SimulatedBoat(0, 0).execute("fly")
