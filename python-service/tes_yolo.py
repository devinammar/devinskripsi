import os

os.environ["TF_ENABLE_ONEDNN_OPTS"] = "0"

import sys
import time

import cv2
from ultralytics import YOLO

model = YOLO("yolo11l.pt")  # diunduh otomatis (~50 MB) saat pertama kali
img = cv2.imread(sys.argv[1])
if img is None:
    raise SystemExit("gambar tidak terbaca, cek path-nya")
print("ukuran gambar:", img.shape[1], "x", img.shape[0])

for imgsz in (640, 480, 320):
    # pemanasan (panggilan pertama selalu lebih lambat)
    model.predict(img, imgsz=imgsz, classes=[0], conf=0.4, verbose=False)

    waktu = []
    for _ in range(5):
        t = time.time()
        hasil = model.predict(img, imgsz=imgsz, classes=[0], conf=0.4, verbose=False)
        waktu.append(time.time() - t)

    rata = sum(waktu) / len(waktu) * 1000
    print(f"imgsz={imgsz}: rata-rata {rata:.0f} ms | orang terdeteksi: {len(hasil[0].boxes)}")