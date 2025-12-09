import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

DATASET_PATH = os.getenv("DATASET_PATH", str(BASE_DIR / "data" / "weed_dataset"))
CHECKPOINT_PATH = os.getenv("CHECKPOINT_PATH", str(BASE_DIR / "backend" / "checkpoints"))
LOG_PATH = os.getenv("LOG_PATH", str(BASE_DIR / "backend" / "logs"))

TRAIN_CONFIG = {
    "batch_size": 4,
    "num_epochs": 50,
    "learning_rate": 0.005,
    "weight_decay": 0.0005,
    "momentum": 0.9,
    "num_workers": 4,
    "device": "cuda",
    "num_classes": 2,
    "image_size": (800, 800),
}

MODEL_CONFIG = {
    "backbone": "resnet50",
    "num_classes": 2,
    "pretrained_backbone": True,
    "min_size": 800,
    "max_size": 1024,
}

INFERENCE_CONFIG = {
    "confidence_threshold": 0.5,
    "nms_threshold": 0.3,
    "device": "cuda",
}

os.makedirs(CHECKPOINT_PATH, exist_ok=True)
os.makedirs(LOG_PATH, exist_ok=True)
