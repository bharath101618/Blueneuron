
import re
import getpass
import sqlite3
from datetime import datetime, timezone

from pwdlib import PasswordHash

from app.database import init_db, get_db_connection


# ==========================================
# CONFIGURATION
# ==========================================

password_hasher = PasswordHash.recommended()


# ==========================================
# INPUT VALIDATION
# ==========================================

def get_valid_email():

    while True:
        email = input("Admin email: ").strip().lower()

        if re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", email):
            return email

        print("Invalid email. Please try again.")


def get_valid_name():

    while True:
        name = input("Admin full name: ").strip()

        if len(name) >= 2 and len(name) <= 100:
            return name

        print("Name must contain 2 to 100 characters.")


def get_valid_password():

    while True:
        password = getpass.getpass(
            "Create admin password: "
        )

        if len(password) < 12:
            print("Admin password must contain at least 12 characters.")
            continue

        if len(password) > 128:
            print("Password cannot exceed 128 characters.")
            continue

        confirmation = getpass.getpass(
            "Confirm admin password: "
        )

        if password != confirmation:
            print("Passwords do not match.")
            continue

        return password


# ==========================================
# CREATE ADMIN ACCOUNT
# ==========================================

def create_admin():

    print("\n==========================================")
    print("       BLUENEURON ADMIN SETUP")
    print("==========================================\n")

    # Initialize database and migrations.
    init_db()

    name = get_valid_name()
    email = get_valid_email()
    password = get_valid_password()

    password_hash = password_hasher.hash(password)

    conn = get_db_connection()

    try:
        cursor = conn.cursor()

        # Do not silently promote an existing farmer.
        cursor.execute(
            "SELECT id, role FROM users WHERE email = ?",
            (email,)
        )

        existing_user = cursor.fetchone()

        if existing_user:
            print("\nAn account with this email already exists.")

            if existing_user["role"] == "admin":
                print("This account is already an administrator.")
            else:
                print(
                    "This email belongs to an existing farmer. "
                    "No account was changed."
                )

            return

        now = datetime.now(timezone.utc).isoformat()

        cursor.execute(
            """
            INSERT INTO users (
                email,
                full_name,
                farm_name,
                farm_location,
                pond_count,
                password_hash,
                role,
                is_active,
                last_login,
                created_at
            )
            VALUES (?, ?, NULL, NULL, 0, ?, 'admin', 1, NULL, ?)
            """,
            (
                email,
                name,
                password_hash,
                now
            )
        )

        admin_id = cursor.lastrowid

        cursor.execute(
            """
            INSERT INTO admin_audit_logs (
                admin_id,
                action,
                target_user_id,
                details,
                created_at
            )
            VALUES (?, ?, ?, ?, ?)
            """,
            (
                admin_id,
                "ADMIN_ACCOUNT_CREATED",
                admin_id,
                "Initial administrator account provisioned.",
                now
            )
        )

        conn.commit()

        print("\n==========================================")
        print("   ADMIN ACCOUNT CREATED SUCCESSFULLY")
        print("==========================================")
        print(f"Admin ID: {admin_id}")
        print(f"Name: {name}")
        print(f"Email: {email}")
        print("Role: admin")
        print("Account Status: Active")
        print("Password: Securely hashed")
        print("==========================================\n")

        print("You can now use the admin login endpoint.")

    except sqlite3.IntegrityError:
        conn.rollback()
        print("Unable to create admin account. Email may already exist.")

    except Exception as error:
        conn.rollback()
        print(f"Admin setup failed: {error}")
        raise

    finally:
        conn.close()


# ==========================================
# MAIN
# ==========================================

if __name__ == "__main__":
    create_admin()
