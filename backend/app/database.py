
import sqlite3
import os


# ==========================================
# DATABASE CONFIGURATION
# ==========================================

DB_PATH = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
    "data",
    "blueneuron.db"
)


def get_db_connection():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)

    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")

    return conn


# ==========================================
# DATABASE MIGRATION HELPER
# ==========================================

def add_column_if_missing(cursor, table, column, definition):
    cursor.execute(f"PRAGMA table_info({table})")

    existing_columns = [
        row["name"] for row in cursor.fetchall()
    ]

    if column not in existing_columns:
        cursor.execute(
            f"ALTER TABLE {table} ADD COLUMN {column} {definition}"
        )

        print(f"[Database Migration] Added {table}.{column}")


# ==========================================
# USER / ADMIN MIGRATION
# ==========================================

def migrate_user_table(cursor):

    cursor.execute("PRAGMA table_info(users)")

    columns = {
        row["name"] for row in cursor.fetchall()
    }

    if not columns:
        raise RuntimeError("Users table does not exist.")

    add_column_if_missing(
        cursor, "users", "role",
        "TEXT NOT NULL DEFAULT 'farmer'"
    )

    add_column_if_missing(
        cursor, "users", "is_active",
        "INTEGER NOT NULL DEFAULT 1"
    )

    add_column_if_missing(
        cursor, "users", "last_login",
        "TEXT"
    )

    cursor.execute("""
        UPDATE users
        SET role = 'farmer'
        WHERE role IS NULL OR role NOT IN ('farmer', 'admin')
    """)

    cursor.execute("""
        UPDATE users
        SET is_active = 1
        WHERE is_active IS NULL
    """)

    print("[Database Migration] User roles enabled.")
    print("[Database Migration] Account status tracking enabled.")
    print("[Database Migration] Login tracking enabled.")


# ==========================================
# ADMIN AUDIT LOG TABLE
# ==========================================

def create_admin_audit_table(cursor):

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS admin_audit_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            admin_id INTEGER,
            action TEXT NOT NULL,
            target_user_id INTEGER,
            details TEXT,
            created_at TEXT NOT NULL,

            FOREIGN KEY (admin_id)
                REFERENCES users(id)
                ON DELETE SET NULL,

            FOREIGN KEY (target_user_id)
                REFERENCES users(id)
                ON DELETE SET NULL
        )
    """)

    print("[Database] Admin audit logs enabled.")


# ==========================================
# WATER QUALITY TABLE MIGRATION
# ==========================================

def migrate_water_quality_table(cursor):

    cursor.execute("PRAGMA table_info(water_quality_analyses)")
    columns = cursor.fetchall()

    if not columns:
        return

    column_info = {
        row["name"]: row for row in columns
    }

    required_columns = [
        "id",
        "user_id",
        "pond_id",
        "ph",
        "temperature",
        "dissolved_oxygen",
        "ammonia",
        "nitrite",
        "nitrate",
        "salinity",
        "alkalinity",
        "hardness",
        "overall_status",
        "risk_level",
        "critical_count",
        "warning_count",
        "parameter_results",
        "recommendations",
        "created_at"
    ]

    missing_columns = [
        name for name in required_columns
        if name not in column_info
    ]

    if missing_columns:
        raise RuntimeError(
            "Water quality database is missing columns: "
            + ", ".join(missing_columns)
        )

    # Old parameters are no longer collected.
    legacy_columns = [
        "ammonia",
        "nitrite",
        "nitrate",
        "alkalinity"
    ]

    migration_needed = any(
        column_info[name]["notnull"] == 1
        for name in legacy_columns
    )

    if not migration_needed:
        print(
            "[Database Migration] Water quality table already updated."
        )
        return

    print(
        "[Database Migration] Updating water quality table..."
    )

    # IMPORTANT:
    # hardness is nullable in the database so old records
    # without hardness can be preserved.
    #
    # New API submissions still require hardness through
    # the Pydantic request model in pond.py.

    cursor.execute("""
        CREATE TABLE water_quality_analyses_new (
            id INTEGER PRIMARY KEY AUTOINCREMENT,

            user_id INTEGER NOT NULL,
            pond_id INTEGER NOT NULL,
            pond_name TEXT,

            ph REAL NOT NULL,
            temperature REAL NOT NULL,
            dissolved_oxygen REAL NOT NULL,

            ammonia REAL,
            nitrite REAL,
            nitrate REAL,

            salinity REAL NOT NULL,
            alkalinity REAL,

            hardness REAL,

            overall_status TEXT NOT NULL,
            risk_level TEXT NOT NULL,

            critical_count INTEGER DEFAULT 0,
            warning_count INTEGER DEFAULT 0,

            parameter_results TEXT NOT NULL,
            recommendations TEXT NOT NULL,

            created_at TEXT NOT NULL,

            FOREIGN KEY (user_id)
                REFERENCES users(id)
                ON DELETE CASCADE,

            FOREIGN KEY (pond_id)
                REFERENCES ponds(id)
                ON DELETE CASCADE
        )
    """)

    # Preserve every existing record and its original ID.
    cursor.execute("""
        INSERT INTO water_quality_analyses_new (
            id,
            user_id,
            pond_id,
            pond_name,
            ph,
            temperature,
            dissolved_oxygen,
            ammonia,
            nitrite,
            nitrate,
            salinity,
            alkalinity,
            hardness,
            overall_status,
            risk_level,
            critical_count,
            warning_count,
            parameter_results,
            recommendations,
            created_at
        )
        SELECT
            id,
            user_id,
            pond_id,
            pond_name,
            ph,
            temperature,
            dissolved_oxygen,
            ammonia,
            nitrite,
            nitrate,
            salinity,
            alkalinity,
            hardness,
            overall_status,
            risk_level,
            critical_count,
            warning_count,
            parameter_results,
            recommendations,
            created_at
        FROM water_quality_analyses
    """)

    cursor.execute(
        "DROP TABLE water_quality_analyses"
    )

    cursor.execute("""
        ALTER TABLE water_quality_analyses_new
        RENAME TO water_quality_analyses
    """)

    print("[Database Migration] Ammonia is now nullable.")
    print("[Database Migration] Legacy columns are nullable.")
    print("[Database Migration] Hardness storage enabled.")
    print("[Database Migration] Existing records preserved.")


# ==========================================
# INITIALIZE DATABASE
# ==========================================

def init_db():

    conn = get_db_connection()
    cursor = conn.cursor()

    try:

        # ======================================
        # 1. USERS / FARMERS / ADMIN
        # ======================================

        cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE NOT NULL,
            full_name TEXT NOT NULL,
            farm_name TEXT,
            farm_location TEXT,
            pond_count INTEGER DEFAULT 4,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'farmer'
                CHECK(role IN ('farmer', 'admin')),
            is_active INTEGER NOT NULL DEFAULT 1,
            last_login TEXT,
            created_at TEXT NOT NULL
        )
        """)

        migrate_user_table(cursor)

        # ======================================
        # 1A. ADMIN AUDIT LOGS
        # ======================================

        create_admin_audit_table(cursor)

        # ======================================
        # 2. PONDS
        # ======================================

        cursor.execute("""
        CREATE TABLE IF NOT EXISTS ponds (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            name TEXT NOT NULL,
            location TEXT,
            area_sqm REAL DEFAULT 2500,
            species TEXT DEFAULT 'Pacific White Shrimp (L. vannamei)',
            doc INTEGER DEFAULT 45,
            population INTEGER DEFAULT 120000,
            density_per_sqm REAL DEFAULT 48.0,
            status TEXT DEFAULT 'Good',
            created_at TEXT NOT NULL,

            FOREIGN KEY (user_id)
                REFERENCES users(id)
                ON DELETE CASCADE
        )
        """)

        add_column_if_missing(
            cursor,
            "ponds",
            "user_id",
            "INTEGER REFERENCES users(id) ON DELETE CASCADE"
        )

        # ======================================
        # 3. SHRIMP DISEASE DETECTIONS
        # ======================================

        cursor.execute("""
        CREATE TABLE IF NOT EXISTS disease_detections (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            pond_id INTEGER NOT NULL,
            pond_name TEXT,
            image_path TEXT NOT NULL,
            image_url TEXT NOT NULL,
            predicted_condition TEXT NOT NULL,
            confidence REAL NOT NULL,
            guidance TEXT,
            is_demo BOOLEAN DEFAULT 0,
            created_at TEXT NOT NULL,

            FOREIGN KEY (user_id)
                REFERENCES users(id)
                ON DELETE CASCADE,

            FOREIGN KEY (pond_id)
                REFERENCES ponds(id)
                ON DELETE CASCADE
        )
        """)

        add_column_if_missing(
            cursor,
            "disease_detections",
            "user_id",
            "INTEGER REFERENCES users(id) ON DELETE SET NULL"
        )

        # ======================================
        # 4. WATER QUALITY ANALYSES
        # ======================================

        cursor.execute("""
        CREATE TABLE IF NOT EXISTS water_quality_analyses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,

            user_id INTEGER NOT NULL,
            pond_id INTEGER NOT NULL,
            pond_name TEXT,

            ph REAL NOT NULL,
            temperature REAL NOT NULL,
            dissolved_oxygen REAL NOT NULL,

            ammonia REAL,
            nitrite REAL,
            nitrate REAL,

            salinity REAL NOT NULL,
            alkalinity REAL,

            hardness REAL,

            overall_status TEXT NOT NULL,
            risk_level TEXT NOT NULL,

            critical_count INTEGER DEFAULT 0,
            warning_count INTEGER DEFAULT 0,

            parameter_results TEXT NOT NULL,
            recommendations TEXT NOT NULL,

            created_at TEXT NOT NULL,

            FOREIGN KEY (user_id)
                REFERENCES users(id)
                ON DELETE CASCADE,

            FOREIGN KEY (pond_id)
                REFERENCES ponds(id)
                ON DELETE CASCADE
        )
        """)

        migrate_water_quality_table(cursor)

        # ======================================
        # 5. LEGACY TABLES
        # ======================================

        cursor.execute("""
        CREATE TABLE IF NOT EXISTS pond_analyses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            pond_id INTEGER,
            pond_name TEXT,
            image_path TEXT NOT NULL,
            image_url TEXT NOT NULL,
            category TEXT NOT NULL,
            confidence REAL NOT NULL,
            probabilities TEXT,
            explanation TEXT,
            recommendations TEXT,
            is_demo BOOLEAN DEFAULT 0,
            created_at TEXT NOT NULL,
            FOREIGN KEY (pond_id) REFERENCES ponds(id)
        )
        """)

        cursor.execute("""
        CREATE TABLE IF NOT EXISTS water_readings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            pond_id INTEGER,
            timestamp TEXT NOT NULL,
            ph REAL NOT NULL,
            dissolved_oxygen REAL NOT NULL,
            ammonia REAL NOT NULL,
            temperature REAL NOT NULL,
            salinity REAL NOT NULL,
            is_forecast BOOLEAN DEFAULT 0,
            FOREIGN KEY (pond_id) REFERENCES ponds(id)
        )
        """)

        # ======================================
        # 6. ALERTS
        # ======================================

        cursor.execute("""
        CREATE TABLE IF NOT EXISTS alerts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            pond_id INTEGER,
            pond_name TEXT,
            severity TEXT NOT NULL,
            title TEXT NOT NULL,
            message TEXT NOT NULL,
            created_at TEXT NOT NULL,
            is_resolved BOOLEAN DEFAULT 0,

            FOREIGN KEY (pond_id)
                REFERENCES ponds(id)
                ON DELETE CASCADE
        )
        """)

        # ======================================
        # 7. DATABASE INDEXES
        # ======================================

        indexes = [
            """
            CREATE INDEX IF NOT EXISTS idx_ponds_user
            ON ponds(user_id)
            """,
            """
            CREATE INDEX IF NOT EXISTS idx_water_analysis_user
            ON water_quality_analyses(user_id)
            """,
            """
            CREATE INDEX IF NOT EXISTS idx_water_analysis_pond
            ON water_quality_analyses(pond_id)
            """,
            """
            CREATE INDEX IF NOT EXISTS idx_water_analysis_created
            ON water_quality_analyses(created_at)
            """,
            """
            CREATE INDEX IF NOT EXISTS idx_disease_user
            ON disease_detections(user_id)
            """,
            """
            CREATE INDEX IF NOT EXISTS idx_disease_pond
            ON disease_detections(pond_id)
            """,
            """
            CREATE INDEX IF NOT EXISTS idx_disease_created
            ON disease_detections(created_at)
            """,
            """
            CREATE INDEX IF NOT EXISTS idx_users_role
            ON users(role)
            """,
            """
            CREATE INDEX IF NOT EXISTS idx_users_active
            ON users(is_active)
            """,
            """
            CREATE INDEX IF NOT EXISTS idx_users_last_login
            ON users(last_login)
            """,
            """
            CREATE INDEX IF NOT EXISTS idx_admin_audit_admin
            ON admin_audit_logs(admin_id)
            """,
            """
            CREATE INDEX IF NOT EXISTS idx_admin_audit_created
            ON admin_audit_logs(created_at)
            """
        ]

        for sql in indexes:
            cursor.execute(sql)

        # ======================================
        # 8. COMMIT
        # ======================================

        conn.commit()

        print("------------------------------------------")
        print("[Database] BlueNeuron database initialized.")
        print("[Database] Farmer registration enabled.")
        print("[Database] User roles enabled.")
        print("[Database] Account status tracking enabled.")
        print("[Database] Login tracking enabled.")
        print("[Database] Admin audit logs enabled.")
        print("[Database] Pond management enabled.")
        print("[Database] Five-parameter water quality enabled.")
        print("[Database] Water hardness storage enabled.")
        print("[Database] Disease detection records enabled.")
        print("[Database] Demo data seeding disabled.")
        print("------------------------------------------")

    except Exception as exc:
        conn.rollback()
        print(f"[Database Error] {exc}")
        raise

    finally:
        conn.close()
