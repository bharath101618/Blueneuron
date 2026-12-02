
import json
import logging
from pathlib import Path

import numpy as np
import tensorflow as tf

from PIL import Image
from tensorflow.keras.applications.mobilenet_v2 import preprocess_input


# ==========================================================
# LOGGING
# ==========================================================

logger = logging.getLogger(__name__)


# ==========================================================
# 1. MODEL PATHS
# ==========================================================

# Project root: backend/
PROJECT_DIR = Path(__file__).resolve().parents[2]

MODEL_DIR = PROJECT_DIR / "app" / "models"

MODEL_PATH = MODEL_DIR / "shrimp_disease_model_v2.keras"
LABELS_PATH = MODEL_DIR / "shrimp_disease_labels_v2.json"


# ==========================================================
# 2. IMAGE CONFIGURATION
# ==========================================================

IMAGE_SIZE = (224, 224)


# ==========================================================
# 3. CLASS NAME MAPPING
# ==========================================================

DISPLAY_NAMES = {
    "Black_Gill": "Black Gill Disease",
    "Black_Gill_WSSV": "Black Gill + WSSV",
    "Healthy": "Healthy Shrimp",
    "WSSV": "White Spot Syndrome Virus (WSSV)"
}


# ==========================================================
# 4. DISEASE CLASSIFIER
# ==========================================================

class DiseaseClassifier:

    def __init__(self):

        self.model = None
        self.class_names = []

        self.weights_connected = False
        self.model_status = "Model Not Loaded"

        self.load_model()

    # ------------------------------------------------------
    # LOAD TRAINED MODEL
    # ------------------------------------------------------

    def load_model(self):

        try:

            print("\n========== SHRIMP DISEASE MODEL ==========")

            print("Project directory:", PROJECT_DIR)
            print("Model directory:", MODEL_DIR)
            print("Model path:", MODEL_PATH)
            print("Labels path:", LABELS_PATH)

            if not MODEL_PATH.is_file():

                raise FileNotFoundError(
                    f"Model file not found: {MODEL_PATH}"
                )

            if not LABELS_PATH.is_file():

                raise FileNotFoundError(
                    f"Labels file not found: {LABELS_PATH}"
                )

            # Load class labels
            with open(
                LABELS_PATH,
                "r",
                encoding="utf-8"
            ) as file:

                labels = json.load(file)

            if not isinstance(labels, list) or not labels:

                raise ValueError(
                    "The labels JSON must contain a non-empty list of class names."
                )

            self.class_names = [
                str(label) for label in labels
            ]

            if len(set(self.class_names)) != len(self.class_names):

                raise ValueError(
                    "Duplicate class names found in labels JSON."
                )

            # Load trained model
            self.model = tf.keras.models.load_model(
                MODEL_PATH,
                compile=False
            )

            # Validate model output
            output_shape = self.model.output_shape

            if isinstance(output_shape, list):

                raise ValueError(
                    "Multiple model outputs are not supported by this classifier."
                )

            if (
                output_shape is None
                or len(output_shape) != 2
                or output_shape[-1] is None
            ):

                raise ValueError(
                    f"Unexpected model output shape: {output_shape}"
                )

            output_classes = int(output_shape[-1])

            if output_classes != len(self.class_names):

                raise ValueError(
                    f"Model has {output_classes} outputs, "
                    f"but labels JSON contains {len(self.class_names)} classes."
                )

            # Validate model input
            input_shape = self.model.input_shape

            if isinstance(input_shape, list):

                raise ValueError(
                    "Multiple model inputs are not supported."
                )

            if len(input_shape) != 4:

                raise ValueError(
                    f"Unexpected model input shape: {input_shape}"
                )

            if (
                input_shape[-1] is not None
                and int(input_shape[-1]) != 3
            ):

                raise ValueError(
                    f"Expected a 3-channel RGB model input, got {input_shape}."
                )

            self.weights_connected = True

            self.model_status = "Trained Model Connected"

            print("\nModel loaded successfully!")

            print("Input shape:", input_shape)

            print("Output shape:", output_shape)

            print("Disease classes:", self.class_names)

            print("==========================================\n")

        except Exception as error:

            self.model = None

            self.weights_connected = False

            self.model_status = (
                f"Model Loading Failed: {type(error).__name__}: {error}"
            )

            logger.exception(
                "Shrimp disease model loading failed."
            )

            print("[Disease Model Error]", self.model_status)

    # ------------------------------------------------------
    # DISEASE GUIDANCE
    # ------------------------------------------------------

    def get_guidance(self, disease):

        guidance = {

            "Healthy": [
                "The model classified this image as Healthy.",
                "Continue regular pond water quality monitoring.",
                "Maintain appropriate feeding and farm biosecurity practices.",
                "Observe shrimp regularly for unusual behaviour or visible symptoms."
            ],

            "Black_Gill": [
                "The model detected visual patterns associated with Black Gill Disease.",
                "Inspect shrimp gills for unusual dark discoloration.",
                "Monitor shrimp behaviour, feeding and mortality.",
                "Consult an aquatic animal health professional for confirmation.",
                "Maintain good pond hygiene and water quality."
            ],

            "WSSV": [
                "The model detected visual patterns associated with WSSV.",
                "Check for unusual mortality and other visible symptoms.",
                "Follow farm biosecurity procedures and avoid transferring potentially infected animals.",
                "Contact an aquatic animal health professional immediately.",
                "Laboratory testing is required to confirm WSSV."
            ],

            "Black_Gill_WSSV": [
                "The model detected visual patterns associated with Black Gill and WSSV.",
                "This is an experimental image-based screening result, not a confirmed co-infection.",
                "Monitor shrimp health and unusual mortality.",
                "Consult an aquatic animal health professional.",
                "Laboratory testing is necessary to establish the actual disease status."
            ]

        }

        return guidance.get(
            disease,
            [
                "The model returned an unrecognized class.",
                "Consult an aquatic animal health professional."
            ]
        )

    # ------------------------------------------------------
    # IMAGE PREPROCESSING
    # ------------------------------------------------------

    def preprocess_image(self, img_pil: Image.Image):

        if not isinstance(img_pil, Image.Image):

            raise ValueError(
                "A valid PIL image is required."
            )

        # Convert image to RGB
        image = img_pil.convert("RGB")

        # Resize to model training dimensions
        image = image.resize(
            IMAGE_SIZE,
            Image.Resampling.BILINEAR
        )

        # Convert to NumPy array
        image_array = np.asarray(
            image,
            dtype=np.float32
        )

        if image_array.shape != (224, 224, 3):

            raise ValueError(
                f"Unexpected preprocessed image shape: {image_array.shape}"
            )

        # MobileNetV2 preprocessing
        image_array = preprocess_input(image_array)

        # Add batch dimension
        image_array = np.expand_dims(
            image_array,
            axis=0
        )

        if not np.isfinite(image_array).all():

            raise ValueError(
                "Image preprocessing produced invalid numerical values."
            )

        return image_array

    # ------------------------------------------------------
    # IMAGE PREDICTION
    # ------------------------------------------------------

    def predict(
        self,
        img_pil: Image.Image,
        pond_name: str = None
    ):

        if not isinstance(img_pil, Image.Image):

            raise ValueError(
                "A valid shrimp image is required."
            )

        if not self.weights_connected or self.model is None:

            return {

                "model_available": False,

                "predicted_condition": None,

                "confidence": None,

                "class_scores": {},

                "is_demo": True,

                "status_label": "MODEL NOT CONNECTED",

                "pond_name": pond_name,

                "model_status": self.model_status,

                "message": self.model_status,

                "guidance": [
                    "Disease prediction is unavailable because the trained model could not be loaded.",
                    "Please check the model files in backend/app/models."
                ]

            }

        try:

            # ----------------------------------------------
            # PREPROCESS IMAGE
            # ----------------------------------------------

            image_array = self.preprocess_image(img_pil)

            print(
                "[Disease Prediction] Input shape:",
                image_array.shape
            )

            # ----------------------------------------------
            # MODEL PREDICTION
            # ----------------------------------------------

            predictions = self.model.predict(
                image_array,
                verbose=0
            )

            predictions = np.asarray(
                predictions,
                dtype=np.float64
            )

            if predictions.ndim != 2:

                raise ValueError(
                    f"Unexpected prediction dimensions: {predictions.shape}"
                )

            if predictions.shape[0] != 1:

                raise ValueError(
                    f"Expected one prediction, got {predictions.shape[0]}."
                )

            probabilities = predictions[0]

            if len(probabilities) != len(self.class_names):

                raise ValueError(
                    "Prediction output count does not match the class labels."
                )

            if not np.isfinite(probabilities).all():

                raise ValueError(
                    "Model returned invalid numerical predictions."
                )

            # This classifier expects probability outputs.
            # Do not silently apply softmax because the training
            # configuration must determine the correct conversion.
            if np.any(probabilities < 0) or np.any(probabilities > 1):

                raise ValueError(
                    "Model outputs are outside the expected probability range [0, 1]. "
                    "Check whether the trained model uses a softmax output layer."
                )

            # ----------------------------------------------
            # FIND PREDICTED CLASS
            # ----------------------------------------------

            predicted_index = int(
                np.argmax(probabilities)
            )

            predicted_class = self.class_names[predicted_index]

            confidence = float(
                probabilities[predicted_index] * 100
            )

            display_name = DISPLAY_NAMES.get(
                predicted_class,
                predicted_class.replace("_", " ")
            )

            # ----------------------------------------------
            # BUILD CLASS SCORES
            # ----------------------------------------------

            class_scores = {}

            for index, class_name in enumerate(self.class_names):

                display_class = DISPLAY_NAMES.get(
                    class_name,
                    class_name.replace("_", " ")
                )

                class_scores[display_class] = round(
                    float(probabilities[index] * 100),
                    2
                )

            # ----------------------------------------------
            # GUIDANCE
            # ----------------------------------------------

            guidance = self.get_guidance(
                predicted_class
            )

            print(
                "[Disease Prediction] Predicted class:",
                predicted_class
            )

            print(
                "[Disease Prediction] Confidence:",
                round(confidence, 2)
            )

            # ----------------------------------------------
            # RETURN RESULT
            # ----------------------------------------------

            return {

                "model_available": True,

                "predicted_condition": display_name,

                "predicted_class": predicted_class,

                "confidence": round(confidence, 2),

                "class_scores": class_scores,

                "guidance": guidance,

                "is_demo": False,

                "status_label": "EXPERIMENTAL AI SCREENING",

                "pond_name": pond_name,

                "message": (
                    "Image screening completed successfully. "
                    "This experimental model prediction is not "
                    "a confirmed disease diagnosis."
                ),

                "disclaimer": (
                    "BlueNeuron provides experimental image-based "
                    "disease screening. Model confidence scores are "
                    "not calibrated probabilities. Disease "
                    "confirmation requires appropriate laboratory "
                    "testing and professional assessment."
                ),

                "model_status": self.model_status

            }

        except Exception as error:

            logger.exception(
                "Shrimp disease image prediction failed."
            )

            print(
                f"[Disease Prediction Error] "
                f"{type(error).__name__}: {error}"
            )

            raise RuntimeError(
                f"Shrimp disease prediction failed: "
                f"{type(error).__name__}: {error}"
            ) from error


# ==========================================================
# 5. CREATE CLASSIFIER INSTANCE
# ==========================================================

disease_classifier_instance = DiseaseClassifier()
