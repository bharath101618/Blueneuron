
import csv
import io
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from ..database_postgres import get_db_connection
from .auth import get_current_admin, record_admin_action


router = APIRouter(
    prefix="/api/admin",
    tags=["Admin Dashboard"]
)


# ==========================================
# REQUEST MODELS
# ==========================================

class AccountStatusRequest(BaseModel):
    is_active: bool


# ==========================================
# HELPER FUNCTIONS
# ==========================================

def get_utc_now():
    return datetime.now(timezone.utc)


def get_period_start(period: str):
    now = get_utc_now()

    periods = {
        "7d": 7,
        "30d": 30,
        "90d": 90,
        "365d": 365
    }

    if period not in periods:
        raise HTTPException(
            status_code=422,
            detail="Period must be 7d, 30d, 90d or 365d."
        )

    return (now - timedelta(days=periods[period])).isoformat()


def get_table_count(cursor, table):
    # Table names are fixed internally, never supplied by the client.
    cursor.execute(f"SELECT COUNT(*) AS total FROM {table}")
    return cursor.fetchone()["total"]


# ==========================================
# 1. ADMIN DASHBOARD SUMMARY
# ==========================================

@router.get("/dashboard")
def get_admin_dashboard(
    current_admin=Depends(get_current_admin)
):
    conn = get_db_connection()

    try:
        cursor = conn.cursor()

        # Farmer accounts
        cursor.execute("""
            SELECT COUNT(*) AS total
            FROM users
            WHERE role = 'farmer'
        """)
        total_farmers = cursor.fetchone()["total"]

        # Active farmers
        cursor.execute("""
            SELECT COUNT(*) AS total
            FROM users
            WHERE role = 'farmer'
            AND is_active = TRUE
        """)
        active_farmers = cursor.fetchone()["total"]

        # Inactive farmers
        inactive_farmers = total_farmers - active_farmers

        # Admin accounts
        cursor.execute("""
            SELECT COUNT(*) AS total
            FROM users
            WHERE role = 'admin'
        """)
        total_admins = cursor.fetchone()["total"]

        # Total ponds
        total_ponds = get_table_count(cursor, "ponds")

        # Total water analyses
        total_water_analyses = get_table_count(
            cursor,
            "water_quality_analyses"
        )

        # Total disease detections
        total_disease_detections = get_table_count(
            cursor,
            "disease_detections"
        )

        # Total platform activity
        total_analyses = (
            total_water_analyses + total_disease_detections
        )

        # Recent farmer registrations
        cursor.execute("""
            SELECT
                id,
                full_name,
                email,
                farm_name,
                created_at
            FROM users
            WHERE role = 'farmer'
            ORDER BY id DESC
            LIMIT 5
        """)

        recent_farmers = [
            dict(row) for row in cursor.fetchall()
        ]

        # Recent water-quality status
        cursor.execute("""
            SELECT
                overall_status,
                COUNT(*) AS total
            FROM water_quality_analyses
            GROUP BY overall_status
        """)

        water_status = {
            row["overall_status"]: row["total"]
            for row in cursor.fetchall()
        }

        # Disease category distribution
        cursor.execute("""
            SELECT
                predicted_condition,
                COUNT(*) AS total
            FROM disease_detections
            GROUP BY predicted_condition
            ORDER BY total DESC
        """)

        disease_breakdown = {
            row["predicted_condition"]: row["total"]
            for row in cursor.fetchall()
        }

        # Recent platform registrations: last 30 days
        start_date = (
            get_utc_now() - timedelta(days=30)
        ).isoformat()

        cursor.execute("""
            SELECT COUNT(*) AS total
            FROM users
            WHERE role = 'farmer'
            AND created_at >= %s
        """, (start_date,))

        new_farmers_30_days = cursor.fetchone()["total"]

        return {
            "status": "success",
            "metrics": {
                "total_farmers": total_farmers,
                "active_farmers": active_farmers,
                "inactive_farmers": inactive_farmers,
                "total_admins": total_admins,
                "total_ponds": total_ponds,
                "total_water_analyses": total_water_analyses,
                "total_disease_detections": total_disease_detections,
                "total_analyses": total_analyses,
                "new_farmers_30_days": new_farmers_30_days
            },
            "water_quality_breakdown": water_status,
            "disease_breakdown": disease_breakdown,
            "recent_farmers": recent_farmers
        }

    finally:
        conn.close()


# ==========================================
# 2. FARMER MANAGEMENT
# ==========================================

@router.get("/farmers")
def get_all_farmers(
    search: Optional[str] = Query(default=None, max_length=100),
    account_status: str = Query(default="all"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    current_admin=Depends(get_current_admin)
):
    if account_status not in ["all", "active", "inactive"]:
        raise HTTPException(
            status_code=422,
            detail="Account status must be all, active or inactive."
        )

    conn = get_db_connection()

    try:
        cursor = conn.cursor()

        conditions = ["u.role = 'farmer'"]
        params = []

        if search:
            search_value = f"%{search.strip()}%"

            conditions.append("""
                (
                    u.full_name ILIKE %s
                    OR u.email ILIKE %s
                    OR u.farm_name ILIKE %s
                    OR u.farm_location ILIKE %s
                )
            """)

            params.extend([
                search_value,
                search_value,
                search_value,
                search_value
            ])

        if account_status == "active":
            conditions.append("u.is_active = TRUE")

        elif account_status == "inactive":
            conditions.append("u.is_active = FALSE")

        where_clause = " AND ".join(conditions)

        cursor.execute(
            f"""
            SELECT COUNT(*) AS total
            FROM users u
            WHERE {where_clause}
            """,
            params
        )

        total = cursor.fetchone()["total"]

        offset = (page - 1) * page_size

        cursor.execute(
            f"""
            SELECT
                u.id,
                u.full_name,
                u.email,
                u.farm_name,
                u.farm_location,
                u.pond_count,
                u.is_active,
                u.last_login,
                u.created_at,

                (
                    SELECT COUNT(*)
                    FROM ponds p
                    WHERE p.user_id = u.id
                ) AS total_ponds,

                (
                    SELECT COUNT(*)
                    FROM water_quality_analyses w
                    WHERE w.user_id = u.id
                ) AS total_water_analyses,

                (
                    SELECT COUNT(*)
                    FROM disease_detections d
                    WHERE d.user_id = u.id
                ) AS total_disease_detections

            FROM users u

            WHERE {where_clause}

            ORDER BY u.id DESC

            LIMIT %s OFFSET %s
            """,
            params + [page_size, offset]
        )

        farmers = [
            dict(row) for row in cursor.fetchall()
        ]

        return {
            "status": "success",
            "pagination": {
                "page": page,
                "page_size": page_size,
                "total": total,
                "total_pages": (
                    (total + page_size - 1) // page_size
                )
            },
            "farmers": farmers
        }

    finally:
        conn.close()


# ==========================================
# 3. INDIVIDUAL FARMER DETAILS
# ==========================================

@router.get("/farmers/{farmer_id}")
def get_farmer_details(
    farmer_id: int,
    current_admin=Depends(get_current_admin)
):
    conn = get_db_connection()

    try:
        cursor = conn.cursor()

        cursor.execute("""
            SELECT
                id,
                full_name,
                email,
                farm_name,
                farm_location,
                pond_count,
                is_active,
                last_login,
                created_at
            FROM users
            WHERE id = %s
            AND role = 'farmer'
        """, (farmer_id,))

        farmer = cursor.fetchone()

        if farmer is None:
            raise HTTPException(
                status_code=404,
                detail="Farmer account not found."
            )

        farmer_data = dict(farmer)

        cursor.execute("""
            SELECT *
            FROM ponds
            WHERE user_id = %s
            ORDER BY id DESC
        """, (farmer_id,))

        ponds = [
            dict(row) for row in cursor.fetchall()
        ]

        cursor.execute("""
            SELECT
                id,
                pond_name,
                ph,
                temperature,
                dissolved_oxygen,
                ammonia,
                salinity,
                overall_status,
                risk_level,
                created_at
            FROM water_quality_analyses
            WHERE user_id = %s
            ORDER BY id DESC
            LIMIT 10
        """, (farmer_id,))

        water_analyses = [
            dict(row) for row in cursor.fetchall()
        ]

        cursor.execute("""
            SELECT
                id,
                pond_name,
                predicted_condition,
                confidence,
                guidance,
                created_at
            FROM disease_detections
            WHERE user_id = %s
            ORDER BY id DESC
            LIMIT 10
        """, (farmer_id,))

        disease_detections = [
            dict(row) for row in cursor.fetchall()
        ]

        return {
            "status": "success",
            "farmer": farmer_data,
            "metrics": {
                "total_ponds": len(ponds),
                "total_water_analyses": sum(
                    1 for _ in water_analyses
                ),
                "total_disease_detections": sum(
                    1 for _ in disease_detections
                )
            },
            "ponds": ponds,
            "recent_water_analyses": water_analyses,
            "recent_disease_detections": disease_detections
        }

    finally:
        conn.close()


# ==========================================
# 4. ACTIVATE / DEACTIVATE FARMER
# ==========================================

@router.patch("/farmers/{farmer_id}/status")
def update_farmer_status(
    farmer_id: int,
    payload: AccountStatusRequest,
    current_admin=Depends(get_current_admin)
):
    conn = get_db_connection()

    try:
        cursor = conn.cursor()

        cursor.execute("""
            SELECT id, full_name, email, is_active
            FROM users
            WHERE id = %s
            AND role = 'farmer'
        """, (farmer_id,))

        farmer = cursor.fetchone()

        if farmer is None:
            raise HTTPException(
                status_code=404,
                detail="Farmer account not found."
            )

        cursor.execute("""
            UPDATE users
            SET is_active = %s
            WHERE id = %s
            AND role = 'farmer'
        """, (
            payload.is_active,
            farmer_id
        ))

        conn.commit()

        action = (
            "FARMER_ACTIVATED"
            if payload.is_active
            else "FARMER_DEACTIVATED"
        )

        record_admin_action(
            admin_id=current_admin["id"],
            action=action,
            target_user_id=farmer_id,
            details=(
                f"Account status changed for farmer "
                f"{farmer['email']}."
            )
        )

        return {
            "status": "success",
            "message": (
                "Farmer account activated."
                if payload.is_active
                else "Farmer account deactivated."
            ),
            "farmer_id": farmer_id,
            "is_active": payload.is_active
        }

    except HTTPException:
        conn.rollback()
        raise

    finally:
        conn.close()


# ==========================================
# 5. PLATFORM ANALYTICS
# ==========================================

@router.get("/analytics")
def get_platform_analytics(
    period: str = Query(default="30d"),
    current_admin=Depends(get_current_admin)
):
    start_date = get_period_start(period)

    conn = get_db_connection()

    try:
        cursor = conn.cursor()

        # Farmer registration trend
        cursor.execute("""
            SELECT
                DATE(created_at) AS date,
                COUNT(*) AS total
            FROM users
            WHERE role = 'farmer'
            AND created_at >= %s
            GROUP BY DATE(created_at)
            ORDER BY date ASC
        """, (start_date,))

        registration_trend = [
            dict(row) for row in cursor.fetchall()
        ]

        # Water quality analysis trend
        cursor.execute("""
            SELECT
                DATE(created_at) AS date,
                COUNT(*) AS total
            FROM water_quality_analyses
            WHERE created_at >= %s
            GROUP BY DATE(created_at)
            ORDER BY date ASC
        """, (start_date,))

        water_analysis_trend = [
            dict(row) for row in cursor.fetchall()
        ]

        # Disease detection trend
        cursor.execute("""
            SELECT
                DATE(created_at) AS date,
                COUNT(*) AS total
            FROM disease_detections
            WHERE created_at >= %s
            GROUP BY DATE(created_at)
            ORDER BY date ASC
        """, (start_date,))

        disease_detection_trend = [
            dict(row) for row in cursor.fetchall()
        ]

        # Water quality status
        cursor.execute("""
            SELECT
                overall_status,
                COUNT(*) AS total
            FROM water_quality_analyses
            WHERE created_at >= %s
            GROUP BY overall_status
        """, (start_date,))

        water_quality_status = {
            row["overall_status"]: row["total"]
            for row in cursor.fetchall()
        }

        # Disease categories
        cursor.execute("""
            SELECT
                predicted_condition,
                COUNT(*) AS total
            FROM disease_detections
            WHERE created_at >= %s
            GROUP BY predicted_condition
            ORDER BY total DESC
        """, (start_date,))

        disease_categories = {
            row["predicted_condition"]: row["total"]
            for row in cursor.fetchall()
        }

        # Most frequently reported water-quality problems
        cursor.execute("""
            SELECT
                overall_status,
                COUNT(*) AS total
            FROM water_quality_analyses
            WHERE created_at >= %s
            AND overall_status IN ('Needs Attention', 'Critical')
            GROUP BY overall_status
        """, (start_date,))

        water_problems = {
            row["overall_status"]: row["total"]
            for row in cursor.fetchall()
        }

        return {
            "status": "success",
            "period": period,
            "start_date": start_date,
            "registration_trend": registration_trend,
            "water_analysis_trend": water_analysis_trend,
            "disease_detection_trend": disease_detection_trend,
            "water_quality_status": water_quality_status,
            "disease_categories": disease_categories,
            "water_problems": water_problems
        }

    finally:
        conn.close()


# ==========================================
# 6. ADMIN ACTIVITY LOGS
# ==========================================

@router.get("/activity")
def get_admin_activity(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    current_admin=Depends(get_current_admin)
):
    conn = get_db_connection()

    try:
        cursor = conn.cursor()

        cursor.execute("""
            SELECT COUNT(*) AS total
            FROM admin_audit_logs
        """)

        total = cursor.fetchone()["total"]

        offset = (page - 1) * page_size

        cursor.execute("""
            SELECT
                logs.id,
                logs.admin_id,
                admin.full_name AS admin_name,
                logs.action,
                logs.target_user_id,
                target.full_name AS target_farmer_name,
                logs.details,
                logs.created_at

            FROM admin_audit_logs logs

            LEFT JOIN users admin
                ON admin.id = logs.admin_id

            LEFT JOIN users target
                ON target.id = logs.target_user_id

            ORDER BY logs.id DESC

            LIMIT %s OFFSET %s
        """, (page_size, offset))

        activities = [
            dict(row) for row in cursor.fetchall()
        ]

        return {
            "status": "success",
            "pagination": {
                "page": page,
                "page_size": page_size,
                "total": total,
                "total_pages": (
                    (total + page_size - 1) // page_size
                )
            },
            "activities": activities
        }

    finally:
        conn.close()


# ==========================================
# 7. CSV FARMER REPORT
# ==========================================

@router.get("/reports/farmers.csv")
def export_farmer_report(
    current_admin=Depends(get_current_admin)
):
    conn = get_db_connection()

    try:
        cursor = conn.cursor()

        cursor.execute("""
            SELECT
                u.id,
                u.full_name,
                u.email,
                u.farm_name,
                u.farm_location,
                u.pond_count,
                u.is_active,
                u.last_login,
                u.created_at,

                (
                    SELECT COUNT(*)
                    FROM ponds p
                    WHERE p.user_id = u.id
                ) AS total_ponds,

                (
                    SELECT COUNT(*)
                    FROM water_quality_analyses w
                    WHERE w.user_id = u.id
                ) AS total_water_analyses,

                (
                    SELECT COUNT(*)
                    FROM disease_detections d
                    WHERE d.user_id = u.id
                ) AS total_disease_detections

            FROM users u
            WHERE u.role = 'farmer'
            ORDER BY u.id DESC
        """)

        farmers = cursor.fetchall()

        output = io.StringIO()
        writer = csv.writer(output)

        writer.writerow([
            "Farmer ID",
            "Full Name",
            "Email",
            "Farm Name",
            "Farm Location",
            "Pond Limit",
            "Account Status",
            "Last Login",
            "Registration Date",
            "Total Ponds",
            "Water Analyses",
            "Disease Detections"
        ])

        for farmer in farmers:
            writer.writerow([
                farmer["id"],
                farmer["full_name"],
                farmer["email"],
                farmer["farm_name"],
                farmer["farm_location"],
                farmer["pond_count"],
                "Active" if farmer["is_active"] else "Inactive",
                farmer["last_login"],
                farmer["created_at"],
                farmer["total_ponds"],
                farmer["total_water_analyses"],
                farmer["total_disease_detections"]
            ])

        output.seek(0)

        filename = (
            "blueneuron_farmer_report_"
            + get_utc_now().strftime("%Y%m%d_%H%M%S")
            + ".csv"
        )

        record_admin_action(
            admin_id=current_admin["id"],
            action="FARMER_REPORT_EXPORTED",
            details=f"Exported {len(farmers)} farmer records."
        )

        return StreamingResponse(
            iter([output.getvalue()]),
            media_type="text/csv",
            headers={
                "Content-Disposition": (
                    f'attachment; filename="{filename}"'
                )
            }
        )

    finally:
        conn.close()


# ==========================================
# 8. CSV WATER QUALITY REPORT
# ==========================================

@router.get("/reports/water-quality.csv")
def export_water_quality_report(
    current_admin=Depends(get_current_admin)
):
    conn = get_db_connection()

    try:
        cursor = conn.cursor()

        cursor.execute("""
            SELECT
                id,
                user_id,
                pond_name,
                ph,
                temperature,
                dissolved_oxygen,
                ammonia,
                salinity,
                overall_status,
                risk_level,
                created_at
            FROM water_quality_analyses
            ORDER BY id DESC
        """)

        records = cursor.fetchall()

        output = io.StringIO()
        writer = csv.writer(output)

        writer.writerow([
            "Analysis ID",
            "Farmer ID",
            "Pond Name",
            "pH",
            "Temperature (C)",
            "Dissolved Oxygen (mg/L)",
            "Ammonia (mg/L)",
            "Salinity (ppt)",
            "Overall Status",
            "Risk Level",
            "Analysis Date"
        ])

        for record in records:
            writer.writerow([
                record["id"],
                record["user_id"],
                record["pond_name"],
                record["ph"],
                record["temperature"],
                record["dissolved_oxygen"],
                record["ammonia"],
                record["salinity"],
                record["overall_status"],
                record["risk_level"],
                record["created_at"]
            ])

        output.seek(0)

        filename = (
            "blueneuron_water_quality_report_"
            + get_utc_now().strftime("%Y%m%d_%H%M%S")
            + ".csv"
        )

        record_admin_action(
            admin_id=current_admin["id"],
            action="WATER_QUALITY_REPORT_EXPORTED",
            details=f"Exported {len(records)} water quality records."
        )

        return StreamingResponse(
            iter([output.getvalue()]),
            media_type="text/csv",
            headers={
                "Content-Disposition": (
                    f'attachment; filename="{filename}"'
                )
            }
        )

    finally:
        conn.close()


# ==========================================
# 9. CSV DISEASE DETECTION REPORT
# ==========================================

@router.get("/reports/disease-detections.csv")
def export_disease_report(
    current_admin=Depends(get_current_admin)
):
    conn = get_db_connection()

    try:
        cursor = conn.cursor()

        cursor.execute("""
            SELECT
                id,
                user_id,
                pond_name,
                predicted_condition,
                confidence,
                guidance,
                created_at
            FROM disease_detections
            ORDER BY id DESC
        """)

        records = cursor.fetchall()

        output = io.StringIO()
        writer = csv.writer(output)

        writer.writerow([
            "Detection ID",
            "Farmer ID",
            "Pond Name",
            "Predicted Condition",
            "Confidence",
            "Guidance",
            "Detection Date"
        ])

        for record in records:
            writer.writerow([
                record["id"],
                record["user_id"],
                record["pond_name"],
                record["predicted_condition"],
                record["confidence"],
                record["guidance"],
                record["created_at"]
            ])

        output.seek(0)

        filename = (
            "blueneuron_disease_report_"
            + get_utc_now().strftime("%Y%m%d_%H%M%S")
            + ".csv"
        )

        record_admin_action(
            admin_id=current_admin["id"],
            action="DISEASE_REPORT_EXPORTED",
            details=f"Exported {len(records)} disease detection records."
        )

        return StreamingResponse(
            iter([output.getvalue()]),
            media_type="text/csv",
            headers={
                "Content-Disposition": (
                    f'attachment; filename="{filename}"'
                )
            }
        )

    finally:
        conn.close()


# ==========================================
# 10. CSV PLATFORM OVERVIEW REPORT
# ==========================================

@router.get("/reports/overview.csv")
def export_overview_report(
    current_admin=Depends(get_current_admin)
):
    conn = get_db_connection()

    try:
        cursor = conn.cursor()

        # Farmer accounts
        cursor.execute("""
            SELECT COUNT(*) AS total
            FROM users
            WHERE role = 'farmer'
        """)
        total_farmers = cursor.fetchone()["total"]

        # Active farmers
        cursor.execute("""
            SELECT COUNT(*) AS total
            FROM users
            WHERE role = 'farmer'
            AND is_active = TRUE
        """)
        active_farmers = cursor.fetchone()["total"]

        # Inactive farmers
        inactive_farmers = total_farmers - active_farmers

        # Admin accounts
        cursor.execute("""
            SELECT COUNT(*) AS total
            FROM users
            WHERE role = 'admin'
        """)
        total_admins = cursor.fetchone()["total"]

        # Ponds
        total_ponds = get_table_count(cursor, "ponds")

        # Water analyses
        total_water_analyses = get_table_count(
            cursor,
            "water_quality_analyses"
        )

        # Disease detections
        total_disease_detections = get_table_count(
            cursor,
            "disease_detections"
        )

        # Water quality status breakdown
        cursor.execute("""
            SELECT
                overall_status,
                COUNT(*) AS total
            FROM water_quality_analyses
            GROUP BY overall_status
        """)

        water_status = {
            row["overall_status"]: row["total"]
            for row in cursor.fetchall()
        }

        # Disease category breakdown
        cursor.execute("""
            SELECT
                predicted_condition,
                COUNT(*) AS total
            FROM disease_detections
            GROUP BY predicted_condition
            ORDER BY total DESC
        """)

        disease_status = {
            row["predicted_condition"]: row["total"]
            for row in cursor.fetchall()
        }

        output = io.StringIO()
        writer = csv.writer(output)

        writer.writerow(["BlueNeuron Platform Overview"])
        writer.writerow(["Report Generated", get_utc_now().isoformat()])
        writer.writerow([])

        writer.writerow(["Platform Metric", "Total"])

        overview_metrics = [
            ("Total Farmers", total_farmers),
            ("Active Farmers", active_farmers),
            ("Inactive Farmers", inactive_farmers),
            ("Total Admins", total_admins),
            ("Total Ponds", total_ponds),
            ("Total Water Quality Analyses", total_water_analyses),
            ("Total Disease Detections", total_disease_detections),
            (
                "Total Analyses",
                total_water_analyses + total_disease_detections
            )
        ]

        writer.writerows(overview_metrics)

        writer.writerow([])
        writer.writerow(["Water Quality Status", "Total"])

        for status, total in water_status.items():
            writer.writerow([status or "Not specified", total])

        writer.writerow([])
        writer.writerow(["Disease Category", "Total"])

        for category, total in disease_status.items():
            writer.writerow([category or "Not specified", total])

        output.seek(0)

        filename = (
            "blueneuron_overview_report_"
            + get_utc_now().strftime("%Y%m%d_%H%M%S")
            + ".csv"
        )

        record_admin_action(
            admin_id=current_admin["id"],
            action="OVERVIEW_REPORT_EXPORTED",
            details="Exported the BlueNeuron platform overview report."
        )

        return StreamingResponse(
            iter([output.getvalue()]),
            media_type="text/csv",
            headers={
                "Content-Disposition": (
                    f'attachment; filename="{filename}"'
                )
            }
        )

    finally:
        conn.close()
