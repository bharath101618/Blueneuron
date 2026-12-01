
from pathlib import Path

import joblib
import pandas as pd

from fastapi import HTTPException


# ==========================================
# MODEL CONFIGURATION
# ==========================================

MODEL_PATH = (
    Path(__file__).resolve().parents[1]
    / "models"
    / "water_quality_model.joblib"
)

FEATURES = [
    "DO (mg/L)",
    "pH",
    "Temp (in °C)",
]

CLASS_LABELS = {
    0: "Out of Range",
    1: "In Range",
}

_model = None


# ==========================================
# LOAD TRAINED MODEL
# ==========================================

def load_water_quality_model():
    global _model

    if _model is not None:
        return _model

    if not MODEL_PATH.exists():
        raise FileNotFoundError(
            f"Trained water quality model not found: {MODEL_PATH}"
        )

    _model = joblib.load(MODEL_PATH)

    return _model


# ==========================================
# PREDICT WATER QUALITY
# ==========================================

def predict_water_quality(
    dissolved_oxygen: float,
    ph: float,
    temperature: float,
):
    try:
        model = load_water_quality_model()

        input_data = pd.DataFrame(
            [[
                dissolved_oxygen,
                ph,
                temperature,
            ]],
            columns=FEATURES,
        )

        prediction = int(model.predict(input_data)[0])

        probabilities = model.predict_proba(input_data)[0]

        class_probabilities = {
            int(class_id): float(probability)
            for class_id, probability in zip(
                model.classes_,
                probabilities,
            )
        }

        confidence = class_probabilities.get(
            prediction,
            0.0,
        ) * 100

        return {
            "prediction": prediction,
            "predicted_status": CLASS_LABELS.get(
                prediction,
                "Unknown",
            ),
            "confidence": round(confidence, 2),
            "probabilities": {
                CLASS_LABELS.get(class_id, str(class_id)): round(
                    probability * 100,
                    2,
                )
                for class_id, probability in class_probabilities.items()
            },
            "model_name": "Random Forest",
            "model_type": "Experimental water-quality screening",
            "features_used": FEATURES,
            "disclaimer": (
                "This model was trained on a dataset predominantly "
                "containing freshwater fish-farm records. It has not "
                "been validated for shrimp aquaculture and must not "
                "be used as a standalone treatment or safety decision."
            ),
        }

    except FileNotFoundError as error:
        raise HTTPException(
            status_code=503,
            detail=str(error),
        )

    except HTTPException:
        raise

    except Exception as error:
        print(f"[Water Quality Model Error] {error}")

        raise HTTPException(
            status_code=500,
            detail="Water quality model prediction failed.",
        )
