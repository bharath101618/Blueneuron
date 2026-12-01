
import os
import re
import sqlite3
from datetime import datetime, timedelta, timezone
from typing import Optional

import jwt
from pwdlib import PasswordHash
from dotenv import load_dotenv

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field

from ..database import get_db_connection


# ==========================================
# CONFIGURATION
# ==========================================

BACKEND_DIR = os.path.dirname(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
)

load_dotenv(os.path.join(BACKEND_DIR, ".env"))

SECRET_KEY = os.getenv("JWT_SECRET_KEY")

if not SECRET_KEY or len(SECRET_KEY) < 32:
    raise RuntimeError(
        "Set a secure JWT_SECRET_KEY of at least 32 characters "
        "in backend/.env"
    )

ALGORITHM = "HS256"

ACCESS_TOKEN_EXPIRE_MINUTES = int(
    os.getenv("JWT_EXPIRE_MINUTES", "60")
)

if ACCESS_TOKEN_EXPIRE_MINUTES <= 0:
    raise RuntimeError("JWT_EXPIRE_MINUTES must be positive.")

password_hasher = PasswordHash.recommended()
security = HTTPBearer(auto_error=False)

router = APIRouter(
    prefix="/api",
    tags=["Authentication"]
)


# ==========================================
# REQUEST MODELS
# ==========================================

class RegisterRequest(BaseModel):
    email: str
    full_name: str = Field(min_length=2, max_length=100)
    password: str = Field(min_length=8, max_length=128)

    farm_name: Optional[str] = Field(
        default="My Shrimp Farm",
        max_length=150
    )

    farm_location: Optional[str] = Field(
        default=None,
        max_length=200
    )

    pond_count: int = Field(default=4, ge=1, le=100)


class LoginRequest(BaseModel):
    email: str
    password: str = Field(min_length=1, max_length=128)


class ProfileUpdateRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    farm_name: Optional[str] = Field(default=None, max_length=150)
    farm_location: Optional[str] = Field(default=None, max_length=200)
    pond_count: int = Field(ge=1, le=100)



class AdminProfileUpdateRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: str = Field(min_length=5, max_length=254)


class AdminChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=12, max_length=128)


class ForgotPasswordRequest(BaseModel):
    email: str


class PondCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)

    location: Optional[str] = Field(
        default=None,
        max_length=200
    )

    area_sqm: float = Field(default=2500, gt=0, le=1000000)

    species: str = Field(
        default="Pacific White Shrimp (L. vannamei)",
        max_length=150
    )

    doc: int = Field(default=0, ge=0, le=365)

    population: int = Field(default=120000, ge=0)

    density_per_sqm: float = Field(default=48.0, gt=0, le=10000)


# ==========================================
# HELPER FUNCTIONS
# ==========================================

def normalize_email(email: str) -> str:
    return email.strip().lower()


def validate_email(email: str) -> str:
    email = normalize_email(email)

    pattern = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"

    if not re.match(pattern, email):
        raise HTTPException(
            status_code=422,
            detail="Please enter a valid email address."
        )

    return email


def get_user_by_id(user_id: int):

    conn = get_db_connection()

    try:
        cursor = conn.cursor()

        cursor.execute(
            """
            SELECT
                id,
                email,
                full_name,
                farm_name,
                farm_location,
                pond_count,
                role,
                is_active,
                last_login,
                created_at
            FROM users
            WHERE id = ?
            """,
            (user_id,)
        )

        return cursor.fetchone()

    finally:
        conn.close()


def get_user_by_email(email: str):

    conn = get_db_connection()

    try:
        cursor = conn.cursor()

        cursor.execute(
            "SELECT * FROM users WHERE email = ?",
            (email,)
        )

        return cursor.fetchone()

    finally:
        conn.close()


def serialize_user(user):

    if user is None:
        return None

    return {
        "id": user["id"],
        "email": user["email"],
        "full_name": user["full_name"],
        "farm_name": user["farm_name"],
        "farm_location": user["farm_location"],
        "pond_count": user["pond_count"],
        "role": user["role"],
        "is_active": bool(user["is_active"]),
        "last_login": user["last_login"],
        "created_at": user["created_at"],
    }


def update_last_login(user_id: int):

    now = datetime.now(timezone.utc).isoformat()

    conn = get_db_connection()

    try:
        cursor = conn.cursor()

        cursor.execute(
            """
            UPDATE users
            SET last_login = ?
            WHERE id = ?
            """,
            (now, user_id)
        )

        conn.commit()

    finally:
        conn.close()


def record_admin_action(
    admin_id: int,
    action: str,
    target_user_id: Optional[int] = None,
    details: Optional[str] = None
):
    """
    Records administrative activity.
    """

    conn = get_db_connection()

    try:
        cursor = conn.cursor()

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
                action,
                target_user_id,
                details,
                datetime.now(timezone.utc).isoformat()
            )
        )

        conn.commit()

    finally:
        conn.close()


def verify_password(plain_password: str, password_hash: str) -> bool:

    try:
        return password_hasher.verify(
            plain_password,
            password_hash
        )
    except Exception:
        return False


# ==========================================
# JWT TOKEN GENERATION
# ==========================================

def create_access_token(user_id: int):

    now = datetime.now(timezone.utc)

    payload = {
        "sub": str(user_id),
        "iat": now,
        "exp": now + timedelta(
            minutes=ACCESS_TOKEN_EXPIRE_MINUTES
        )
    }

    return jwt.encode(
        payload,
        SECRET_KEY,
        algorithm=ALGORITHM
    )


# ==========================================
# TOKEN VALIDATION
# ==========================================

def get_authenticated_user(
    credentials: Optional[HTTPAuthorizationCredentials] =
        Depends(security)
):

    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Please log in to continue.",
            headers={"WWW-Authenticate": "Bearer"}
        )

    if credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=401,
            detail="Invalid authentication scheme."
        )

    try:
        payload = jwt.decode(
            credentials.credentials,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )

        subject = payload.get("sub")

        if not subject:
            raise jwt.InvalidTokenError("Missing user ID")

        user_id = int(subject)

    except (jwt.InvalidTokenError, ValueError, TypeError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Your session is invalid or expired. Please log in again.",
            headers={"WWW-Authenticate": "Bearer"}
        )

    user = get_user_by_id(user_id)

    if user is None:
        raise HTTPException(
            status_code=401,
            detail="User account no longer exists."
        )

    if not user["is_active"]:
        raise HTTPException(
            status_code=403,
            detail="Your account has been deactivated."
        )

    return user


# ==========================================
# FARMER AUTHENTICATION DEPENDENCY
# ==========================================

def get_current_user(
    current_user=Depends(get_authenticated_user)
):
    """
    Allows only active farmer accounts.
    Existing farmer routers can continue using this dependency.
    """

    if current_user["role"] != "farmer":
        raise HTTPException(
            status_code=403,
            detail="Farmer access is required."
        )

    return current_user


# ==========================================
# ADMIN AUTHENTICATION DEPENDENCY
# ==========================================

def get_current_admin(
    current_user=Depends(get_authenticated_user)
):
    """
    Allows only active admin accounts.
    Use this dependency on all admin-only endpoints.
    """

    if current_user["role"] != "admin":
        raise HTTPException(
            status_code=403,
            detail="Administrator access is required."
        )

    return current_user


# ==========================================
# FARMER REGISTRATION
# ==========================================

@router.post("/auth/register", status_code=201)
def register(payload: RegisterRequest):

    email = validate_email(payload.email)

    if not payload.password.strip():
        raise HTTPException(
            status_code=422,
            detail="Password cannot be empty."
        )

    hashed_password = password_hasher.hash(payload.password)

    conn = get_db_connection()

    try:
        cursor = conn.cursor()

        # Role is deliberately not accepted from the client.
        # Database default assigns every new registration as farmer.

        cursor.execute(
            """
            INSERT INTO users (
                email,
                full_name,
                farm_name,
                farm_location,
                pond_count,
                password_hash,
                created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                email,
                payload.full_name.strip(),
                payload.farm_name.strip() if payload.farm_name else None,
                payload.farm_location.strip() if payload.farm_location else None,
                payload.pond_count,
                hashed_password,
                datetime.now(timezone.utc).isoformat()
            )
        )

        user_id = cursor.lastrowid
        conn.commit()

    except sqlite3.IntegrityError as error:
        conn.rollback()

        if "UNIQUE constraint failed" in str(error):
            raise HTTPException(
                status_code=409,
                detail="An account with this email already exists."
            )

        raise HTTPException(
            status_code=400,
            detail="Unable to create farmer account."
        )

    finally:
        conn.close()

    user = get_user_by_id(user_id)
    token = create_access_token(user_id)

    return {
        "status": "success",
        "message": "Farmer account registered successfully.",
        "token": token,
        "token_type": "bearer",
        "user": serialize_user(user)
    }


# ==========================================
# FARMER LOGIN
# ==========================================

@router.post("/auth/login")
def login(payload: LoginRequest):

    email = validate_email(payload.email)
    user = get_user_by_email(email)

    if user is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password."
        )

    if not verify_password(
        payload.password,
        user["password_hash"]
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password."
        )

    if not user["is_active"]:
        raise HTTPException(
            status_code=403,
            detail="This account has been deactivated."
        )

    if user["role"] != "farmer":
        raise HTTPException(
            status_code=403,
            detail="Please use the administrator login."
        )

    update_last_login(user["id"])

    updated_user = get_user_by_id(user["id"])
    token = create_access_token(user["id"])

    return {
        "status": "success",
        "token": token,
        "token_type": "bearer",
        "user": serialize_user(updated_user),
        "message": "Farmer authentication successful."
    }


# ==========================================
# ADMIN LOGIN
# ==========================================

@router.post("/admin/login")
def admin_login(payload: LoginRequest):

    email = validate_email(payload.email)
    user = get_user_by_email(email)

    if user is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid administrator email or password."
        )

    if not verify_password(
        payload.password,
        user["password_hash"]
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid administrator email or password."
        )

    if not user["is_active"]:
        raise HTTPException(
            status_code=403,
            detail="This administrator account is deactivated."
        )

    if user["role"] != "admin":
        raise HTTPException(
            status_code=403,
            detail="This account does not have administrator access."
        )

    update_last_login(user["id"])

    record_admin_action(
        admin_id=user["id"],
        action="ADMIN_LOGIN",
        details="Administrator logged in successfully."
    )

    updated_user = get_user_by_id(user["id"])
    token = create_access_token(user["id"])

    return {
        "status": "success",
        "token": token,
        "token_type": "bearer",
        "user": serialize_user(updated_user),
        "message": "Administrator authentication successful."
    }


# ==========================================
# GET LOGGED-IN FARMER PROFILE
# ==========================================

@router.get("/auth/profile")
def get_profile(
    current_user=Depends(get_current_user)
):

    return serialize_user(current_user)


# ==========================================
# UPDATE FARMER PROFILE
# ==========================================

@router.put("/auth/profile")
def update_profile(
    payload: ProfileUpdateRequest,
    current_user=Depends(get_current_user)
):

    conn = get_db_connection()

    try:
        cursor = conn.cursor()

        cursor.execute(
            """
            UPDATE users
            SET
                full_name = ?,
                farm_name = ?,
                farm_location = ?,
                pond_count = ?
            WHERE id = ?
            """,
            (
                payload.full_name.strip(),
                payload.farm_name.strip() if payload.farm_name else None,
                payload.farm_location.strip() if payload.farm_location else None,
                payload.pond_count,
                current_user["id"]
            )
        )

        conn.commit()

    finally:
        conn.close()

    updated_user = get_user_by_id(current_user["id"])

    return {
        "status": "success",
        "message": "Farmer profile updated successfully.",
        "user": serialize_user(updated_user)
    }


# ==========================================
# FORGOT PASSWORD
# ==========================================

@router.post("/auth/forgot-password")
def forgot_password(payload: ForgotPasswordRequest):

    validate_email(payload.email)

    # Actual password reset requires a configured
    # email provider and a secure reset-token workflow.

    return {
        "status": "success",
        "message": (
            "If an account exists for this email, "
            "password recovery instructions can be requested."
        )
    }


# ==========================================
# GET LOGGED-IN FARMER'S PONDS
# ==========================================

@router.get("/ponds")
def get_ponds(
    current_user=Depends(get_current_user)
):

    conn = get_db_connection()

    try:
        cursor = conn.cursor()

        cursor.execute(
            """
            SELECT
                id,
                user_id,
                name,
                location,
                area_sqm,
                species,
                doc,
                population,
                density_per_sqm,
                status,
                created_at
            FROM ponds
            WHERE user_id = ?
            ORDER BY id ASC
            """,
            (current_user["id"],)
        )

        ponds = [dict(row) for row in cursor.fetchall()]

        return {
            "status": "success",
            "count": len(ponds),
            "ponds": ponds
        }

    finally:
        conn.close()


# ==========================================
# CREATE A POND FOR LOGGED-IN FARMER
# ==========================================

@router.post("/ponds", status_code=201)
def create_pond(
    payload: PondCreateRequest,
    current_user=Depends(get_current_user)
):

    conn = get_db_connection()

    try:
        cursor = conn.cursor()

        # Check the farmer's configured pond limit.
        cursor.execute(
            """
            SELECT COUNT(*) AS total
            FROM ponds
            WHERE user_id = ?
            """,
            (current_user["id"],)
        )

        current_count = cursor.fetchone()["total"]

        if current_count >= current_user["pond_count"]:
            raise HTTPException(
                status_code=400,
                detail=(
                    f"You have reached your pond limit "
                    f"of {current_user['pond_count']}. "
                    "Update your farm profile to increase it."
                )
            )

        cursor.execute(
            """
            INSERT INTO ponds (
                user_id,
                name,
                location,
                area_sqm,
                species,
                doc,
                population,
                density_per_sqm,
                status,
                created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                current_user["id"],
                payload.name.strip(),
                payload.location.strip() if payload.location else None,
                payload.area_sqm,
                payload.species.strip(),
                payload.doc,
                payload.population,
                payload.density_per_sqm,
                "Good",
                datetime.now(timezone.utc).isoformat()
            )
        )

        pond_id = cursor.lastrowid
        conn.commit()

        cursor.execute(
            """
            SELECT *
            FROM ponds
            WHERE id = ? AND user_id = ?
            """,
            (pond_id, current_user["id"])
        )

        pond = dict(cursor.fetchone())

        return {
            "status": "success",
            "message": "Pond created successfully.",
            "pond": pond
        }

    except HTTPException:
        conn.rollback()
        raise

    except sqlite3.IntegrityError:
        conn.rollback()

        raise HTTPException(
            status_code=400,
            detail="Unable to create pond. Please check the submitted details."
        )

    finally:
        conn.close()




# ==========================================
# ADMIN PROFILE
# ==========================================

@router.get("/admin/profile")
def get_admin_profile(
    current_admin=Depends(get_current_admin)
):
    return {
        "status": "success",
        "admin": {
            "id": current_admin["id"],
            "full_name": current_admin["full_name"],
            "email": current_admin["email"],
            "role": current_admin["role"],
            "last_login": current_admin["last_login"],
            "created_at": current_admin["created_at"]
        }
    }


# ==========================================
# UPDATE ADMIN PROFILE
# ==========================================

@router.put("/admin/profile")
def update_admin_profile(
    payload: AdminProfileUpdateRequest,
    current_admin=Depends(get_current_admin)
):
    email = validate_email(payload.email)
    full_name = payload.full_name.strip()

    if not full_name:
        raise HTTPException(
            status_code=422,
            detail="Full name cannot be empty."
        )

    conn = get_db_connection()

    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            SELECT id FROM users
            WHERE email = ? AND id != ?
            """,
            (email, current_admin["id"])
        )

        if cursor.fetchone():
            raise HTTPException(
                status_code=409,
                detail="This email address is already in use."
            )

        cursor.execute(
            """
            UPDATE users
            SET full_name = ?, email = ?
            WHERE id = ? AND role = 'admin'
            """,
            (full_name, email, current_admin["id"])
        )

        if cursor.rowcount != 1:
            raise HTTPException(
                status_code=404,
                detail="Administrator account not found."
            )

        conn.commit()

    except sqlite3.IntegrityError:
        conn.rollback()
        raise HTTPException(
            status_code=409,
            detail="This email address is already in use."
        )
    except HTTPException:
        conn.rollback()
        raise
    finally:
        conn.close()

    record_admin_action(
        admin_id=current_admin["id"],
        action="ADMIN_PROFILE_UPDATED",
        details="Administrator updated their profile."
    )

    updated_admin = get_user_by_id(current_admin["id"])

    return {
        "status": "success",
        "message": "Administrator profile updated successfully.",
        "admin": {
            "id": updated_admin["id"],
            "full_name": updated_admin["full_name"],
            "email": updated_admin["email"],
            "role": updated_admin["role"],
            "last_login": updated_admin["last_login"],
            "created_at": updated_admin["created_at"]
        }
    }


# ==========================================
# CHANGE ADMIN PASSWORD
# ==========================================

@router.post("/admin/change-password")
def change_admin_password(
    payload: AdminChangePasswordRequest,
    current_admin=Depends(get_current_admin)
):
    if payload.current_password == payload.new_password:
        raise HTTPException(
            status_code=400,
            detail="New password must be different from the current password."
        )

    conn = get_db_connection()

    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            SELECT password_hash
            FROM users
            WHERE id = ? AND role = 'admin'
            """,
            (current_admin["id"],)
        )
        admin_record = cursor.fetchone()

        if admin_record is None:
            raise HTTPException(
                status_code=404,
                detail="Administrator account not found."
            )

        if not verify_password(
            payload.current_password,
            admin_record["password_hash"]
        ):
            raise HTTPException(
                status_code=400,
                detail="Current password is incorrect."
            )

        new_hash = password_hasher.hash(payload.new_password)

        cursor.execute(
            """
            UPDATE users
            SET password_hash = ?
            WHERE id = ? AND role = 'admin'
            """,
            (new_hash, current_admin["id"])
        )

        if cursor.rowcount != 1:
            raise HTTPException(
                status_code=404,
                detail="Administrator account not found."
            )

        conn.commit()

    except HTTPException:
        conn.rollback()
        raise
    finally:
        conn.close()

    record_admin_action(
        admin_id=current_admin["id"],
        action="ADMIN_PASSWORD_CHANGED",
        details="Administrator changed their password."
    )

    return {
        "status": "success",
        "message": "Administrator password changed successfully."
    }
