
import json
from pathlib import Path

import numpy as np
import tensorflow as tf

from PIL import Image
from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    classification_report,
    confusion_matrix,
    accuracy_score
)

from tensorflow.keras.applications.mobilenet_v2 import preprocess_input


# ==================================================
# 1. PATHS AND SETTINGS
# ==================================================

PROJECT_DIR = Path(__file__).resolve().parent

DATASET_DIR = PROJECT_DIR / "data" / "datasets" / "shrimp_disease"
MODEL_PATH = PROJECT_DIR / "app" / "models" / "shrimp_disease_model.keras"
LABELS_PATH = PROJECT_DIR / "app" / "models" / "shrimp_disease_labels.json"

IMAGE_SIZE = (224, 224)
BATCH_SIZE = 8
TEST_SIZE = 0.20
SEED = 42

VALID_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}


# ==================================================
# 2. CHECK FILES
# ==================================================

for path in [DATASET_DIR, MODEL_PATH, LABELS_PATH]:
    if not path.exists():
        raise FileNotFoundError(f"File or folder not found: {path}")


# ==================================================
# 3. LOAD CLASS LABELS
# ==================================================

with open(LABELS_PATH, "r", encoding="utf-8") as file:
    class_names = json.load(file)

if not isinstance(class_names, list):
    raise ValueError("Labels JSON must contain a list of class names.")

folder_names = sorted(
    folder.name
    for folder in DATASET_DIR.iterdir()
    if folder.is_dir()
)

if class_names != folder_names:
    raise ValueError(
        "\nCLASS MAPPING MISMATCH!\n"
        f"Labels JSON: {class_names}\n"
        f"Dataset folders: {folder_names}\n"
        "Check the original training class order before evaluation."
    )

print("\nCLASS MAPPING:")
for index, name in enumerate(class_names):
    print(f"{index}: {name}")


# ==================================================
# 4. COLLECT ALL IMAGE PATHS AND LABELS
# ==================================================

image_paths = []
image_labels = []

print("\nORIGINAL DATASET DISTRIBUTION")
print("--------------------------------")

for class_index, class_name in enumerate(class_names):

    class_folder = DATASET_DIR / class_name

    files = sorted(
        file for file in class_folder.iterdir()
        if file.is_file()
        and file.suffix.lower() in VALID_EXTENSIONS
    )

    print(f"{class_name}: {len(files)} images")

    for image_path in files:
        image_paths.append(str(image_path))
        image_labels.append(class_index)

image_paths = np.array(image_paths)
image_labels = np.array(image_labels)

print("--------------------------------")
print("Total images:", len(image_paths))


# ==================================================
# 5. STRATIFIED TRAIN / VALIDATION SPLIT
# ==================================================

train_paths, validation_paths, train_labels, validation_labels = (
    train_test_split(
        image_paths,
        image_labels,
        test_size=TEST_SIZE,
        random_state=SEED,
        stratify=image_labels
    )
)

print("\nVALIDATION DISTRIBUTION")
print("--------------------------------")

for index, name in enumerate(class_names):
    count = np.sum(validation_labels == index)
    print(f"{name}: {count} images")

print("--------------------------------")
print("Total validation images:", len(validation_paths))


# ==================================================
# 6. LOAD AND PREPROCESS VALIDATION IMAGES
# ==================================================

def load_and_preprocess_image(image_path):

    image = Image.open(image_path).convert("RGB")

    image = image.resize(IMAGE_SIZE)

    image = np.array(image, dtype=np.float32)

    image = preprocess_input(image)

    return image


validation_images = []

print("\nLoading validation images...")

for image_path in validation_paths:

    image = load_and_preprocess_image(image_path)

    validation_images.append(image)

validation_images = np.array(
    validation_images,
    dtype=np.float32
)

print("Validation images loaded:", len(validation_images))


# ==================================================
# 7. LOAD EXISTING MODEL
# ==================================================

print("\nLoading trained model...")

model = tf.keras.models.load_model(
    MODEL_PATH,
    compile=False
)

print("Model loaded successfully!")

if model.output_shape[-1] != len(class_names):
    raise ValueError(
        f"Model has {model.output_shape[-1]} outputs, "
        f"but labels contain {len(class_names)} classes."
    )


# ==================================================
# 8. PREDICTIONS
# ==================================================

print("\nEvaluating model...")

predictions = model.predict(
    validation_images,
    batch_size=BATCH_SIZE,
    verbose=1
)

predicted_labels = np.argmax(predictions, axis=1)
actual_labels = validation_labels


# ==================================================
# 9. ACCURACY
# ==================================================

accuracy = accuracy_score(
    actual_labels,
    predicted_labels
)

print("\n========================================")
print("SHRIMP DISEASE MODEL EVALUATION")
print("========================================")

print("Validation Images:", len(actual_labels))
print(f"Accuracy: {accuracy * 100:.2f}%")


# ==================================================
# 10. CLASSIFICATION REPORT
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
# 11. CONFUSION MATRIX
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
# 12. SAVE EVALUATION REPORT
# ==================================================

output_path = PROJECT_DIR / "disease_evaluation_report.txt"

with open(output_path, "w", encoding="utf-8") as file:

    file.write("SHRIMP DISEASE MODEL EVALUATION\n\n")

    file.write(f"Validation Images: {len(actual_labels)}\n")
    file.write(f"Accuracy: {accuracy * 100:.2f}%\n\n")

    file.write("VALIDATION DISTRIBUTION\n")

    for index, name in enumerate(class_names):
        count = np.sum(validation_labels == index)
        file.write(f"{name}: {count}\n")

    file.write("\nCLASSIFICATION REPORT\n")
    file.write(report)

    file.write("\nCONFUSION MATRIX\n")
    file.write("Rows = Actual | Columns = Predicted\n")
    file.write("\t" + "\t".join(class_names) + "\n")

    for name, row in zip(class_names, matrix):
        file.write(name + "\t" + "\t".join(map(str, row)) + "\n")

print("\nReport saved to:", output_path)
print("\nEvaluation completed!")
