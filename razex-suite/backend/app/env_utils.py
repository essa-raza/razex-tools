import os
from pathlib import Path


def load_dotenv(dotenv_path: str | Path | None = None) -> None:
    if dotenv_path:
        paths = [Path(dotenv_path)]
    else:
        backend_env = Path(__file__).resolve().parents[1] / ".env"
        suite_env = Path(__file__).resolve().parents[2] / ".env"
        paths = [backend_env, suite_env]

    for path in paths:
        if not path.exists():
            continue

        for raw_line in path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue

            key, value = line.split("=", 1)
            key = key.strip()
            value = value.strip()

            if value and len(value) >= 2 and value[0] == value[-1] and value[0] in {'"', "'"}:
                value = value[1:-1]

            os.environ.setdefault(key, value)
