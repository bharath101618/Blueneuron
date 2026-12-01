"""
Train BlueNeuron's experimental water-quality screening classifier.

Expected CSV:
backend/data/datasets/water_quality.csv

Run from the backend directory:
    python training/train_water_quality.py
"""
from pathlib import Path
import json
import joblib
import pandas as pd

from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.metrics import (
    accuracy_score,
    balanced_accuracy_score,
    classification_report,
    confusion_matrix,
)
from sklearn.model_selection import GroupShuffleSplit
from sklearn.pipeline import Pipeline

BACKEND_DIR = Path(__file__).resolve().parents[1]
DATASET_PATH = BACKEND_DIR / "data" / "datasets" / "water_quality.csv"
MODEL_DIR = BACKEND_DIR / "app" / "models"
MODEL_PATH = MODEL_DIR / "water_quality_model.joblib"
METRICS_PATH = BACKEND_DIR / "training" / "training_metrics.json"

FEATURES = ["DO (mg/L)", "pH", "Temp (in °C)"]
TARGET = "Is WQ in range?"


def main():
    if not DATASET_PATH.exists():
        raise FileNotFoundError(
            f"Dataset not found: {DATASET_PATH}\n"
            "Place water_quality.csv in backend/data/datasets/"
        )

    df = pd.read_csv(DATASET_PATH)
    required = FEATURES + [TARGET, "pond_id"]
    missing = [column for column in required if column not in df.columns]
    if missing:
        raise ValueError(f"Dataset is missing required columns: {missing}")

    data = df[required].copy()
    for column in FEATURES:
        data[column] = pd.to_numeric(data[column], errors="coerce")

    data[TARGET] = data[TARGET].astype("string").str.strip().str.lower()
    data = data[data[TARGET].isin(["yes", "no"])].dropna(subset=["pond_id"])

    if data[TARGET].nunique() != 2:
        raise ValueError("Training requires both Yes and No target classes.")

    X = data[FEATURES]
    y = data[TARGET].map({"no": 0, "yes": 1}).astype(int)
    groups = data["pond_id"]

    splitter = GroupShuffleSplit(
        n_splits=1, test_size=0.20, random_state=42
    )
    train_idx, test_idx = next(splitter.split(X, y, groups))

    model = Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("classifier", RandomForestClassifier(
            n_estimators=400,
            random_state=42,
            class_weight="balanced_subsample",
            min_samples_leaf=2,
            n_jobs=-1,
        )),
    ])

    model.fit(X.iloc[train_idx], y.iloc[train_idx])
    predictions = model.predict(X.iloc[test_idx])

    report = classification_report(
        y.iloc[test_idx],
        predictions,
        labels=[0, 1],
        target_names=["No", "Yes"],
        output_dict=True,
        zero_division=0,
    )

    metrics = {
        "dataset_rows_used": int(len(data)),
        "train_rows": int(len(train_idx)),
        "test_rows": int(len(test_idx)),
        "features": FEATURES,
        "target": TARGET,
        "accuracy": float(accuracy_score(y.iloc[test_idx], predictions)),
        "balanced_accuracy": float(
            balanced_accuracy_score(y.iloc[test_idx], predictions)
        ),
        "confusion_matrix_labels_order": ["No", "Yes"],
        "confusion_matrix": confusion_matrix(
            y.iloc[test_idx], predictions
        ).tolist(),
        "classification_report": report,
        "validation_note": (
            "Random pond-grouped holdout from this dataset; "
            "not external validation."
        ),
    }

    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    METRICS_PATH.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(model, MODEL_PATH)
    METRICS_PATH.write_text(json.dumps(metrics, indent=2))

    print("\nTraining completed.")
    print(f"Rows used: {len(data)}")
    print(f"Training rows: {len(train_idx)}")
    print(f"Testing rows: {len(test_idx)}")
    print(f"Accuracy: {metrics['accuracy']:.4f}")
    print(f"Balanced accuracy: {metrics['balanced_accuracy']:.4f}")
    print("\nClassification report:")
    print(classification_report(
        y.iloc[test_idx], predictions,
        labels=[0, 1], target_names=["No", "Yes"], zero_division=0
    ))
    print(f"Model saved to: {MODEL_PATH}")
    print(f"Metrics saved to: {METRICS_PATH}")


if __name__ == "__main__":
    main()
