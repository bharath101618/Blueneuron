
from pathlib import Path

dataset_dir = Path("data/datasets/shrimp_disease")

for folder in sorted(dataset_dir.iterdir()):
    if folder.is_dir():
        images = [
            f for f in folder.iterdir()
            if f.suffix.lower() in [
                ".jpg", ".jpeg", ".png", ".webp"
            ]
        ]

        print(f"{folder.name}: {len(images)} images")
