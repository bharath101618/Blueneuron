
import json
import psycopg
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from ..database_postgres import get_db_connection
from ..ml.water_quality_analyzer import analyze_water_quality
from .auth import get_current_user


router = APIRouter(
    prefix="/api",
    tags=["Pond Water Quality Analysis"]
)


# =========================================================
# REQUEST MODEL - FIVE FARMER MEASUREMENTS
# =========================================================

class PondWaterQualityRequest(BaseModel):

    pond_id: int = Field(..., gt=0)

    dissolved_oxygen: float = Field(..., ge=0, le=30)

    ph: float = Field(..., ge=0, le=14)

    temperature: float = Field(..., ge=0, le=50)

    salinity: float = Field(..., ge=0, le=100)

    # Total hardness expressed as mg/L CaCO3
    hardness: float = Field(..., ge=0, le=10000)


# =========================================================
# WATER QUALITY ANALYSIS ENDPOINT
# =========================================================

@router.post("/analyze-pond")
async def analyze_pond(
    request: PondWaterQualityRequest,
    current_user: dict = Depends(get_current_user)
):

    """
    BlueNeuron five-parameter shrimp pond water assessment.

    Farmer measurements:
        1. Dissolved Oxygen
        2. pH
        3. Temperature
        4. Salinity
        5. Total Water Hardness (mg/L as CaCO3)

    Uses the water quality analyzer to assess the five
    submitted measurements.
    """

    conn = None

    try:

        # =================================================
        # 1. CONNECT TO POSTGRESQL DATABASE
        # =================================================

        conn = get_db_connection()
        cursor = conn.cursor()

        # =================================================
        # 2. VERIFY POND OWNERSHIP
        # =================================================

        cursor.execute(
            """
            SELECT id, user_id, name
            FROM ponds
            WHERE id = %s AND user_id = %s
            """,
            (
                request.pond_id,
                current_user["id"]
            )
        )

        pond = cursor.fetchone()

        if pond is None:
            raise HTTPException(
                status_code=404,
                detail="Pond not found or you do not have access to it."
            )

        pond_name = pond["name"]

        # =================================================
        # 3. COLLECT FIVE MEASUREMENTS
        # =================================================

        measurements = {
            "dissolved_oxygen": request.dissolved_oxygen,
            "ph": request.ph,
            "temperature": request.temperature,
            "salinity": request.salinity,
            "hardness": request.hardness
        }

        # =================================================
        # 4. RUN WATER QUALITY ANALYZER
        # =================================================

        try:
            analysis = analyze_water_quality(measurements)

        except ValueError as error:
            raise HTTPException(
                status_code=400,
                detail=str(error)
            )

        # =================================================
        # 5. EXTRACT ANALYSIS RESULTS
        # =================================================

        overall_status = analysis["overall_status"]
        risk_level = analysis["risk_level"]
        status_label = analysis["status_label"]
        summary = analysis["summary"]
        optimal_count = analysis["optimal_count"]
        warning_count = analysis["warning_count"]
        critical_count = analysis["critical_count"]
        parameter_results = analysis["parameter_results"]
        recommendations = analysis["recommendations"]
        ml_prediction = analysis.get("ml_prediction")

        if not isinstance(parameter_results, dict):
            raise HTTPException(
                status_code=500,
                detail="Invalid parameter analysis returned by analyzer."
            )

        if not isinstance(recommendations, list):
            raise HTTPException(
                status_code=500,
                detail="Invalid recommendations returned by analyzer."
            )

        # =================================================
        # 6. CHECK POSTGRESQL DATABASE COMPATIBILITY
        # =================================================

        cursor.execute(
            """
            SELECT
                column_name,
                is_nullable,
                column_default
            FROM information_schema.columns
            WHERE table_schema = current_schema()
              AND table_name = %s
            """,
            ("water_quality_analyses",)
        )

        table_columns = {
            row["column_name"]: row
            for row in cursor.fetchall()
        }

        if not table_columns:
            raise HTTPException(
                status_code=500,
                detail="Water quality analysis database table was not found."
            )

        # Ammonia and these older parameters are no longer
        # collected by the farmer form.

        removed_measurements = [
            "ammonia",
            "nitrite",
            "nitrate",
            "alkalinity"
        ]

        for column_name in removed_measurements:

            column = table_columns.get(column_name)

            if column is None:
                raise HTTPException(
                    status_code=500,
                    detail=(
                        f"Database column '{column_name}' is missing. "
                        "Please check your database schema."
                    )
                )

            if (
                column["is_nullable"] == "NO"
                and column["column_default"] is None
            ):
                raise HTTPException(
                    status_code=500,
                    detail=(
                        f"Database column '{column_name}' does not "
                        "allow NULL. A database migration is required."
                    )
                )

        # Hardness is now an active measurement.

        hardness_column = table_columns.get("hardness")

        if hardness_column is None:
            raise HTTPException(
                status_code=500,
                detail="Database column 'hardness' is missing."
            )

        # =================================================
        # 7. STORE RESULTS IN HISTORY JSON
        # =================================================

        stored_parameter_results = dict(parameter_results)

        stored_parameter_results["_ml_prediction"] = ml_prediction
        stored_parameter_results["_assessment_summary"] = summary
        stored_parameter_results["_status_label"] = status_label

        # =================================================
        # 8. SAVE ANALYSIS
        # =================================================

        created_at = datetime.now(timezone.utc).isoformat()

        cursor.execute(
            """
            INSERT INTO water_quality_analyses (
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
            VALUES (
                %s, %s, %s, %s, %s, %s, %s, %s, %s, %s,
                %s, %s, %s, %s, %s, %s, %s, %s, %s
            )
            RETURNING id
            """,
            (
                current_user["id"],
                request.pond_id,
                pond_name,
                request.ph,
                request.temperature,
                request.dissolved_oxygen,
                None,
                None,
                None,
                request.salinity,
                None,
                request.hardness,
                overall_status,
                risk_level,
                critical_count,
                warning_count,
                json.dumps(stored_parameter_results),
                json.dumps(recommendations),
                created_at
            )
        )

        analysis_id = cursor.fetchone()["id"]

        # =================================================
        # 9. UPDATE POND STATUS
        # =================================================

        cursor.execute(
            """
            UPDATE ponds
            SET status = %s
            WHERE id = %s AND user_id = %s
            """,
            (
                overall_status,
                request.pond_id,
                current_user["id"]
            )
        )

        # =================================================
        # 10. COMMIT DATABASE
        # =================================================

        conn.commit()

        # =================================================
        # 11. RETURN FARMER-FRIENDLY RESULTS
        # =================================================

        return {
            "success": True,
            "id": analysis_id,
            "pond_id": request.pond_id,
            "pond_name": pond_name,
            "measurements": measurements,
            "overall_status": overall_status,
            "risk_level": risk_level,
            "status_label": status_label,
            "summary": summary,
            "total_parameters": len(measurements),
            "optimal_count": optimal_count,
            "warning_count": warning_count,
            "critical_count": critical_count,
            "parameter_results": parameter_results,
            "recommendations": recommendations,
            "ml_prediction": ml_prediction,
            "assessment_type": analysis.get("assessment_type"),
            "analysis_timestamp": analysis.get("analysis_timestamp"),
            "created_at": created_at
        }

    except HTTPException:

        if conn:
            conn.rollback()

        raise

    except psycopg.Error as error:

        if conn:
            conn.rollback()

        print(
            f"[Water Quality Database Error] {error}"
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to save water quality analysis."
        )

    except Exception as error:

        if conn:
            conn.rollback()

        print(
            f"[Water Quality Analysis Error] {error}"
        )

        raise HTTPException(
            status_code=500,
            detail=(
                "An unexpected error occurred during "
                "water quality analysis."
            )
        )

    finally:

        if conn:
            conn.close()
