
import math
from datetime import datetime, timezone
from pathlib import Path

import joblib


# ============================================================
# MODEL CONFIGURATION
# ============================================================

MODEL_PATH = (
    Path(__file__).resolve().parents[1]
    / "models"
    / "water_quality_model.joblib"
)

_water_quality_model = None
_model_load_error = None


def load_water_quality_model():
    global _water_quality_model, _model_load_error

    if _water_quality_model is not None:
        return _water_quality_model

    if _model_load_error is not None:
        return None

    try:
        if not MODEL_PATH.exists():
            raise FileNotFoundError(
                f"Trained model not found: {MODEL_PATH}"
            )

        _water_quality_model = joblib.load(MODEL_PATH)
        return _water_quality_model

    except Exception as exc:
        _model_load_error = str(exc)
        print(f"Water quality model loading failed: {exc}")
        return None


# ============================================================
# EXPERIMENTAL MODEL FEATURES
# ============================================================

# The existing Random Forest was trained using only these
# three features. Do not pass hardness or salinity to it
# without retraining the model.

MODEL_FEATURES = [
    "DO (mg/L)",
    "pH",
    "Temp (in °C)",
]


def predict_water_quality(measurements):
    """
    Experimental Random Forest prediction.

    Uses the existing three-feature model:
    dissolved oxygen, pH and temperature.

    Does not expose probability or confidence scores.

    The model is based on freshwater fish-farming data
    and is not validated for shrimp-specific assessment.
    """

    model = load_water_quality_model()

    if model is None:
        return {
            "available": False,
            "prediction": None,
            "predicted_label": "Unavailable",
            "message": (
                "The experimental machine-learning assessment "
                "is currently unavailable."
            ),
            "model_type": "Random Forest",
            "validation_scope": (
                "Experimental freshwater fish-farming dataset; "
                "not validated for shrimp farming."
            )
        }

    model_input = [[
        measurements["dissolved_oxygen"],
        measurements["ph"],
        measurements["temperature"]
    ]]

    try:
        prediction = int(model.predict(model_input)[0])

        if prediction == 1:
            prediction_name = "in_range"
            predicted_label = "Within Training Range"
            message = (
                "The measured oxygen, pH and temperature values "
                "are classified as within the model's learned range."
            )

        else:
            prediction_name = "out_of_range"
            predicted_label = "Outside Training Range"
            message = (
                "The measured oxygen, pH and temperature values "
                "are classified as outside the model's learned range. "
                "Review the individual water-quality measurements."
            )

        return {
            "available": True,
            "prediction": prediction_name,
            "predicted_label": predicted_label,
            "message": message,
            "model_type": "Random Forest",
            "features_used": [
                "dissolved_oxygen",
                "ph",
                "temperature"
            ],
            "validation_scope": (
                "Experimental freshwater fish-farming dataset; "
                "not validated for shrimp farming."
            ),
            "warning": (
                "This experimental prediction is not a confirmed "
                "shrimp pond safety assessment."
            )
        }

    except Exception as exc:
        print(f"Random Forest prediction failed: {exc}")

        return {
            "available": False,
            "prediction": None,
            "predicted_label": "Unavailable",
            "message": (
                "The experimental machine-learning assessment "
                "could not be completed."
            ),
            "model_type": "Random Forest"
        }


# ============================================================
# SHRIMP POND REFERENCE RANGES
# ============================================================

# These are configurable starting ranges, not universal
# shrimp-farming safety limits.
#
# Hardness depends on water source, salinity, species and
# culture system. The hardness ranges below are provisional
# screening values and must be validated for your pond conditions.
#
# Hardness unit: mg/L as CaCO3.

WATER_PARAMETERS = {

    "dissolved_oxygen": {
        "name": "Dissolved Oxygen",
        "unit": "mg/L",
        "optimal": (5, 8),
        "warning": (4, 10),
        "absolute": (0, 30),
        "description": "Oxygen available in pond water."
    },

    "ph": {
        "name": "pH",
        "unit": "",
        "optimal": (7.5, 8.5),
        "warning": (7.0, 9.0),
        "absolute": (0, 14),
        "description": "Water acidity or alkalinity."
    },

    "temperature": {
        "name": "Water Temperature",
        "unit": "°C",
        "optimal": (28, 32),
        "warning": (26, 34),
        "absolute": (0, 50),
        "description": "Pond water temperature."
    },

    "salinity": {
        "name": "Salinity",
        "unit": "ppt",
        "optimal": (10, 30),
        "warning": (5, 35),
        "absolute": (0, 100),
        "description": "Salt concentration in pond water."
    },

    "hardness": {
        "name": "Total Water Hardness",
        "unit": "mg/L as CaCO3",
        "optimal": (150, 500),
        "warning": (100, 700),
        "absolute": (0, 10000),
        "description": (
            "Total dissolved calcium and magnesium, "
            "expressed as calcium carbonate equivalent."
        )
    }
}


# ============================================================
# FARMER-FRIENDLY RECOMMENDATIONS
# ============================================================

RECOMMENDATIONS = {

    "dissolved_oxygen": (
        "Check your aerators and monitor pond oxygen, "
        "especially during early morning."
    ),

    "ph": (
        "Check pH again and monitor changes between morning "
        "and afternoon."
    ),

    "temperature": (
        "Monitor pond temperature and observe shrimp feeding "
        "and activity."
    ),

    "salinity": (
        "Check salinity after rainfall or water exchange. "
        "Avoid sudden changes."
    ),

    "hardness": (
        "Verify total hardness using a reliable test kit. "
        "Review calcium and magnesium levels and compare the "
        "result with the target range for your shrimp species "
        "and pond salinity. Avoid sudden chemical adjustments."
    )
}


# ============================================================
# VALIDATE MEASUREMENTS
# ============================================================

def validate_measurements(measurements):

    if not isinstance(measurements, dict):
        raise ValueError(
            "Measurements must be a JSON object."
        )

    validated = {}

    for key, config in WATER_PARAMETERS.items():

        if key not in measurements:
            raise ValueError(
                f"Missing parameter: {key}"
            )

        try:
            value = float(measurements[key])

        except (TypeError, ValueError):
            raise ValueError(
                f"{config['name']} must be a valid number."
            )

        if not math.isfinite(value):
            raise ValueError(
                f"{config['name']} must be finite."
            )

        minimum, maximum = config["absolute"]

        if not minimum <= value <= maximum:
            raise ValueError(
                f"{config['name']} must be between "
                f"{minimum} and {maximum} {config['unit']}."
            )

        validated[key] = value

    return validated


# ============================================================
# INDIVIDUAL PARAMETER ANALYSIS
# ============================================================

def analyze_parameter(key, value):

    config = WATER_PARAMETERS[key]

    optimal_min, optimal_max = config["optimal"]
    warning_min, warning_max = config["warning"]

    if optimal_min <= value <= optimal_max:

        status = "optimal"

        message = (
            "Within the configured target range."
        )

    elif warning_min <= value <= warning_max:

        status = "warning"

        message = (
            "Outside the preferred target range. "
            "Monitor this measurement."
        )

    else:

        status = "critical"

        message = (
            "Outside the configured warning range. "
            "Check this measurement promptly."
        )

    return {
        "name": config["name"],
        "value": value,
        "unit": config["unit"],
        "status": status,
        "message": message,
        "description": config["description"],
        "optimal_range": config["optimal"],
        "warning_range": config["warning"]
    }


# ============================================================
# COMPLETE WATER QUALITY ANALYSIS
# ============================================================

def analyze_water_quality(measurements):

    validated = validate_measurements(measurements)

    results = {}
    recommendations = []

    critical_count = 0
    warning_count = 0
    optimal_count = 0

    # ------------------------------------------
    # 1. Analyze five water parameters
    # ------------------------------------------

    for key, value in validated.items():

        result = analyze_parameter(key, value)

        results[key] = result

        if result["status"] == "critical":

            critical_count += 1

            recommendations.append({
                "parameter": key,
                "priority": "high",
                "advice": RECOMMENDATIONS[key]
            })

        elif result["status"] == "warning":

            warning_count += 1

            recommendations.append({
                "parameter": key,
                "priority": "medium",
                "advice": RECOMMENDATIONS[key]
            })

        else:

            optimal_count += 1

    # ------------------------------------------
    # 2. Overall rule-based assessment
    # ------------------------------------------

    if critical_count > 0:

        overall_status = "critical"
        risk_level = "high"
        status_label = "Critical"

        summary = (
            "One or more water measurements are outside "
            "the configured warning range. Check the affected "
            "parameters promptly."
        )

    elif warning_count > 0:

        overall_status = "warning"
        risk_level = "moderate"
        status_label = "Needs Attention"

        summary = (
            "Some water measurements are outside their preferred "
            "target ranges. Monitor them and review the recommendations."
        )

    else:

        overall_status = "optimal"
        risk_level = "low"
        status_label = "Good"

        summary = (
            "All five measured parameters are within their "
            "configured target ranges."
        )

    # ------------------------------------------
    # 3. Experimental ML prediction
    # ------------------------------------------

    # The existing Random Forest still uses only
    # dissolved oxygen, pH and temperature.

    ml_prediction = predict_water_quality(validated)

    # ------------------------------------------
    # 4. Final response
    # ------------------------------------------

    return {

        "overall_status": overall_status,

        "risk_level": risk_level,

        "status_label": status_label,

        "summary": summary,

        "total_parameters": len(validated),

        "optimal_count": optimal_count,

        "warning_count": warning_count,

        "critical_count": critical_count,

        "parameter_results": results,

        "recommendations": recommendations,

        "ml_prediction": ml_prediction,

        "assessment_type": (
            "Five-parameter rule-based shrimp pond screening "
            "with an experimental secondary Random Forest assessment."
        ),

        "analysis_timestamp": (
            datetime.now(timezone.utc).isoformat()
        )
    }
