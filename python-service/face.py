import os

os.environ["TF_ENABLE_ONEDNN_OPTS"] = "0"

import base64
import threading
import time

import cv2
import numpy as np
from deepface import DeepFace
from mtcnn import MTCNN

# ====== PENGATURAN ======
MODEL = "ArcFace"
DETECTOR = "mtcnn"
SKALA = 0.5               # hanya dipakai cek_pose (fitur pose sudah tidak dipakai)
MAX_SISI = 640            # foto diperkecil: sisi terpanjang maksimal segini sebelum deteksi wajah

# Batas pose (fitur pose sudah tidak dipakai, dibiarkan supaya main.py tetap jalan)
YAW_DEPAN_MAX = 0.10
YAW_SAMPING_MIN = 0.15
YAW_SAMPING_MAX = 0.45
ARAH_KIRI = 1
MIN_FACE_CONF = 0.95
MIN_FACE_WIDTH = 100      # px, pada ukuran frame asli
# ========================

_lock = threading.Lock()  # model tidak boleh dipakai dua request sekaligus
_detector = None


def muat_model():
    """Dipanggil sekali saat service start, supaya request pertama tidak lambat."""
    global _detector
    t0 = time.time()
    _detector = MTCNN()

    # panaskan ArcFace
    dummy = np.zeros((112, 112, 3), dtype=np.uint8)
    DeepFace.represent(
        img_path=dummy,
        model_name=MODEL,
        detector_backend="skip",
        enforce_detection=False,
        align=False,
    )

    # panaskan detector MTCNN milik DeepFace juga (jalur yang dipakai saat enrollment)
    kosong = np.zeros((360, 640, 3), dtype=np.uint8)
    DeepFace.represent(
        img_path=kosong,
        model_name=MODEL,
        detector_backend=DETECTOR,
        enforce_detection=False,
        align=True,
    )
    print(f"[face] model siap ({time.time() - t0:.1f} detik)", flush=True)


def decode_gambar(data_url: str) -> np.ndarray:
    b64 = data_url.split(",", 1)[-1]
    arr = np.frombuffer(base64.b64decode(b64), dtype=np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if img is None:
        raise ValueError("gambar tidak bisa dibaca")
    return img


def perkecil(img_bgr, max_sisi=MAX_SISI):
    """Perkecil gambar (rasio tetap) kalau sisi terpanjangnya melebihi max_sisi."""
    h, w = img_bgr.shape[:2]
    terpanjang = max(h, w)
    if terpanjang <= max_sisi:
        return img_bgr
    k = max_sisi / terpanjang
    return cv2.resize(img_bgr, (round(w * k), round(h * k)), interpolation=cv2.INTER_AREA)


def cek_pose(img_bgr, target):
    """Return (ok, pesan, yaw). target: 'depan' | 'kiri' | 'kanan'."""
    rgb = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2RGB)
    kecil = cv2.resize(rgb, None, fx=SKALA, fy=SKALA)

    with _lock:
        wajah = _detector.detect_faces(kecil)

    if len(wajah) == 0:
        return False, "Wajah tidak terdeteksi", None
    if len(wajah) > 1:
        return False, "Terdeteksi lebih dari satu wajah", None

    f = wajah[0]
    if f["confidence"] < MIN_FACE_CONF:
        return False, "Wajah kurang jelas", None
    if f["box"][2] / SKALA < MIN_FACE_WIDTH:
        return False, "Wajah terlalu jauh, dekatkan ke kamera", None

    k = f["keypoints"]
    eye_dist = abs(k["right_eye"][0] - k["left_eye"][0])
    if eye_dist == 0:
        return False, "Wajah kurang jelas", None
    eye_mid_x = (k["left_eye"][0] + k["right_eye"][0]) / 2
    yaw = (k["nose"][0] - eye_mid_x) / eye_dist
    arah = yaw * ARAH_KIRI  # positif = menoleh ke kiri

    if target == "depan":
        ok = abs(yaw) <= YAW_DEPAN_MAX
        return ok, ("Posisi sudah tepat" if ok else "Hadapkan wajah lurus ke depan"), yaw
    if target == "kiri":
        ok = YAW_SAMPING_MIN <= arah <= YAW_SAMPING_MAX
        return ok, ("Posisi sudah tepat" if ok else "Tolehkan wajah sedikit ke kiri"), yaw
    ok = YAW_SAMPING_MIN <= -arah <= YAW_SAMPING_MAX
    return ok, ("Posisi sudah tepat" if ok else "Tolehkan wajah sedikit ke kanan"), yaw


def buat_embedding(img_bgr):
    """Embedding ArcFace dari satu foto yang berisi tepat satu wajah."""
    t0 = time.time()
    img = perkecil(img_bgr)
    with _lock:
        hasil = DeepFace.represent(
            img_path=img,
            model_name=MODEL,
            detector_backend=DETECTOR,
            enforce_detection=True,
            align=True,
        )
    print(
        f"[face] embedding {img.shape[1]}x{img.shape[0]} px: {time.time() - t0:.2f} detik",
        flush=True,
    )
    if len(hasil) != 1:
        raise ValueError(f"terdeteksi {len(hasil)} wajah (harus tepat 1)")
    return hasil[0]["embedding"]