"""Starts the simulated boat: python -m liquid_spark"""

import logging
import os
import sys
import time

from dotenv import find_dotenv, load_dotenv

from .cloud import Cloud, SetupError
from .service import BoatService
from .simulator import SimulatedBoat

REQUIRED = ("SUPABASE_URL", "SUPABASE_KEY", "BOAT_EMAIL", "BOAT_PASSWORD", "DEVICE_ID")


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s  %(message)s", datefmt="%H:%M:%S")
    load_dotenv(find_dotenv(usecwd=True))
    missing = [name for name in REQUIRED if not os.getenv(name)]
    if missing:
        sys.exit(f"Missing in .env: {', '.join(missing)}. Copy .env.example to .env and fill it in.")

    cloud = Cloud(*(os.environ[name] for name in REQUIRED))
    boat = SimulatedBoat(float(os.getenv("START_LAT", "33.5692")), float(os.getenv("START_LNG", "35.6942")))
    service = BoatService(boat, cloud, now=time.monotonic())
    logging.info("Simulated boat %s starting. Press Ctrl+C to quit.", os.environ["DEVICE_ID"])
    try:
        while True:
            service.tick(time.monotonic())
            time.sleep(0.1)
    except SetupError as error:
        sys.exit(f"\n{error}")
    except KeyboardInterrupt:
        print("\nBoat switched off.")


if __name__ == "__main__":
    main()
