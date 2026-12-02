import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SAMPLES_DIR = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),
    "data",
    "samples"
)

def ensure_sample_images():
    """Generate high-quality realistic pond test images representing the 4 visual categories."""
    os.makedirs(SAMPLES_DIR, exist_ok=True)

    samples = [
        ("normal_pond.jpg", "Normal Appearance", generate_normal_pond),
        ("discolored_pond.jpg", "Unusual Discoloration", generate_discolored_pond),
        ("foam_pond.jpg", "Excessive Surface Foam", generate_foam_pond),
        ("turbid_pond.jpg", "Visible Turbidity", generate_turbid_pond),
        ("shrimp_sample.jpg", "Shrimp Specimen", generate_shrimp_sample)
    ]

    generated_paths = {}
    for filename, label, gen_func in samples:
        filepath = os.path.join(SAMPLES_DIR, filename)
        if not os.path.exists(filepath):
            img = gen_func()
            img.save(filepath, "JPEG", quality=92)
        generated_paths[filename] = filepath

    return generated_paths

def generate_normal_pond():
    """Healthy olive-green to light tea brown pond water with gentle aeration ripples."""
    w, h = 640, 480
    # Gradient of healthy aquaculture green-brown water
    arr = np.zeros((h, w, 3), dtype=np.uint8)
    for y in range(h):
        for x in range(w):
            wave = np.sin(x * 0.05 + y * 0.03) * 12 + np.cos(x * 0.02 - y * 0.04) * 8
            arr[y, x, 0] = int(np.clip(45 + (y * 0.04) + wave * 0.5, 0, 255))   # Red
            arr[y, x, 1] = int(np.clip(115 + (y * 0.06) + wave, 0, 255))        # Green
            arr[y, x, 2] = int(np.clip(55 + (y * 0.03) + wave * 0.3, 0, 255))   # Blue
    
    img = Image.fromarray(arr)
    # Add dike border at top and paddlewheel ripple
    draw = ImageDraw.Draw(img)
    # Dyke edge
    draw.polygon([(0, 0), (w, 0), (w, 40), (0, 60)], fill=(90, 85, 75))
    # Aerator water splash marks
    for _ in range(15):
        cx, cy = np.random.randint(180, 460), np.random.randint(120, 320)
        r = np.random.randint(8, 25)
        draw.ellipse([cx-r, cy-r//2, cx+r, cy+r//2], outline=(160, 210, 150), width=2)
    return img.filter(ImageFilter.GaussianBlur(1))

def generate_discolored_pond():
    """Unusual reddish-brown dinoflagellate / cyanobacteria bloom."""
    w, h = 640, 480
    arr = np.zeros((h, w, 3), dtype=np.uint8)
    for y in range(h):
        for x in range(w):
            swirl = np.sin(x * 0.03 + y * 0.02) * 15 + np.cos(x * 0.04 - y * 0.02) * 12
            arr[y, x, 0] = int(np.clip(165 + (y * 0.05) + swirl, 0, 255))      # Red dominant!
            arr[y, x, 1] = int(np.clip(72 + (y * 0.03) + swirl * 0.5, 0, 255))  # Green lower
            arr[y, x, 2] = int(np.clip(38 + (y * 0.02) + swirl * 0.3, 0, 255))  # Blue low
    
    img = Image.fromarray(arr)
    draw = ImageDraw.Draw(img)
    draw.polygon([(0, 0), (w, 0), (w, 45), (0, 55)], fill=(80, 75, 70))
    # Red tide streak bands
    for i in range(5):
        draw.arc([50, 100 + i*50, 600, 200 + i*60], start=0, end=180, fill=(195, 60, 40), width=8)
    return img.filter(ImageFilter.GaussianBlur(1.5))

def generate_foam_pond():
    """Excessive frothy white lather foam accumulation along pond banks."""
    w, h = 640, 480
    arr = np.zeros((h, w, 3), dtype=np.uint8)
    for y in range(h):
        for x in range(w):
            arr[y, x, 0] = int(np.clip(55 + (y * 0.03), 0, 255))
            arr[y, x, 1] = int(np.clip(95 + (y * 0.04), 0, 255))
            arr[y, x, 2] = int(np.clip(70 + (y * 0.02), 0, 255))
    
    img = Image.fromarray(arr)
    draw = ImageDraw.Draw(img)
    # Dike
    draw.polygon([(0, 0), (w, 0), (w, 50), (0, 65)], fill=(100, 95, 85))

    # Dense thick white/creamy froth cluster in lower-middle and right corner
    np.random.seed(42)
    for _ in range(600):
        fx = np.random.randint(120, 620)
        fy = np.random.randint(140, 460)
        fr = np.random.randint(6, 26)
        whiteness = np.random.randint(220, 255)
        cream = np.random.randint(215, 245)
        draw.ellipse([fx-fr, fy-fr, fx+fr, fy+fr], fill=(whiteness, cream, cream-15), outline=(190, 190, 185), width=1)
    
    return img.filter(ImageFilter.GaussianBlur(1))

def generate_turbid_pond():
    """Visible heavy clay turbidity / muddy brown runoff."""
    w, h = 640, 480
    arr = np.zeros((h, w, 3), dtype=np.uint8)
    for y in range(h):
        for x in range(w):
            mud_var = np.sin(x * 0.02 + y * 0.04) * 8
            # Muddy clay color: R: 145, G: 120, B: 85
            arr[y, x, 0] = int(np.clip(140 + mud_var, 0, 255))
            arr[y, x, 1] = int(np.clip(115 + mud_var * 0.8, 0, 255))
            arr[y, x, 2] = int(np.clip(80 + mud_var * 0.6, 0, 255))
    
    img = Image.fromarray(arr)
    draw = ImageDraw.Draw(img)
    draw.polygon([(0, 0), (w, 0), (w, 50), (0, 60)], fill=(95, 80, 70))
    # Silt waves
    for y in range(80, 460, 40):
        draw.line([(0, y), (w, y + 10)], fill=(125, 100, 70), width=3)
    return img.filter(ImageFilter.GaussianBlur(1.8))

def generate_shrimp_sample():
    """Macro illustration of shrimp specimen for disease screening."""
    w, h = 640, 480
    img = Image.new("RGB", (w, h), (245, 248, 250))
    draw = ImageDraw.Draw(img)
    # Measuring grid / petri plate
    draw.ellipse([70, 20, 570, 460], outline=(210, 225, 235), width=3)
    # Shrimp curved body
    points = [
        (160, 240), (220, 180), (320, 160), (420, 190), (490, 260),
        (510, 310), (470, 300), (390, 240), (300, 220), (210, 240), (160, 270)
    ]
    draw.polygon(points, fill=(235, 210, 190), outline=(195, 165, 145))
    # Cephalothorax
    draw.ellipse([140, 220, 240, 280], fill=(225, 195, 175), outline=(180, 140, 120))
    # White spot lesions (sample for detection)
    for _ in range(12):
        sx = np.random.randint(160, 230)
        sy = np.random.randint(230, 270)
        draw.ellipse([sx-3, sy-3, sx+3, sy+3], fill=(255, 255, 255), outline=(220, 220, 220))
    # Rostrum & antennae
    draw.line([(140, 240), (80, 220)], fill=(200, 150, 130), width=3)
    draw.line([(140, 235), (60, 170)], fill=(210, 170, 150), width=2)
    draw.line([(140, 245), (50, 260)], fill=(210, 170, 150), width=2)
    return img.filter(ImageFilter.GaussianBlur(0.5))
