
from fastapi import APIRouter, Depends

from ..database_postgres import get_db_connection
from .auth import get_current_user


router = APIRouter(
    prefix="/api",
    tags=["Farmer Dashboard"]
)


@router.get("/dashboard")
def get_dashboard_summary(
    current_user: dict = Depends(get_current_user)
):
    """
    Returns dashboard information for the authenticated farmer.

    Includes:
    - Registered pond count
    - Pond details
    - Water quality analysis count
    - Recent water quality analyses
    - Shrimp disease detection count
    """

    conn = get_db_connection()

    try:
        cursor = conn.cursor()
        user_id = current_user["id"]

        # ==========================================
        # 1. TOTAL PONDS FOR CURRENT FARMER
        # ==========================================

        cursor.execute(
            """
            SELECT COUNT(*) AS total
            FROM ponds
            WHERE user_id = %s
            """,
            (user_id,)
        )

        total_ponds = cursor.fetchone()["total"]

        # ==========================================
        # 2. CURRENT FARMER'S PONDS
        # ==========================================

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
            WHERE user_id = %s
            ORDER BY id DESC
            """,
            (user_id,)
        )

        ponds = [
            dict(row)
            for row in cursor.fetchall()
        ]

        # ==========================================
        # 3. TOTAL WATER QUALITY ANALYSES
        # ==========================================

        cursor.execute(
            """
            SELECT COUNT(*) AS total
            FROM water_quality_analyses
            WHERE user_id = %s
            """,
            (user_id,)
        )

        total_water_analyses = cursor.fetchone()["total"]

        # ==========================================
        # 4. RECENT WATER QUALITY ANALYSES
        # ==========================================

        cursor.execute(
            """
            SELECT
                id,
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
                created_at
            FROM water_quality_analyses
            WHERE user_id = %s
            ORDER BY id DESC
            LIMIT 5
            """,
            (user_id,)
        )

        recent_water_analyses = [
            dict(row)
            for row in cursor.fetchall()
        ]

        # ==========================================
        # 5. TOTAL SHRIMP DISEASE DETECTIONS
        # ==========================================

        cursor.execute(
            """
            SELECT COUNT(*) AS total
            FROM disease_detections
            WHERE user_id = %s
            """,
            (user_id,)
        )

        total_disease_detections = cursor.fetchone()["total"]

        # ==========================================
        # 6. RECENT DISEASE DETECTIONS
        # ==========================================

        cursor.execute(
            """
            SELECT *
            FROM disease_detections
            WHERE user_id = %s
            ORDER BY id DESC
            LIMIT 5
            """,
            (user_id,)
        )

        recent_disease_detections = [
            dict(row)
            for row in cursor.fetchall()
        ]

        # ==========================================
        # 7. WATER QUALITY STATUS SUMMARY
        # ==========================================

        cursor.execute(
            """
            SELECT
                overall_status,
                COUNT(*) AS total
            FROM water_quality_analyses
            WHERE user_id = %s
            GROUP BY overall_status
            """,
            (user_id,)
        )

        water_quality_breakdown = {
            row["overall_status"]: row["total"]
            for row in cursor.fetchall()
        }

        return {
            "metrics": {
                "total_ponds": total_ponds,
                "total_water_analyses": total_water_analyses,
                "total_disease_detections": total_disease_detections
            },
            "ponds": ponds,
            "recent_water_analyses": recent_water_analyses,
            "recent_disease_detections": recent_disease_detections,
            "water_quality_breakdown": water_quality_breakdown
        }

    finally:
        conn.close()
