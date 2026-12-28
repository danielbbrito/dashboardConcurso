import os
import sqlite3
from contextlib import contextmanager
from datetime import date
from pathlib import Path

import pandas as pd

_RAIZ = Path(__file__).resolve().parent.parent
DB_PATH = os.environ.get("ESTUDOS_DB_PATH", str(_RAIZ / "data" / "estudos.db"))
DB_URL = os.environ.get("ESTUDOS_DB_URL", "")
DB_TOKEN = os.environ.get("ESTUDOS_DB_TOKEN", "")

_SCHEMA = """
CREATE TABLE IF NOT EXISTS disciplinas (
    id          INTEGER PRIMARY KEY,
    nome        TEXT NOT NULL UNIQUE,
    bloco       TEXT NOT NULL CHECK (bloco IN ('basico', 'especifico')),
    itens_prova INTEGER NOT NULL CHECK (itens_prova > 0),
    ordem       INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS registros (
    id            INTEGER PRIMARY KEY,
    data          TEXT NOT NULL,
    disciplina_id INTEGER NOT NULL REFERENCES disciplinas(id),
    feitas        INTEGER NOT NULL CHECK (feitas >= 1),
    acertos       INTEGER NOT NULL CHECK (acertos >= 0),
    chutes        INTEGER NOT NULL DEFAULT 0 CHECK (chutes >= 0),
    chutes_certos INTEGER NOT NULL DEFAULT 0 CHECK (chutes_certos >= 0),
    criado_em     TEXT NOT NULL DEFAULT (datetime('now')),
    comentario    TEXT,
    CHECK (acertos <= feitas),
    CHECK (chutes <= feitas),
    CHECK (chutes_certos <= acertos),
    CHECK (chutes_certos <= chutes)
);

CREATE INDEX IF NOT EXISTS idx_registros_data        ON registros(data);
CREATE INDEX IF NOT EXISTS idx_registros_disciplina  ON registros(disciplina_id);
CREATE INDEX IF NOT EXISTS idx_registros_data_disc   ON registros(data, disciplina_id);

CREATE TABLE IF NOT EXISTS anotacoes (
    disciplina_id INTEGER PRIMARY KEY REFERENCES disciplinas(id),
    texto         TEXT NOT NULL DEFAULT '',
    atualizado_em TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS horas_estudo (
    id        INTEGER PRIMARY KEY,
    data      TEXT NOT NULL,
    horas     REAL NOT NULL CHECK (horas > 0 AND horas <= 24),
    criado_em TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_horas_estudo_data ON horas_estudo(data);

CREATE TABLE IF NOT EXISTS materias (
    id            INTEGER PRIMARY KEY,
    data          TEXT NOT NULL,
    disciplina_id INTEGER NOT NULL REFERENCES disciplinas(id),
    materia       TEXT NOT NULL,
    submateria    TEXT,
    criado_em     TEXT NOT NULL DEFAULT (datetime('now')),
    comentario    TEXT
);

CREATE INDEX IF NOT EXISTS idx_materias_data       ON materias(data);
CREATE INDEX IF NOT EXISTS idx_materias_disciplina ON materias(disciplina_id);

CREATE TABLE IF NOT EXISTS niveis_materias (
    disciplina_id INTEGER NOT NULL REFERENCES disciplinas(id),
    materia       TEXT NOT NULL,
    nivel         TEXT NOT NULL,
    atualizado_em TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (disciplina_id, materia)
);

CREATE TABLE IF NOT EXISTS fila_estudos (
    id            INTEGER PRIMARY KEY,
    posicao       INTEGER NOT NULL CHECK (posicao >= 1),
    disciplina_id INTEGER REFERENCES disciplinas(id),
    horas         REAL NOT NULL DEFAULT 1.0 CHECK (horas > 0),
    atual         INTEGER NOT NULL DEFAULT 0 CHECK (atual IN (0, 1))
);

CREATE TABLE IF NOT EXISTS ciclo_estudos (
    id            INTEGER PRIMARY KEY,
    posicao       INTEGER NOT NULL UNIQUE,
    disciplina_id INTEGER NOT NULL UNIQUE REFERENCES disciplinas(id),
    horas         REAL NOT NULL DEFAULT 1.0 CHECK (horas > 0)
);
"""


def _conectar():
    if DB_URL:
        import libsql_experimental as libsql

        return libsql.connect(DB_URL, auth_token=DB_TOKEN)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


@contextmanager
def get_conn():
    conn = _conectar()
    conn.execute("PRAGMA foreign_keys = ON;")
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def _normalizar(v):
    if isinstance(v, date):
        return v.isoformat()
    return v


def _params_tuple(params):
    if not params:
        return ()
    return tuple(_normalizar(v) for v in params)


def query_rows(conn, sql, params=None):
    cur = conn.execute(sql, _params_tuple(params))
    cols = [d[0] for d in cur.description] if cur.description else []
    return [dict(zip(cols, row)) for row in cur.fetchall()]


def query_df(conn, sql, params=None):
    cur = conn.execute(sql, _params_tuple(params))
    cols = [d[0] for d in cur.description] if cur.description else []
    return pd.DataFrame(cur.fetchall(), columns=cols)


def _migrar_ciclo(conn):
    linhas = conn.execute("PRAGMA table_info(ciclo_estudos)").fetchall()
    colunas = {r[1] for r in linhas}
    if colunas and "horas" not in colunas:
        conn.execute(
            "ALTER TABLE ciclo_estudos ADD COLUMN horas REAL NOT NULL DEFAULT 1.0 CHECK (horas > 0)"
        )


def _migrar_registros(conn):
    linhas = conn.execute("PRAGMA table_info(registros)").fetchall()
    colunas = {r[1] for r in linhas}
    for coluna in ("dificuldade", "materia", "submateria"):
        if coluna not in colunas:
            conn.execute(f"ALTER TABLE registros ADD COLUMN {coluna} TEXT")
    if "comentario" not in colunas:
        conn.execute("ALTER TABLE registros ADD COLUMN comentario TEXT")


def _migrar_materias(conn):
    linhas = conn.execute("PRAGMA table_info(materias)").fetchall()
    colunas = {r[1] for r in linhas}
    if colunas and "comentario" not in colunas:
        conn.execute("ALTER TABLE materias ADD COLUMN comentario TEXT")


def init_db():
    Path(DB_PATH).parent.mkdir(parents=True, exist_ok=True)
    with get_conn() as conn:
        conn.executescript(_SCHEMA)
        _migrar_ciclo(conn)
        _migrar_registros(conn)
        _migrar_materias(conn)
    from .seed import seed_disciplinas

    seed_disciplinas()
