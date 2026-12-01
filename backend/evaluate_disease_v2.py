
import json
from pathlib import Path

import numpy as np
import tensorflow as tf

from PIL import Image
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix
)

from tensorflow.keras.applications.mobilenet_v2 import preprocess_input


# ==================================================
# PATHS
# ==================================================

PROJECT_DIR = Path(__file__).resolve().parent

MODEL_PATH = (
    PROJECT_DIR / "app" / "models" /
    "shrimp_disease_model_v2.keras"
)

LABELS_PATH = (
    PROJECT_DIR / "app" / "models" /
    "shrimp_disease_labels_v2.json"
)

MANIFEST_PATH = (
    PROJECT_DIR / "disease_test_manifest.json"
)

IMAGE_SIZE = (224, 224)
BATCH_SIZE = 8


# ==================================================
# CHECK FILES
# ==================================================

for path in [MODEL_PATH, LABELS_PATH, MANIFEST_PATH]:
    if not path.exists():
        raise FileNotFoundError(f"Missing file: {path}")


# ==================================================
# LOAD LABELS AND TEST MANIFEST
# ==================================================

with open(LABELS_PATH, "r", encoding="utf-8") as file:
    class_names = json.load(file)

with open(MANIFEST_PATH, "r", encoding="utf-8") as file:
    test_manifest = json.load(file)

test_paths = [
    PROJECT_DIR / item["path"]
    for item in test_manifest
]

actual_labels = np.array(
    [item["label"] for item in test_manifest],
    dtype=np.int64
)

if not test_paths:
    raise ValueError("Test manifest contains no images.")

if np.any(actual_labels < 0) or np.any(actual_labels >= len(class_names)):
    raise ValueError("Test manifest contains invalid class labels.")


# ==================================================
# VERIFY TEST FILES
# ==================================================

missing = [str(path) for path in test_paths if not path.is_file()]

if missing:
    raise FileNotFoundError(
        "Some reserved test images are missing:\n" +
        "\n".join(missing[:10])
    )


# ==================================================
# LOAD TEST IMAGES
# ==================================================

def load_image(path):

    with Image.open(path) as img:
        image = img.convert("RGB")
        image = image.resize(IMAGE_SIZE)
        image = np.asarray(image, dtype=np.float32)

    return preprocess_input(image)


print("\nLoading reserved test images...")

test_images = np.stack([
    load_image(path)
    for path in test_paths
])

print("Test images loaded:", len(test_images))


# ==================================================
# LOAD MODEL
# ==================================================

print("\nLoading model v2...")

model = tf.keras.models.load_model(
    MODEL_PATH,
    compile=False
)

if model.output_shape[-1] != len(class_names):
    raise ValueError("Model output count does not match class labels.")

print("Model loaded successfully!")


# ==================================================
# PREDICT
# ==================================================

print("\nEvaluating reserved test set...")

probabilities = model.predict(
    test_images,
    batch_size=BATCH_SIZE,
    verbose=1
)

predicted_labels = np.argmax(probabilities, axis=1)


# ==================================================
# ACCURACY
# ==================================================

accuracy = accuracy_score(
    actual_labels,
    predicted_labels
)

print("\n========================================")
print("SHRIMP DISEASE V2 - FINAL TEST RESULTS")
print("========================================")

print("Test images:", len(actual_labels))
print(f"Test accuracy: {accuracy * 100:.2f}%")


# ==================================================
# CLASSIFICATION REPORT
# ==================================================

report = classification_report(
    actual_labels,
    predicted_labels,
    labels=list(range(len(class_names))),
    target_names=class_names,
    zero_division=0
)

print("\nCLASSIFICATION REPORT")
print("----------------------------------------")
print(report)


# ==================================================
# CONFUSION MATRIX
# ==================================================

matrix = confusion_matrix(
    actual_labels,
    predicted_labels,
    labels=list(range(len(class_names)))
)

print("\nCONFUSION MATRIX")
print("----------------------------------------")
print("Rows = Actual | Columns = Predicted")

print("\t" + "\t".join(class_names))

for name, row in zip(class_names, matrix):
    print(name + "\t" + "\t".join(map(str, row)))


# ==================================================
# SAVE REPORT
# ==================================================

output_path = PROJECT_DIR / "disease_v2_test_report.txt"

with open(output_path, "w", encoding="utf-8") as file:

    file.write("SHRIMP DISEASE MODEL V2 TEST REPORT\n\n")

    file.write(f"Test images: {len(actual_labels)}\n")
    file.write(f"Accuracy: {accuracy * 100:.2f}%\n\n")

    file.write("CLASSIFICATION REPORT\n")
    file.write(report)

    file.write("\nCONFUSION MATRIX\n")
    file.write("Rows = Actual | Columns = Predicted\n")
    file.write("\t" + "\t".join(class_names) + "\n")

    for name, row in zip(class_names, matrix):
        file.write(name + "\t" + "\t".join(map(str, row)) + "\n")

print("\nReport saved:", output_path)
print("\nEvaluation completed!")
