import sys
import time

import cv2
from deepface import DeepFace
from mtcnn import MTCNN

img = cv2.imread(sys.argv[1])
img = cv2.resize(img, (640, 360))
rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)

det = MTCNN()

print("--- 1) MTCNN langsung (library mtcnn) ---")
for _ in range(3):
    t = time.time()
    wajah = det.detect_faces(rgb)
    print(f"{time.time() - t:.2f} detik, wajah={len(wajah)}")

print("--- 2) DeepFace.represent dengan detector mtcnn (jalur enrollment sekarang) ---")
for _ in range(3):
    t = time.time()
    DeepFace.represent(
        img_path=img,
        model_name="ArcFace",
        detector_backend="mtcnn",
        enforce_detection=True,
        align=True,
    )
    print(f"{time.time() - t:.2f} detik")

print("--- 3) ArcFace saja pada crop wajah (detector_backend=skip) ---")
x, y, w, h = wajah[0]["box"]
x, y = max(x, 0), max(y, 0)
crop = cv2.resize(img[y : y + h, x : x + w], (112, 112))
for _ in range(3):
    t = time.time()
    DeepFace.represent(
        img_path=crop,
        model_name="ArcFace",
        detector_backend="skip",
        enforce_detection=False,
        align=False,
    )
    print(f"{time.time() - t:.2f} detik")