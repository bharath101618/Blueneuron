
import os
import uuid

from io import BytesIO
from datetime import datetime, timezone

import psycopg

from fastapi import (
    APIRouter,
    UploadFile,
    File,
    Form,
    HTTPException,
    Depends
)

from PIL import Image, UnidentifiedImageError

from ..database_postgres import get_db_connection
from ..ml.disease_classifier import disease_classifier_instance
from .auth import get_current_user


router = APIRouter(
    prefix="/api",
    tags=["Shrimp Disease Detection"]
)


# ==========================================
# UPLOAD CONFIGURATION
# ==========================================

BASE_DIR = os.path.dirname(
    os.path.dirname(
        os.path.dirname(
            os.path.abspath(__file__)
        )
    )
)

UPLOADS_DIR = os.path.join(
    BASE_DIR,
    "data",
    "uploads"
)

os.makedirs(UPLOADS_DIR, exist_ok=True)

ALLOWED_FORMATS = {
    "JPEG": ".jpg",
    "PNG": ".png",
    "WEBP": ".webp"
}

PIL_FORMATS = {
    "JPEG": "JPEG",
    "PNG": "PNG",
    "WEBP": "WEBP"
}

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB


# ==========================================
# SHRIMP DISEASE DETECTION
# ==========================================

@router.post("/detect-disease")
async def detect_disease(
    file: UploadFile = File(...),
    pond_id: int = Form(...),
    current_user: dict = Depends(get_current_user)
):

    """
    Uploads a shrimp image and performs AI-based
    experimental disease screening.

    Only authenticated farmers can use this endpoint.
    The selected pond must belong to the logged-in farmer.

    Uses the trained MobileNetV2 classification model.
    """

    user_id = current_user["id"]

    # ======================================
    # 1. VALIDATE UPLOADED IMAGE
    # ======================================

    contents = await file.read()

    if not contents:
        raise HTTPException(
            status_code=400,
            detail="Please upload a shrimp image."
        )

    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="Image size must not exceed 10 MB."
        )

    try:
        image = Image.open(BytesIO(contents))

        image.verify()

        # Reopen after verify because verify invalidates
        # the image object for normal processing.
        image = Image.open(BytesIO(contents))

        image.load()

    except (
        UnidentifiedImageError,
        OSError,
        ValueError
    ):
        raise HTTPException(
            status_code=400,
            detail="Invalid or unsupported image file."
        )

    image_format = image.format

    if image_format not in ALLOWED_FORMATS:
        raise HTTPException(
            status_code=400,
            detail="Only JPG, PNG and WEBP images are supported."
        )

    # ======================================
    # 2. VERIFY POND OWNERSHIP
    # ======================================

    conn = get_db_connection()

    try:
        cursor = conn.cursor()

        cursor.execute(
            """
            SELECT id, name
            FROM ponds
            WHERE id = %s AND user_id = %s
            """,
            (pond_id, user_id)
        )

        pond = cursor.fetchone()

        if not pond:
            raise HTTPException(
                status_code=404,
                detail="Selected pond was not found in your account."
            )

        pond_name = pond["name"]

    finally:
        conn.close()

    # ======================================
    # 3. RUN TRAINED DISEASE CLASSIFIER
    # ======================================

    try:
        result = disease_classifier_instance.predict(
            image,
            pond_name=pond_name
        )

    except Exception as exc:
        print(
            f"[Disease Classifier Error] "
            f"{type(exc).__name__}: {exc}"
        )

        raise HTTPException(
            status_code=500,
            detail="Disease screening could not be processed."
        )

    if not isinstance(result, dict):
        raise HTTPException(
            status_code=500,
            detail="Invalid classifier response."
        )

    if not result.get("model_available", False):
        raise HTTPException(
            status_code=503,
            detail=result.get(
                "message",
                "Trained disease detection model is unavailable."
            )
        )

    # ======================================
    # 4. VALIDATE MODEL RESULT
    # ======================================

    predicted_condition = result.get("predicted_condition")
    confidence = result.get("confidence")
    class_scores = result.get("class_scores", {})
    guidance = result.get("guidance", [])

    disclaimer = result.get(
        "disclaimer",
        "This is an experimental AI screening result, not a confirmed diagnosis."
    )

    if predicted_condition is None or confidence is None:
        raise HTTPException(
            status_code=500,
            detail="The model did not return a valid prediction."
        )

    try:
        confidence = float(confidence)

    except (TypeError, ValueError):
        raise HTTPException(
            status_code=500,
            detail="The model returned an invalid confidence value."
        )

    if not 0 <= confidence <= 100:
        raise HTTPException(
            status_code=500,
            detail="The model returned an invalid confidence score."
        )

    # Validate class scores

    if not isinstance(class_scores, dict):
        class_scores = {}

    validated_scores = {}

    for class_name, score in class_scores.items():

        try:
            score = float(score)

            if not 0 <= score <= 100:
                raise ValueError("Invalid score range.")

            validated_scores[str(class_name)] = round(score, 2)

        except (TypeError, ValueError):
            raise HTTPException(
                status_code=500,
                detail="The model returned invalid class scores."
            )

    if not isinstance(guidance, list):
        guidance = [str(guidance)]

    is_demo = bool(result.get("is_demo", False))

    # ======================================
    # 5. SAVE UPLOADED IMAGE
    # ======================================

    unique_name = (
        f"shrimp_{uuid.uuid4().hex}"
        f"{ALLOWED_FORMATS[image_format]}"
    )

    save_path = os.path.join(
        UPLOADS_DIR,
        unique_name
    )

    image_url = f"/uploads/{unique_name}"

    try:
        # Normalize image to RGB before saving.
        image = image.convert("RGB")

        image.save(
            save_path,
            format=PIL_FORMATS[image_format]
        )

    except Exception as exc:
        print(
            f"[Image Save Error] "
            f"{type(exc).__name__}: {exc}"
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to save uploaded image."
        )

    # ======================================
    # 6. SAVE DETECTION IN POSTGRESQL
    # ======================================

    conn = get_db_connection()

    try:
        cursor = conn.cursor()

        created_at = datetime.now(timezone.utc).isoformat()

        cursor.execute(
            """
            INSERT INTO disease_detections (
                user_id,
                pond_id,
                pond_name,
                image_path,
                image_url,
                predicted_condition,
                confidence,
                guidance,
                is_demo,
                created_at
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            RETURNING id
            """,
            (
                user_id,
                pond_id,
                pond_name,
                save_path,
                image_url,
                str(predicted_condition),
                confidence,
                "\n".join(
                    str(item) for item in guidance
                ),
                is_demo,
                created_at
            )
        )

        analysis_id = cursor.fetchone()["id"]

        conn.commit()

    except psycopg.Error as exc:
        conn.rollback()

        if os.path.exists(save_path):
            os.remove(save_path)

        print(
            f"[Disease Database Error] "
            f"{type(exc).__name__}: {exc}"
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to save disease detection result."
        )

    except Exception:
        conn.rollback()

        if os.path.exists(save_path):
            os.remove(save_path)

        raise

    finally:
        conn.close()

    # ======================================
    # 7. RETURN COMPLETE DETECTION RESULT
    # ======================================

    return {
        "id": analysis_id,
        "pond_id": pond_id,
        "pond_name": pond_name,
        "predicted_condition": predicted_condition,
        "confidence": confidence,
        "class_scores": validated_scores,
        "guidance": guidance,
        "disclaimer": disclaimer,
        "image_url": image_url,
        "is_demo": is_demo,
        "status_label": result.get(
            "status_label",
            "EXPERIMENTAL AI SCREENING"
        ),
        "model_status": result.get(
            "model_status",
            "Trained Model Connected"
        ),
        "created_at": created_at
    }
