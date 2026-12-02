
import json

from fastapi import APIRouter, Depends, HTTPException, Query

from ..database_postgres import get_db_connection
from .auth import get_current_user


router = APIRouter(
    prefix="/api",
    tags=["Analysis History"]
)


# ==========================================
# HELPER FUNCTIONS
# ==========================================

def parse_json(value, default=None):
    """Safely parse JSON stored in PostgreSQL."""

    if default is None:
        default = {}

    if not value:
        return default

    try:
        return json.loads(value)
    except (TypeError, ValueError):
        return default


def serialize_disease_record(row):
    """Convert a disease detection row into a JSON-safe dictionary."""

    record = dict(row)

    # Parse fields only when they exist and contain JSON strings.
    for field in (
        "probabilities",
        "recommendations",
        "prediction_result",
        "result",
    ):
        if field in record and isinstance(record[field], str):
            record[field] = parse_json(
                record[field],
                default=record[field]
            )

    record["analysis_type"] = "disease_detection"

    return record


# ==========================================
# GET COMBINED ANALYSIS HISTORY
# ==========================================

@router.get("/analysis-history")
def get_analysis_history(
    limit: int = Query(default=50, ge=1, le=200),
    category: str = Query(default=None),
    current_user: dict = Depends(get_current_user)
):
    """
    Returns water quality and shrimp disease analysis
    history for the authenticated farmer.
    """

    conn = get_db_connection()

    try:
        cursor = conn.cursor()
        user_id = current_user["id"]

        results = []

        # ======================================
        # 1. WATER QUALITY HISTORY
        # ======================================

        cursor.execute(
            """
            SELECT *
            FROM water_quality_analyses
            WHERE user_id = %s
            ORDER BY id DESC
            """,
            (user_id,)
        )

        water_rows = cursor.fetchall()

        for row in water_rows:
            record = dict(row)

            record["analysis_type"] = "water_quality"

            record["parameter_results"] = parse_json(
                record.get("parameter_results"),
                default=[]
            )

            record["recommendations"] = parse_json(
                record.get("recommendations"),
                default=[]
            )

            record["category"] = record.get("overall_status")

            if category and category.lower() != "all":
                searchable_values = [
                    str(record.get("overall_status") or ""),
                    str(record.get("risk_level") or ""),
                ]

                if not any(
                    category.lower() in value.lower()
                    for value in searchable_values
                ):
                    continue

            results.append(record)

        # ======================================
        # 2. SHRIMP DISEASE HISTORY
        # ======================================

        cursor.execute(
            """
            SELECT *
            FROM disease_detections
            WHERE user_id = %s
            ORDER BY id DESC
            """,
            (user_id,)
        )

        disease_rows = cursor.fetchall()

        for row in disease_rows:
            record = serialize_disease_record(row)

            if category and category.lower() != "all":
                searchable_values = [
                    str(record.get("disease_name") or ""),
                    str(record.get("category") or ""),
                    str(record.get("prediction") or ""),
                    str(record.get("status") or ""),
                    str(record.get("predicted_class") or ""),
                ]

                if not any(
                    category.lower() in value.lower()
                    for value in searchable_values
                ):
                    continue

            results.append(record)

        # ======================================
        # 3. COMBINE AND SORT
        # ======================================

        results.sort(
            key=lambda item: str(item.get("created_at") or ""),
            reverse=True
        )

        total_count = len(results)

        results = results[:limit]

        return {
            "analyses": results,
            "total_count": total_count,
            "water_quality_count": sum(
                1 for item in results
                if item["analysis_type"] == "water_quality"
            ),
            "disease_detection_count": sum(
                1 for item in results
                if item["analysis_type"] == "disease_detection"
            )
        }

    finally:
        conn.close()


# ==========================================
# GET INDIVIDUAL ANALYSIS DETAILS
# ==========================================

@router.get("/analysis-history/{analysis_type}/{analysis_id}")
def get_analysis_detail(
    analysis_type: str,
    analysis_id: int,
    current_user: dict = Depends(get_current_user)
):
    """
    Returns an individual water quality or disease
    analysis belonging to the authenticated farmer.
    """

    if analysis_type not in (
        "water_quality",
        "disease_detection"
    ):
        raise HTTPException(
            status_code=400,
            detail="Invalid analysis type."
        )

    conn = get_db_connection()

    try:
        cursor = conn.cursor()
        user_id = current_user["id"]

        if analysis_type == "water_quality":

            cursor.execute(
                """
                SELECT *
                FROM water_quality_analyses
                WHERE id = %s AND user_id = %s
                """,
                (analysis_id, user_id)
            )

            row = cursor.fetchone()

            if not row:
                raise HTTPException(
                    status_code=404,
                    detail="Water quality analysis not found."
                )

            record = dict(row)

            record["analysis_type"] = "water_quality"

            record["parameter_results"] = parse_json(
                record.get("parameter_results"),
                default=[]
            )

            record["recommendations"] = parse_json(
                record.get("recommendations"),
                default=[]
            )

            return record

        cursor.execute(
            """
            SELECT *
            FROM disease_detections
            WHERE id = %s AND user_id = %s
            """,
            (analysis_id, user_id)
        )

        row = cursor.fetchone()

        if not row:
            raise HTTPException(
                status_code=404,
                detail="Disease detection record not found."
            )

        return serialize_disease_record(row)

    finally:
        conn.close()


# ==========================================
# DELETE INDIVIDUAL ANALYSIS
# ==========================================

@router.delete("/analysis-history/{analysis_type}/{analysis_id}")
def delete_analysis(
    analysis_type: str,
    analysis_id: int,
    current_user: dict = Depends(get_current_user)
):
    """
    Deletes an analysis only if it belongs to
    the authenticated farmer.
    """

    if analysis_type not in (
        "water_quality",
        "disease_detection"
    ):
        raise HTTPException(
            status_code=400,
            detail="Invalid analysis type."
        )

    conn = get_db_connection()

    try:
        cursor = conn.cursor()
        user_id = current_user["id"]

        if analysis_type == "water_quality":
            table_name = "water_quality_analyses"
        else:
            table_name = "disease_detections"

        cursor.execute(
            f"""
            DELETE FROM {table_name}
            WHERE id = %s AND user_id = %s
            """,
            (analysis_id, user_id)
        )

        if cursor.rowcount == 0:
            raise HTTPException(
                status_code=404,
                detail="Analysis record not found."
            )

        conn.commit()

        return {
            "status": "success",
            "analysis_type": analysis_type,
            "deleted_id": analysis_id
        }

    finally:
        conn.close()
