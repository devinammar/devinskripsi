import os
os.environ["TF_ENABLE_ONEDNN_OPTS"] = "0"

import sys
import time

import cv2
from deepface import DeepFace

import face
import watch

MAX_SISI = 320  # sama dengan MTCNN_MAX_SISI di watch.py

img = cv2.imread(sys.argv[1])  # foto/frame berisi 1 wajah
h, w = img.shape[:2]
k = min(1.0, MAX_SISI / max(h, w))
kecil = cv2.resize(img, (round(w * k), round(h * k)), interpolation=cv2.INTER_AREA)


def deteksi():
    return DeepFace.extract_faces(
        img_path=kecil,
        detector_backend=face.DETECTOR,
        enforce_detection=True,
        align=True,
        color_face="rgb",
        normalize_face=False,
    )


crop = watch._ke_bgr_uint8(deteksi()[0]["face"])


def embed():
    return DeepFace.represent(
        img_path=crop,
        model_name=face.MODEL,
        detector_backend="skip",
        enforce_detection=False,
        align=False,
    )


def ukur(nama, fn, n=10, pemanasan=3):
    for _ in range(pemanasan):
        fn()
    t = []
    for _ in range(n):
        s = time.perf_counter()
        fn()
        t.append((time.perf_counter() - s) * 1000)
    print(f"{nama:28s} rata2 {sum(t)/len(t):6.0f} ms | min {min(t):5.0f} | maks {max(t):5.0f}")


ukur("MTCNN (extract_faces 320px)", deteksi)
ukur("ArcFace (represent)", embed)