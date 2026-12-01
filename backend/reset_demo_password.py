
from pwdlib import PasswordHash
from app.database import get_db_connection

password_hasher = PasswordHash.recommended()

email = "farmer@blueneuron.ai"

# Visible input for easier VS Code testing
password = input("Enter new demo account password: ").strip()

if len(password) < 8:
    print("Password must contain at least 8 characters.")
    raise SystemExit(1)

hashed_password = password_hasher.hash(password)

conn = get_db_connection()

try:
    cursor = conn.cursor()

    cursor.execute(
        """
        UPDATE users
        SET password_hash = ?
        WHERE email = ?
        """,
        (hashed_password, email)
    )

    if cursor.rowcount == 0:
        print("Demo account not found in database.")
    else:
        conn.commit()
        print("Demo password updated successfully!")

finally:
    conn.close()
