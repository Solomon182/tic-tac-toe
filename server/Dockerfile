FROM python:3.12-alpine AS builder

COPY --from=ghcr.io/astral-sh/uv:0.13.8 \
    /uv /uvx /bin/

WORKDIR /app

COPY pyproject.toml uv.lock ./

RUN --mount=type=cache,target=/root/.cache/uv \
    uv sync --locked --no-dev --no-install-project


FROM python:3.12-alpine

WORKDIR /app

COPY --from=builder /app/.venv /app/.venv

COPY main.py __init__.py  ./

ENV PATH="/app/.venv/bin:$PATH"

CMD ["gunicorn", "--bind", "0.0.0.0:5000", "--workers", "1", "main:app"]