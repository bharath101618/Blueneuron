
import os
import sqlite3
import sys

import psycopg
from psycopg.rows import dict_row
from psycopg import sql
from dotenv import load_dotenv


BASE_DIR = os.path.dirname(os.path.abspath(__file__))

load_dotenv(os.path.join(BASE_DIR, ".env"))

DATABASE_URL = os.getenv("DATABASE_URL")

SQLITE_PATH = os.path.join(
    BASE_DIR, "data", "blueneuron.db"
)

TABLES = [
    "users",
    "ponds",
    "disease_detections",
    "water_quality_analyses",
    "pond_analyses",
    "water_readings",
    "alerts",
    "admin_audit_logs",
]

BOOLEAN_COLUMNS = {
    "is_active",
    "is_demo",
    "is_forecast",
    "is_resolved",
}


def connect_neon():
    return psycopg.connect(
        DATABASE_URL,
        row_factory=dict_row,
        connect_timeout=30,
        sslmode="require",
    )


def get_sqlite_rows(cursor, table):
    cursor.execute(f'SELECT * FROM "{table}"')
    return cursor.fetchall()


def migrate_table(sqlite_cursor, table):
    rows = get_sqlite_rows(sqlite_cursor, table)

    print(f"\nChecking table: {table}")
    print(f"SQLite records: {len(rows)}")

    # Check destination before modifying anything.
    conn = connect_neon()

    try:
        with conn.cursor() as cursor:
            cursor.execute(
                sql.SQL("SELECT COUNT(*) AS total FROM {}").format(
                    sql.Identifier(table)
                )
            )
            existing_count = cursor.fetchone()["total"]

            if existing_count == len(rows):
                if not rows:
                    print(f"{table}: already empty; skipped.")
                    return

                cursor.execute(
                    sql.SQL("SELECT id FROM {} ORDER BY id").format(
                        sql.Identifier(table)
                    )
                )
                existing_ids = {
                    row["id"] for row in cursor.fetchall()
                }

                source_ids = {row["id"] for row in rows}

                if existing_ids == source_ids:
                    print(f"{table}: already migrated; skipped.")
                    return

            if existing_count != 0:
                raise RuntimeError(
                    f"{table} contains {existing_count} records "
                    "but does not exactly match the SQLite source. "
                    "Stopping to protect existing data."
                )

            if not rows:
                print(f"{table}: no records to migrate.")
                return

            columns = list(rows[0].keys())

            insert_query = sql.SQL(
                "INSERT INTO {} ({}) VALUES ({})"
            ).format(
                sql.Identifier(table),
                sql.SQL(", ").join(
                    sql.Identifier(column) for column in columns
                ),
                sql.SQL(", ").join(
                    sql.Placeholder() for _ in columns
                ),
            )

            migrated = 0

            for row in rows:
                values = []

                for column in columns:
                    value = row[column]

                    if column in BOOLEAN_COLUMNS and value is not None:
                        value = bool(value)

                    values.append(value)

                cursor.execute(insert_query, values)
                migrated += 1

        # Commit this table independently.
        conn.commit()

        print(
            f"{table}: successfully migrated "
            f"{migrated}/{len(rows)} records."
        )

    except Exception:
        try:
            conn.rollback()
        except Exception:
            pass
        raise

    finally:
        conn.close()


def synchronize_sequences():
    print("\nSynchronizing PostgreSQL ID sequences...")

    conn = connect_neon()

    try:
        with conn.cursor() as cursor:
            for table in TABLES:
                cursor.execute(
                    """
                    SELECT setval(
                        pg_get_serial_sequence(%s, 'id')::regclass,
                        COALESCE(
                            (SELECT MAX(id) FROM public."""
                    + table
                    + """),
                            1
                        ),
                        EXISTS (
                            SELECT 1 FROM public."""
                    + table
                    + """
                        )
                    )
                    """,
                    (f"public.{table}",)
                )

        conn.commit()
        print("ID sequences synchronized.")

    except Exception:
        try:
            conn.rollback()
        except Exception:
            pass
        raise

    finally:
        conn.close()


def verify_migration(sqlite_cursor):
    print("\n========== MIGRATION VERIFICATION ==========")

    conn = connect_neon()

    try:
        with conn.cursor() as cursor:
            all_match = True

            for table in TABLES:
                source_count = len(
                    get_sqlite_rows(sqlite_cursor, table)
                )

                cursor.execute(
                    sql.SQL("SELECT COUNT(*) AS total FROM {}").format(
                        sql.Identifier(table)
                    )
                )

                destination_count = cursor.fetchone()["total"]

                match = source_count == destination_count

                print(
                    f"{table}: SQLite={source_count}, "
                    f"Neon={destination_count}, "
                    f"{'MATCH' if match else 'MISMATCH'}"
                )

                if not match:
                    all_match = False

            if not all_match:
                raise RuntimeError(
                    "Record counts do not match. "
                    "Do not delete the original SQLite database."
                )

            print("\nAll table record counts match.")

    finally:
        conn.close()


def migrate():
    if not DATABASE_URL:
        raise RuntimeError(
            "DATABASE_URL is missing from backend/.env"
        )

    if not os.path.exists(SQLITE_PATH):
        raise FileNotFoundError(
            f"SQLite database not found: {SQLITE_PATH}"
        )

    print("Opening original SQLite database...")

    sqlite_conn = sqlite3.connect(SQLITE_PATH)
    sqlite_conn.row_factory = sqlite3.Row

    try:
        sqlite_cursor = sqlite_conn.cursor()

        # Check all destination tables before starting.
        conn = connect_neon()

        try:
            with conn.cursor() as cursor:
                for table in TABLES:
                    cursor.execute(
                        sql.SQL(
                            "SELECT COUNT(*) AS total FROM {}"
                        ).format(sql.Identifier(table))
                    )

                    count = cursor.fetchone()["total"]

                    print(f"Neon {table}: {count} records")

        finally:
            conn.close()

        print("\nStarting safe table-by-table migration...")

        for table in TABLES:
            migrate_table(sqlite_cursor, table)

        synchronize_sequences()

        verify_migration(sqlite_cursor)

        print("\nMIGRATION COMPLETED SUCCESSFULLY.")

    finally:
        sqlite_conn.close()


if __name__ == "__main__":
    try:
        migrate()
    except Exception as error:
        print("\nMIGRATION STOPPED.")
        print(f"Reason: {error}")
        print(
            "Your original SQLite database has not been modified."
        )
        sys.exit(1)
