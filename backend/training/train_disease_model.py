
import json
from pathlib import Path

import numpy as np
import tensorflow as tf

from tensorflow.keras import layers, models
from tensorflow.keras.applications import MobileNetV2
from tensorflow.keras.applications.mobilenet_v2 import preprocess_input

from sklearn.model_selection import train_test_split
from sklearn.utils.class_weight import compute_class_weight


# ==========================================================
# 1. PROJECT PATHS
# ==========================================================

PROJECT_DIR = Path(__file__).resolve().parents[1]

DATASET_DIR = PROJECT_DIR / "data" / "datasets" / "shrimp_disease"
MODEL_DIR = PROJECT_DIR / "app" / "models"

MODEL_DIR.mkdir(parents=True, exist_ok=True)

# IMPORTANT: Keep the old model safe.
MODEL_PATH = MODEL_DIR / "shrimp_disease_model_v2.keras"
LABELS_PATH = MODEL_DIR / "shrimp_disease_labels_v2.json"

# Save the independent test set paths for later evaluation.
TEST_MANIFEST_PATH = PROJECT_DIR / "disease_test_manifest.json"


# ==========================================================
# 2. CONFIGURATION
# ==========================================================

IMAGE_SIZE = (224, 224)
BATCH_SIZE = 8

FROZEN_EPOCHS = 12
FINE_TUNE_EPOCHS = 8

SEED = 42
AUTOTUNE = tf.data.AUTOTUNE

VALID_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}

tf.keras.utils.set_random_seed(SEED)


# ==========================================================
# 3. CHECK DATASET
# ==========================================================

print("\n========== DATASET CHECK ==========")

if not DATASET_DIR.exists():
    raise FileNotFoundError(f"Dataset not found: {DATASET_DIR}")

class_names = sorted(
    folder.name
    for folder in DATASET_DIR.iterdir()
    if folder.is_dir()
)

required_classes = {
    "Healthy",
    "Black_Gill",
    "WSSV",
    "Black_Gill_WSSV"
}

if set(class_names) != required_classes:
    raise ValueError(
        f"Expected classes: {required_classes}\n"
        f"Found classes: {class_names}"
    )

image_paths = []
image_labels = []

for class_index, class_name in enumerate(class_names):

    class_folder = DATASET_DIR / class_name

    files = sorted(
        file for file in class_folder.iterdir()
        if file.is_file()
        and file.suffix.lower() in VALID_EXTENSIONS
    )

    print(f"{class_name}: {len(files)} images")

    for file in files:
        image_paths.append(str(file))
        image_labels.append(class_index)

image_paths = np.array(image_paths)
image_labels = np.array(image_labels)

if len(image_paths) == 0:
    raise ValueError("No images found in the dataset.")

print("Total images:", len(image_paths))
print("Classes:", class_names)


# ==========================================================
# 4. STRATIFIED TRAIN / VALIDATION / TEST SPLIT
# ==========================================================

print("\n========== SPLITTING DATA ==========")

# First reserve 15% for final testing.
train_val_paths, test_paths, train_val_labels, test_labels = (
    train_test_split(
        image_paths,
        image_labels,
        test_size=0.15,
        random_state=SEED,
        stratify=image_labels
    )
)

# Reserve 15% of the complete dataset for validation.
# Since 15% of the remaining 85% is 17.65%,
# use this ratio to get approximately 70/15/15 overall.
train_paths, val_paths, train_labels, val_labels = (
    train_test_split(
        train_val_paths,
        train_val_labels,
        test_size=0.1765,
        random_state=SEED,
        stratify=train_val_labels
    )
)


def print_distribution(title, labels):

    print(f"\n{title}")

    for index, name in enumerate(class_names):
        count = np.sum(labels == index)
        print(f"{name}: {count}")


print_distribution("TRAINING DATA", train_labels)
print_distribution("VALIDATION DATA", val_labels)
print_distribution("TEST DATA", test_labels)

print("\nTotal training images:", len(train_paths))
print("Total validation images:", len(val_paths))
print("Total test images:", len(test_paths))


# ==========================================================
# 5. SAVE LABEL ORDER AND TEST MANIFEST
# ==========================================================

with open(LABELS_PATH, "w", encoding="utf-8") as file:
    json.dump(class_names, file, indent=4)

test_manifest = []

for path, label in zip(test_paths, test_labels):
    test_manifest.append({
        "path": str(Path(path).relative_to(PROJECT_DIR)),
        "label": int(label)
    })

with open(TEST_MANIFEST_PATH, "w", encoding="utf-8") as file:
    json.dump(test_manifest, file, indent=4)

print("\nClass labels saved:", LABELS_PATH)
print("Independent test set saved:", TEST_MANIFEST_PATH)


# ==========================================================
# 6. IMAGE LOADING AND PREPROCESSING
# ==========================================================

def load_image(path, label):

    image_bytes = tf.io.read_file(path)

    image = tf.io.decode_image(
        image_bytes,
        channels=3,
        expand_animations=False
    )

    image.set_shape([None, None, 3])

    image = tf.image.resize(
        image,
        IMAGE_SIZE
    )

    image = preprocess_input(image)

    return image, label


def create_dataset(paths, labels, training=False):

    dataset = tf.data.Dataset.from_tensor_slices(
        (paths, labels)
    )

    if training:
        dataset = dataset.shuffle(
            buffer_size=len(paths),
            seed=SEED,
            reshuffle_each_iteration=True
        )

    dataset = dataset.map(
        load_image,
        num_parallel_calls=AUTOTUNE
    )

    dataset = dataset.batch(BATCH_SIZE)

    dataset = dataset.prefetch(AUTOTUNE)

    return dataset


train_ds = create_dataset(
    train_paths,
    train_labels,
    training=True
)

val_ds = create_dataset(
    val_paths,
    val_labels
)


# ==========================================================
# 7. CLASS WEIGHTS
# ==========================================================

weights = compute_class_weight(
    class_weight="balanced",
    classes=np.arange(len(class_names)),
    y=train_labels
)

class_weights = {
    index: float(weight)
    for index, weight in enumerate(weights)
}

print("\nCLASS WEIGHTS")

for index, name in enumerate(class_names):
    print(f"{name}: {class_weights[index]:.3f}")


# ==========================================================
# 8. LOAD MOBILENETV2
# ==========================================================

print("\n========== LOADING MOBILENETV2 ==========")

base_model = MobileNetV2(
    weights="imagenet",
    include_top=False,
    input_shape=(224, 224, 3)
)

base_model.trainable = False


# ==========================================================
# 9. DATA AUGMENTATION
# ==========================================================

data_augmentation = tf.keras.Sequential(
    [
        layers.RandomFlip("horizontal"),
        layers.RandomRotation(0.08),
        layers.RandomZoom(0.10),
    ],
    name="data_augmentation"
)


# ==========================================================
# 10. BUILD MODEL
# ==========================================================

inputs = layers.Input(shape=(224, 224, 3))

x = data_augmentation(inputs)

x = base_model(
    x,
    training=False
)

x = layers.GlobalAveragePooling2D()(x)

x = layers.Dropout(0.4)(x)

x = layers.Dense(
    128,
    activation="relu"
)(x)

x = layers.Dropout(0.3)(x)

outputs = layers.Dense(
    len(class_names),
    activation="softmax"
)(x)

model = models.Model(
    inputs=inputs,
    outputs=outputs
)


# ==========================================================
# 11. CALLBACKS
# ==========================================================

callbacks = [
    tf.keras.callbacks.EarlyStopping(
        monitor="val_loss",
        patience=4,
        restore_best_weights=True
    ),

    tf.keras.callbacks.ReduceLROnPlateau(
        monitor="val_loss",
        factor=0.2,
        patience=2,
        min_lr=1e-7,
        verbose=1
    ),

    tf.keras.callbacks.ModelCheckpoint(
        filepath=str(MODEL_PATH),
        monitor="val_loss",
        save_best_only=True,
        verbose=1
    )
]


# ==========================================================
# 12. STAGE ONE: TRAIN CLASSIFICATION HEAD
# ==========================================================

print("\n========== STAGE 1: FEATURE EXTRACTION ==========")

model.compile(
    optimizer=tf.keras.optimizers.Adam(
        learning_rate=0.0001
    ),
    loss="sparse_categorical_crossentropy",
    metrics=["accuracy"]
)

model.summary()

history_1 = model.fit(
    train_ds,
    validation_data=val_ds,
    epochs=FROZEN_EPOCHS,
    class_weight=class_weights,
    callbacks=callbacks
)


# ==========================================================
# 13. STAGE TWO: FINE-TUNE MOBILENETV2
# ==========================================================

print("\n========== STAGE 2: FINE-TUNING ==========")

base_model.trainable = True

# Keep most pretrained layers frozen.
# Fine-tune only the last 30 layers.
for layer in base_model.layers[:-30]:
    layer.trainable = False

# Batch normalization layers remain frozen for stability.
for layer in base_model.layers:
    if isinstance(layer, layers.BatchNormalization):
        layer.trainable = False

model.compile(
    optimizer=tf.keras.optimizers.Adam(
        learning_rate=0.00001
    ),
    loss="sparse_categorical_crossentropy",
    metrics=["accuracy"]
)

history_2 = model.fit(
    train_ds,
    validation_data=val_ds,
    epochs=FINE_TUNE_EPOCHS,
    class_weight=class_weights,
    callbacks=callbacks
)


# ==========================================================
# 14. LOAD BEST CHECKPOINT AND SAVE
# ==========================================================

print("\n========== SAVING BEST MODEL ==========")

best_model = tf.keras.models.load_model(
    MODEL_PATH,
    compile=False
)

best_model.save(MODEL_PATH)

print("Model saved:", MODEL_PATH)
print("Labels saved:", LABELS_PATH)
print("Test manifest saved:", TEST_MANIFEST_PATH)


# ==========================================================
# 15. TRAINING SUMMARY
# ==========================================================

print("\n========== TRAINING COMPLETED ==========")

print("Training images:", len(train_paths))
print("Validation images:", len(val_paths))
print("Reserved test images:", len(test_paths))

print("\nBest model location:")
print(MODEL_PATH)

print("\nIMPORTANT:")
print("Use the reserved test manifest for final evaluation.")
print("Do not use test images for training or model selection.")
