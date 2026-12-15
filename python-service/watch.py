# =========================================================
# ini agar sesuai dgn cosine similarity (berdasarkan kemiripan)
# =========================================================

# watch.py

import os

os.environ["TF_ENABLE_ONEDNN_OPTS"] = "0"

import threading
import time

import cv2
import numpy as np
from deepface import DeepFace
from ultralytics import YOLO

import face


# =========================================================
# KONFIGURASI
# =========================================================

YOLO_MODEL = "yolo11l.pt"
YOLO_IMGSZ = 320
YOLO_CONF = 0.4
MARGIN_ORANG = 0.10

# MTCNN memproses seluruh frame yang diperkecil 50%
MTCNN_MAX_SISI = 320

# Batas ini tetap 60 px sesuai hasil pengujian
MIN_FACE_WIDTH = 60
JAUH_CONF = 0.80

# Confidence MTCNN hanya dicatat, tidak digunakan untuk
# menggugurkan wajah. Samakan perilakunya dengan test_watch.py.
MIN_FACE_CONF = 0.0

# Ambang cosine similarity: kemiripan >= KEMIRIPAN_MIN dianggap PEMILIK.
# Setara dengan cosine distance <= 0.40 (kemiripan = 1 - distance).
# Default ArcFace di DeepFace: distance 0.68 -> kemiripan 0.32 (perlu dicoba 0.60 dan 0.70).
KEMIRIPAN_MIN = 0.60

# "max"  : kemiripan tertinggi terhadap 3 foto enrollment
# "mean" : rata-rata kemiripan terhadap 3 foto enrollment
KEMIRIPAN_MODE = "max"

print(f"[watch] model YOLO: {YOLO_MODEL}", flush=True)

# =========================================================
# VARIABEL GLOBAL
# =========================================================

_lock_yolo = threading.Lock()

_yolo = None
_pemilik = None


# =========================================================
# INISIALISASI
# =========================================================

def siap() -> bool:
    return _yolo is not None and _pemilik is not None


def mulai(embeddings: list[list[float]]) -> None:
    global _yolo, _pemilik

    if _yolo is None:
        t0 = time.time()

        _yolo = YOLO(YOLO_MODEL)

        _yolo.predict(
            np.zeros((360, 640, 3), dtype=np.uint8),
            imgsz=YOLO_IMGSZ,
            classes=[0],
            verbose=False,
        )

        print(
            f"[watch] YOLO siap ({time.time() - t0:.1f} detik)",
            flush=True,
        )

    print(
        f"[watch] YOLO={YOLO_MODEL} | "
        f"detektor wajah={face.DETECTOR} | "
        f"pengenalan={face.MODEL}",
        flush=True,
    )

    e = np.asarray(embeddings, dtype=np.float32)

    if e.size == 0:
        raise ValueError("Embedding pemilik kosong.")

    # Normalisasi L2 embedding pemilik, supaya dot product = cosine similarity
    norma = np.linalg.norm(e, axis=1, keepdims=True)
    norma = np.maximum(norma, 1e-12)

    _pemilik = e / norma


def berhenti() -> None:
    global _pemilik
    _pemilik = None


# =========================================================
# DETEKSI ORANG DENGAN YOLO
# =========================================================

def _deteksi_orang(img_bgr) -> list[dict]:
    with _lock_yolo:
        hasil = _yolo.predict(
            img_bgr,
            imgsz=YOLO_IMGSZ,
            classes=[0],
            conf=YOLO_CONF,
            verbose=False,
        )

    keluar = []

    for b in hasil[0].boxes:
        x1, y1, x2, y2 = b.xyxy[0].tolist()

        keluar.append(
            {
                "box": [
                    int(x1),
                    int(y1),
                    int(x2 - x1),
                    int(y2 - y1),
                ],
                "conf": round(float(b.conf[0]), 3),
                "wajah": [],
                "jauh": [],
            }
        )

    return keluar


def orang_cepat(img_bgr) -> list[dict]:
    orang = _deteksi_orang(img_bgr)

    return [
        {
            "box": o["box"],
            "conf": o["conf"],
        }
        for o in orang
    ]


# =========================================================
# PENGOLAHAN WAJAH
# =========================================================

def _ke_bgr_uint8(face_rgb) -> np.ndarray:
    f = np.asarray(face_rgb)

    if (
        np.issubdtype(f.dtype, np.floating)
        and f.size
        and np.nanmax(f) <= 1.0
    ):
        f = f * 255.0

    f = np.clip(f, 0, 255).astype(np.uint8)

    return cv2.cvtColor(f, cv2.COLOR_RGB2BGR)


def _tajam(wajah_bgr) -> float:
    h, w = wajah_bgr.shape[:2]

    tengah = wajah_bgr[
        int(h * 0.15):int(h * 0.85),
        int(w * 0.15):int(w * 0.85),
    ]

    abu = cv2.cvtColor(
        cv2.resize(
            tengah,
            (64, 64),
            interpolation=cv2.INTER_AREA,
        ),
        cv2.COLOR_BGR2GRAY,
    )

    return float(
        cv2.Laplacian(abu, cv2.CV_64F).var()
    )


# =========================================================
# DETEKSI WAJAH DENGAN MTCNN PADA SELURUH FRAME
# =========================================================

def _deteksi_wajah_frame(img_bgr) -> tuple[list[dict], list[dict]]:
    h, w = img_bgr.shape[:2]

    # Perkecil seluruh frame agar sisi terpanjang maksimal 320 px.
    skala = min(1.0, MTCNN_MAX_SISI / max(h, w))

    if skala < 1.0:
        kecil = cv2.resize(
            img_bgr,
            (
                max(1, round(w * skala)),
                max(1, round(h * skala)),
            ),
            interpolation=cv2.INTER_AREA,
        )
    else:
        kecil = img_bgr

    # Gunakan skala aktual agar koordinat kembali akurat.
    skala_x = kecil.shape[1] / w
    skala_y = kecil.shape[0] / h

    try:
        with face._lock:
            area_wajah = DeepFace.extract_faces(
                img_path=kecil,
                detector_backend=face.DETECTOR,
                enforce_detection=True,
                align=True,
                color_face="rgb",
                normalize_face=False,
            )

    except ValueError as e:
        if "Face could not be detected" in str(e):
            return [], []

        raise

    dekat = []
    jauh = []

    for wj in area_wajah:
        a = wj["facial_area"]
        conf = float(wj.get("confidence") or 0)

        # Kembalikan koordinat wajah ke ukuran frame asli
        fx = a["x"] / skala_x
        fy = a["y"] / skala_y
        fw = a["w"] / skala_x
        fh = a["h"] / skala_y

        box = [
            int(fx),
            int(fy),
            int(fw),
            int(fh),
        ]

        # Wajah di bawah 60 px dianggap terlalu jauh
        if fw < MIN_FACE_WIDTH:
            if conf >= JAUH_CONF:
                jauh.append(
                    {
                        "lebar": int(fw),
                        "conf": round(conf, 3),
                        "box": box,
                    }
                )

            continue

        # Confidence tetap dicatat, tetapi tidak menjadi
        # syarat untuk melanjutkan pengenalan wajah.
        if conf < MIN_FACE_CONF:
            continue

        wajah_bgr = _ke_bgr_uint8(wj["face"])

        # Ekstraksi embedding ArcFace dari wajah yang sudah
        # dideteksi dan disejajarkan oleh MTCNN.
        with face._lock:
            hasil = DeepFace.represent(
                img_path=wajah_bgr,
                model_name=face.MODEL,
                detector_backend="skip",
                enforce_detection=False,
                align=False,
            )

        v = np.asarray(
            hasil[0]["embedding"],
            dtype=np.float32,
        )

        norma = np.linalg.norm(v)

        if norma < 1e-12:
            continue

        v /= norma

        # Hitung cosine similarity terhadap embedding pemilik.
        # Kedua vektor sudah dinormalisasi L2, jadi dot product = cosine similarity
        # (1.0 = identik, makin kecil = makin berbeda).
        kemiripan = _pemilik @ v

        s = float(
            kemiripan.max()
            if KEMIRIPAN_MODE == "max"
            else kemiripan.mean()
        )

        tajam = _tajam(wajah_bgr)

        dekat.append(
            {
                "kemiripan": round(s, 3),
                "pemilik": s >= KEMIRIPAN_MIN,
                "lebar": int(fw),
                "conf": round(conf, 3),
                "tajam": round(tajam, 1),
                "box": box,
            }
        )

    return dekat, jauh


# =========================================================
# MENGAITKAN WAJAH DENGAN KOTAK ORANG YOLO
# =========================================================

def _pusat_dalam_orang(wajah_box, orang_box) -> tuple[bool, float]:
    fx, fy, fw, fh = wajah_box
    ox, oy, ow, oh = orang_box

    # Perluas kotak orang sedikit agar wajah di dekat
    # batas kotak tetap bisa dikaitkan.
    mx = ow * MARGIN_ORANG
    my = oh * MARGIN_ORANG

    kiri = ox - mx
    atas = oy - my
    kanan = ox + ow + mx
    bawah = oy + oh + my

    pusat_x = fx + fw / 2
    pusat_y = fy + fh / 2

    masuk = (
        kiri <= pusat_x <= kanan
        and atas <= pusat_y <= bawah
    )

    if not masuk:
        return False, float("inf")

    # Nilai untuk memilih orang terdekat jika kotaknya tumpang tindih
    dx = (pusat_x - (ox + ow / 2)) / max(ow, 1)
    dy = (pusat_y - (oy + oh / 2)) / max(oh, 1)

    return True, dx * dx + dy * dy


def _hubungkan_wajah(
    orang: list[dict],
    wajah: list[dict],
    jauh: list[dict],
) -> None:
    # Kaitkan setiap wajah ke kotak orang yang paling sesuai.
    for f in wajah:
        kandidat = []

        for i, o in enumerate(orang):
            masuk, skor = _pusat_dalam_orang(
                f["box"],
                o["box"],
            )

            if masuk:
                kandidat.append((skor, i))

        if kandidat:
            _, indeks = min(kandidat)
            orang[indeks]["wajah"].append(f)

    # Kaitkan wajah yang terlalu jauh dengan kotak orang.
    for j in jauh:
        kandidat = []

        for i, o in enumerate(orang):
            masuk, skor = _pusat_dalam_orang(
                j["box"],
                o["box"],
            )

            if masuk:
                kandidat.append((skor, i))

        if kandidat:
            _, indeks = min(kandidat)
            orang[indeks]["jauh"].append(j)


# =========================================================
# PROSES UTAMA
# =========================================================

def proses(img_bgr) -> dict:
    # 1. YOLO mendeteksi orang pada seluruh frame
    t0 = time.time()

    orang = _deteksi_orang(img_bgr)

    ms_yolo = (time.time() - t0) * 1000

    ms_wajah = 0.0

    # 2. Jika tidak ada orang, MTCNN tidak perlu dijalankan
    if orang:
        t1 = time.time()

        # 3. MTCNN mendeteksi wajah pada seluruh frame
        wajah, jauh = _deteksi_wajah_frame(img_bgr)

        ms_wajah = (time.time() - t1) * 1000

        # 4. Kaitkan hasil wajah ke kotak orang YOLO
        _hubungkan_wajah(
            orang,
            wajah,
            jauh,
        )

    # 5. Tentukan apakah terdapat wajah bukan pemilik
    asing = any(
        not f["pemilik"]
        for o in orang
        for f in o["wajah"]
    )

    return {
        "orang": orang,
        "asing": asing,
        "ms": {
            "yolo": round(ms_yolo),
            "wajah": round(ms_wajah),
            "total": round(ms_yolo + ms_wajah),
        },
    }

# ============================================================================

# # watch.py

# import os

# os.environ["TF_ENABLE_ONEDNN_OPTS"] = "0"

# import threading
# import time

# import cv2
# import numpy as np
# from deepface import DeepFace
# from ultralytics import YOLO

# import face


# # =========================================================
# # KONFIGURASI
# # =========================================================

# YOLO_MODEL = "yolo11l.pt"
# YOLO_IMGSZ = 320
# YOLO_CONF = 0.4
# MARGIN_ORANG = 0.10

# # MTCNN memproses seluruh frame yang diperkecil 50%
# MTCNN_MAX_SISI = 320

# # Batas ini tetap 60 px sesuai hasil pengujian
# MIN_FACE_WIDTH = 60
# JAUH_CONF = 0.80

# # Confidence MTCNN hanya dicatat, tidak digunakan untuk
# # menggugurkan wajah. Samakan perilakunya dengan test_watch.py.
# MIN_FACE_CONF = 0.0

# JARAK_MAKS = 0.40 # Defaultnya dari arcface 0.68 (perlu dicoba diangka 0.3 dan 0.4) -- ini cosine treshold
# JARAK_MODE = "min"

# print(f"[watch] model YOLO: {YOLO_MODEL}", flush=True)

# # =========================================================
# # VARIABEL GLOBAL
# # =========================================================

# _lock_yolo = threading.Lock()

# _yolo = None
# _pemilik = None


# # =========================================================
# # INISIALISASI
# # =========================================================

# def siap() -> bool:
#     return _yolo is not None and _pemilik is not None


# def mulai(embeddings: list[list[float]]) -> None:
#     global _yolo, _pemilik

#     if _yolo is None:
#         t0 = time.time()

#         _yolo = YOLO(YOLO_MODEL)

#         _yolo.predict(
#             np.zeros((360, 640, 3), dtype=np.uint8),
#             imgsz=YOLO_IMGSZ,
#             classes=[0],
#             verbose=False,
#         )

#         print(
#             f"[watch] YOLO siap ({time.time() - t0:.1f} detik)",
#             flush=True,
#         )

#     print(
#         f"[watch] YOLO={YOLO_MODEL} | "
#         f"detektor wajah={face.DETECTOR} | "
#         f"pengenalan={face.MODEL}",
#         flush=True,
#     )

#     e = np.asarray(embeddings, dtype=np.float32)

#     if e.size == 0:
#         raise ValueError("Embedding pemilik kosong.")

#     norma = np.linalg.norm(e, axis=1, keepdims=True)
#     norma = np.maximum(norma, 1e-12)

#     _pemilik = e / norma


# def berhenti() -> None:
#     global _pemilik
#     _pemilik = None


# # =========================================================
# # DETEKSI ORANG DENGAN YOLO
# # =========================================================

# def _deteksi_orang(img_bgr) -> list[dict]:
#     with _lock_yolo:
#         hasil = _yolo.predict(
#             img_bgr,
#             imgsz=YOLO_IMGSZ,
#             classes=[0],
#             conf=YOLO_CONF,
#             verbose=False,
#         )

#     keluar = []

#     for b in hasil[0].boxes:
#         x1, y1, x2, y2 = b.xyxy[0].tolist()

#         keluar.append(
#             {
#                 "box": [
#                     int(x1),
#                     int(y1),
#                     int(x2 - x1),
#                     int(y2 - y1),
#                 ],
#                 "conf": round(float(b.conf[0]), 3),
#                 "wajah": [],
#                 "jauh": [],
#             }
#         )

#     return keluar


# def orang_cepat(img_bgr) -> list[dict]:
#     orang = _deteksi_orang(img_bgr)

#     return [
#         {
#             "box": o["box"],
#             "conf": o["conf"],
#         }
#         for o in orang
#     ]


# # =========================================================
# # PENGOLAHAN WAJAH
# # =========================================================

# def _ke_bgr_uint8(face_rgb) -> np.ndarray:
#     f = np.asarray(face_rgb)

#     if (
#         np.issubdtype(f.dtype, np.floating)
#         and f.size
#         and np.nanmax(f) <= 1.0
#     ):
#         f = f * 255.0

#     f = np.clip(f, 0, 255).astype(np.uint8)

#     return cv2.cvtColor(f, cv2.COLOR_RGB2BGR)


# def _tajam(wajah_bgr) -> float:
#     h, w = wajah_bgr.shape[:2]

#     tengah = wajah_bgr[
#         int(h * 0.15):int(h * 0.85),
#         int(w * 0.15):int(w * 0.85),
#     ]

#     abu = cv2.cvtColor(
#         cv2.resize(
#             tengah,
#             (64, 64),
#             interpolation=cv2.INTER_AREA,
#         ),
#         cv2.COLOR_BGR2GRAY,
#     )

#     return float(
#         cv2.Laplacian(abu, cv2.CV_64F).var()
#     )


# # =========================================================
# # DETEKSI WAJAH DENGAN MTCNN PADA SELURUH FRAME
# # =========================================================

# def _deteksi_wajah_frame(img_bgr) -> tuple[list[dict], list[dict]]:
#     h, w = img_bgr.shape[:2]

#     # Perkecil seluruh frame agar sisi terpanjang maksimal 320 px.
#     skala = min(1.0, MTCNN_MAX_SISI / max(h, w))

#     if skala < 1.0:
#         kecil = cv2.resize(
#             img_bgr,
#             (
#                 max(1, round(w * skala)),
#                 max(1, round(h * skala)),
#             ),
#             interpolation=cv2.INTER_AREA,
#         )
#     else:
#         kecil = img_bgr

#     # Gunakan skala aktual agar koordinat kembali akurat.
#     skala_x = kecil.shape[1] / w
#     skala_y = kecil.shape[0] / h

#     try:
#         with face._lock:
#             area_wajah = DeepFace.extract_faces(
#                 img_path=kecil,
#                 detector_backend=face.DETECTOR,
#                 enforce_detection=True,
#                 align=True,
#                 color_face="rgb",
#                 normalize_face=False,
#             )

#     except ValueError as e:
#         if "Face could not be detected" in str(e):
#             return [], []

#         raise

#     dekat = []
#     jauh = []

#     for wj in area_wajah:
#         a = wj["facial_area"]
#         conf = float(wj.get("confidence") or 0)

#         # Kembalikan koordinat wajah ke ukuran frame asli
#         fx = a["x"] / skala_x
#         fy = a["y"] / skala_y
#         fw = a["w"] / skala_x
#         fh = a["h"] / skala_y

#         box = [
#             int(fx),
#             int(fy),
#             int(fw),
#             int(fh),
#         ]

#         # Wajah di bawah 60 px dianggap terlalu jauh
#         if fw < MIN_FACE_WIDTH:
#             if conf >= JAUH_CONF:
#                 jauh.append(
#                     {
#                         "lebar": int(fw),
#                         "conf": round(conf, 3),
#                         "box": box,
#                     }
#                 )

#             continue

#         # Confidence tetap dicatat, tetapi tidak menjadi
#         # syarat untuk melanjutkan pengenalan wajah.
#         if conf < MIN_FACE_CONF:
#             continue

#         wajah_bgr = _ke_bgr_uint8(wj["face"])

#         # Ekstraksi embedding ArcFace dari wajah yang sudah
#         # dideteksi dan disejajarkan oleh MTCNN.
#         with face._lock:
#             hasil = DeepFace.represent(
#                 img_path=wajah_bgr,
#                 model_name=face.MODEL,
#                 detector_backend="skip",
#                 enforce_detection=False,
#                 align=False,
#             )

#         v = np.asarray(
#             hasil[0]["embedding"],
#             dtype=np.float32,
#         )

#         norma = np.linalg.norm(v)

#         if norma < 1e-12:
#             continue

#         v /= norma

#         # Hitung cosine distance terhadap embedding pemilik
#         jarak = 1.0 - (_pemilik @ v)

#         d = float(
#             jarak.min()
#             if JARAK_MODE == "min"
#             else jarak.mean()
#         )

#         tajam = _tajam(wajah_bgr)

#         dekat.append(
#             {
#                 "jarak": round(d, 3),
#                 "pemilik": d <= JARAK_MAKS,
#                 "lebar": int(fw),
#                 "conf": round(conf, 3),
#                 "tajam": round(tajam, 1),
#                 "box": box,
#             }
#         )

#     return dekat, jauh


# # =========================================================
# # MENGAITKAN WAJAH DENGAN KOTAK ORANG YOLO
# # =========================================================

# def _pusat_dalam_orang(wajah_box, orang_box) -> tuple[bool, float]:
#     fx, fy, fw, fh = wajah_box
#     ox, oy, ow, oh = orang_box

#     # Perluas kotak orang sedikit agar wajah di dekat
#     # batas kotak tetap bisa dikaitkan.
#     mx = ow * MARGIN_ORANG
#     my = oh * MARGIN_ORANG

#     kiri = ox - mx
#     atas = oy - my
#     kanan = ox + ow + mx
#     bawah = oy + oh + my

#     pusat_x = fx + fw / 2
#     pusat_y = fy + fh / 2

#     masuk = (
#         kiri <= pusat_x <= kanan
#         and atas <= pusat_y <= bawah
#     )

#     if not masuk:
#         return False, float("inf")

#     # Nilai untuk memilih orang terdekat jika kotaknya tumpang tindih
#     dx = (pusat_x - (ox + ow / 2)) / max(ow, 1)
#     dy = (pusat_y - (oy + oh / 2)) / max(oh, 1)

#     return True, dx * dx + dy * dy


# def _hubungkan_wajah(
#     orang: list[dict],
#     wajah: list[dict],
#     jauh: list[dict],
# ) -> None:
#     # Kaitkan setiap wajah ke kotak orang yang paling sesuai.
#     for f in wajah:
#         kandidat = []

#         for i, o in enumerate(orang):
#             masuk, skor = _pusat_dalam_orang(
#                 f["box"],
#                 o["box"],
#             )

#             if masuk:
#                 kandidat.append((skor, i))

#         if kandidat:
#             _, indeks = min(kandidat)
#             orang[indeks]["wajah"].append(f)

#     # Kaitkan wajah yang terlalu jauh dengan kotak orang.
#     for j in jauh:
#         kandidat = []

#         for i, o in enumerate(orang):
#             masuk, skor = _pusat_dalam_orang(
#                 j["box"],
#                 o["box"],
#             )

#             if masuk:
#                 kandidat.append((skor, i))

#         if kandidat:
#             _, indeks = min(kandidat)
#             orang[indeks]["jauh"].append(j)


# # =========================================================
# # PROSES UTAMA
# # =========================================================

# def proses(img_bgr) -> dict:
#     # 1. YOLO mendeteksi orang pada seluruh frame
#     t0 = time.time()

#     orang = _deteksi_orang(img_bgr)

#     ms_yolo = (time.time() - t0) * 1000

#     ms_wajah = 0.0

#     # 2. Jika tidak ada orang, MTCNN tidak perlu dijalankan
#     if orang:
#         t1 = time.time()

#         # 3. MTCNN mendeteksi wajah pada seluruh frame
#         wajah, jauh = _deteksi_wajah_frame(img_bgr)

#         ms_wajah = (time.time() - t1) * 1000

#         # 4. Kaitkan hasil wajah ke kotak orang YOLO
#         _hubungkan_wajah(
#             orang,
#             wajah,
#             jauh,
#         )

#     # 5. Tentukan apakah terdapat wajah bukan pemilik
#     asing = any(
#         not f["pemilik"]
#         for o in orang
#         for f in o["wajah"]
#     )

#     return {
#         "orang": orang,
#         "asing": asing,
#         "ms": {
#             "yolo": round(ms_yolo),
#             "wajah": round(ms_wajah),
#             "total": round(ms_yolo + ms_wajah),
#         },
#     }
# __________________________________________________________________________________

# # ini yg dikasih sedikit perubahan agar klo wajah atau kepala gerak2, model ga tiba2 mengubah deteksi kotak menjadi "bukan pemilik"
# # tapi harus tetap dicek apakah sedikit perubahan tersebut bikin jadi lebih baik atau sama aja (tetep tiba2 mengubah deteksi kotak menjadi "bukan pemilik")

# # watch.py

# import os

# os.environ["TF_ENABLE_ONEDNN_OPTS"] = "0"

# import threading
# import time

# import cv2
# import numpy as np
# from deepface import DeepFace
# from ultralytics import YOLO

# import face  # memakai MODEL, DETECTOR, dan _lock yang sama dengan enrollment

# # ====== PENGATURAN ======
# YOLO_MODEL = "yolo11l.pt"
# YOLO_IMGSZ = 320        # 640 / 480 / 320 (lebih kecil = lebih cepat; orang jauh memang tidak dipakai karena wajahnya difilter)
# YOLO_CONF = 0.4         # ngoprek memakai 0.5; naikkan jika benda bukan orang sering terdeteksi
# MARGIN_ORANG = 0.10     # kotak orang diperlebar 10% sebelum dipotong (hanya dipakai jika MTCNN_SELURUH_FRAME = False)
# MTCNN_SELURUH_FRAME = True  # True = seperti ngoprek (MTCNN di seluruh frame); False = per potongan orang
# MTCNN_MAX_SISI = 320    # gambar diperkecil sampai sisi terpanjang segini sebelum MTCNN (frame 640 px -> skala 0.5 seperti ngoprek)
# MIN_FACE_CONF = 0.95    # keyakinan MTCNN minimum
# MIN_FACE_WIDTH = 60     # lebih dari jarak ± 1 meter wajah tidak akan terdeteksi (60 px kira-kira 1 meter)
# JAUH_CONF = 0.80        # keyakinan MTCNN minimum agar wajah kecil ditandai "terlalu jauh"
# JARAK_MAKS = 0.68       # cosine distance; kurang dari atau sama dengan ini dianggap PEMILIK
# JARAK_MODE = "min"      # "min": jarak terkecil ke 3 foto enrollment, "mean": rata-rata

# # SEMENTARA (kalibrasi): catatan jarak/tajam/lebar tiap wajah, ditulis otomatis ke file ini
# LOG_UJI = os.path.join(os.path.dirname(os.path.abspath(__file__)), "log_uji_watch.csv")

# # SEMENTARA (debug): simpan crop wajah yang dinilai BUKAN PEMILIK supaya bisa dilihat
# DEBUG_SIMPAN_WAJAH = True
# DEBUG_MAKS = 40  # maksimal jumlah kejadian yang disimpan per sesi
# DEBUG_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "debug_wajah")
# # ========================

# _lock_yolo = threading.Lock()
# _yolo = None
# _pemilik = None  # embedding pemilik (n x 512), sudah dinormalisasi
# _debug_n = 0


# def siap() -> bool:
#     return _yolo is not None and _pemilik is not None


# def mulai(embeddings: list[list[float]]) -> None:
#     """Dipanggil saat Mode Pengawasan dimulai: muat YOLO (sekali) + simpan embedding pemilik di memori."""
#     global _yolo, _pemilik
#     if _yolo is None:
#         t0 = time.time()
#         _yolo = YOLO(YOLO_MODEL)
#         _yolo.predict(
#             np.zeros((360, 640, 3), np.uint8), imgsz=YOLO_IMGSZ, classes=[0], verbose=False
#         )  # pemanasan
#         print(f"[watch] YOLO siap ({time.time() - t0:.1f} detik)", flush=True)
#     print(
#         f"[watch] YOLO={YOLO_MODEL} | detektor wajah={face.DETECTOR} | pengenalan={face.MODEL} "
#         f"| MTCNN seluruh frame={MTCNN_SELURUH_FRAME}",
#         flush=True,
#     )
#     e = np.array(embeddings, dtype=np.float32)
#     _pemilik = e / np.linalg.norm(e, axis=1, keepdims=True)


# def berhenti() -> None:
#     global _pemilik
#     _pemilik = None


# def orang_cepat(img_bgr) -> list[dict]:
#     """Hanya YOLO (ringan): melacak posisi orang di antara dua hasil pengenalan wajah."""
#     with _lock_yolo:
#         hasil = _yolo.predict(
#             img_bgr, imgsz=YOLO_IMGSZ, classes=[0], conf=YOLO_CONF, verbose=False
#         )
#     keluar = []
#     for b in hasil[0].boxes:
#         x1, y1, x2, y2 = b.xyxy[0].tolist()
#         keluar.append(
#             {
#                 "box": [int(x1), int(y1), int(x2 - x1), int(y2 - y1)],
#                 "conf": round(float(b.conf[0]), 3),
#             }
#         )
#     return keluar


# def _ke_bgr_uint8(face_rgb) -> np.ndarray:
#     """Crop RGB dari extract_faces -> BGR uint8 (rentang 0-255) untuk ArcFace."""
#     f = np.asarray(face_rgb)
#     if np.issubdtype(f.dtype, np.floating) and f.size and np.nanmax(f) <= 1.0:
#         f = f * 255.0
#     f = np.clip(f, 0, 255).astype(np.uint8)
#     return cv2.cvtColor(f, cv2.COLOR_RGB2BGR)


# def _tajam(wajah_bgr) -> float:
#     """Ketajaman wajah (variance of Laplacian pada bagian tengah, ukuran dinormalkan): kecil = buram."""
#     h, w = wajah_bgr.shape[:2]
#     tengah = wajah_bgr[int(h * 0.15) : int(h * 0.85), int(w * 0.15) : int(w * 0.85)]
#     abu = cv2.cvtColor(cv2.resize(tengah, (64, 64), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)
#     return float(cv2.Laplacian(abu, cv2.CV_64F).var())


# def _simpan_debug(wajah_bgr, d: float, tajam: float, crop_kecil) -> None:
#     """SEMENTARA: simpan gambar yang diterima ArcFace (_wajah) dan gambar sebelum MTCNN (_crop)."""
#     global _debug_n
#     if _debug_n >= DEBUG_MAKS:
#         return
#     _debug_n += 1
#     os.makedirs(DEBUG_DIR, exist_ok=True)
#     nama = f"{time.strftime('%H%M%S')}_j{d:.2f}_t{tajam:.0f}"
#     cv2.imwrite(os.path.join(DEBUG_DIR, nama + "_wajah.png"), wajah_bgr)
#     cv2.imwrite(os.path.join(DEBUG_DIR, nama + "_crop.png"), crop_kecil)


# def _wajah_di(crop, off_x: int, off_y: int) -> tuple[list[dict], list[dict]]:
#     """MTCNN -> filter ukuran -> ArcFace pada sebuah gambar (potongan orang atau seluruh frame).
#     Mengembalikan (wajah yang dinilai, wajah yang terlalu jauh/dilewati), koordinat dalam koordinat frame."""
#     # MTCNN lambat pada gambar besar, jadi gambar diperkecil dulu (seperti SKALA di ngoprek)
#     tinggi, lebar_crop = crop.shape[:2]
#     s = min(1.0, MTCNN_MAX_SISI / max(tinggi, lebar_crop))
#     if s < 1.0:
#         kecil = cv2.resize(
#             crop,
#             (max(1, round(lebar_crop * s)), max(1, round(tinggi * s))),
#             interpolation=cv2.INTER_AREA,
#         )
#     else:
#         kecil = crop

#     # 1) MTCNN: cari wajah dulu (belum menghitung embedding)
#     try:
#         with face._lock:
#             area_wajah = DeepFace.extract_faces(
#                 img_path=kecil,
#                 detector_backend=face.DETECTOR,
#                 enforce_detection=True,
#                 align=True,
#                 color_face="rgb",
#                 normalize_face=False,
#             )
#     except ValueError as e:
#         if "Face could not be detected" in str(e):
#             return [], []  # tidak ada wajah di gambar ini
#         raise

#     dekat, jauh = [], []
#     for wj in area_wajah:
#         a = wj["facial_area"]
#         conf = float(wj.get("confidence") or 0)

#         # ukuran dikembalikan ke skala asli sebelum dibandingkan dengan MIN_FACE_WIDTH
#         fx, fy = a["x"] / s, a["y"] / s
#         fw, fh = a["w"] / s, a["h"] / s
#         box = [off_x + int(fx), off_y + int(fy), int(fw), int(fh)]

#         # 2) FILTER UKURAN: wajah kecil/jauh dilewati, tidak diteruskan ke ArcFace
#         if fw < MIN_FACE_WIDTH:
#             if conf >= JAUH_CONF:
#                 jauh.append({"lebar": int(fw), "conf": round(conf, 3), "box": box})
#             continue
#         if conf < MIN_FACE_CONF:
#             continue

#         # 3) ArcFace hanya untuk wajah yang lolos filter
#         wajah_bgr = _ke_bgr_uint8(wj["face"])
#         with face._lock:
#             hasil = DeepFace.represent(
#                 img_path=wajah_bgr,
#                 model_name=face.MODEL,
#                 detector_backend="skip",
#                 enforce_detection=False,
#                 align=False,
#             )
#         v = np.array(hasil[0]["embedding"], dtype=np.float32)
#         v /= np.linalg.norm(v)
#         jarak = 1.0 - _pemilik @ v
#         d = float(jarak.min() if JARAK_MODE == "min" else jarak.mean())
#         tajam = _tajam(wajah_bgr)

#         if DEBUG_SIMPAN_WAJAH and d > JARAK_MAKS:
#             _simpan_debug(wajah_bgr, d, tajam, kecil)

#         dekat.append(
#             {
#                 "jarak": round(d, 3),
#                 "pemilik": d <= JARAK_MAKS,
#                 "lebar": int(fw),
#                 "conf": round(conf, 3),
#                 "tajam": round(tajam, 1),
#                 "box": box,
#             }
#         )
#     return dekat, jauh


# def _catat(orang: list[dict]) -> None:
#     """SEMENTARA (kalibrasi): tulis jarak/tajam/lebar tiap wajah ke CSV supaya tidak perlu dicatat manual."""
#     waktu = time.strftime("%H:%M:%S")
#     baris = []
#     for o in orang:
#         for f in o["wajah"]:
#             baris.append(f"{waktu},{f['jarak']},{f['tajam']},{f['lebar']},dinilai")
#         for j in o["jauh"]:
#             baris.append(f"{waktu},,,{j['lebar']},jauh")
#     if not baris:
#         return
#     baru = not os.path.exists(LOG_UJI)
#     with open(LOG_UJI, "a", encoding="utf-8") as fl:
#         if baru:
#             fl.write("waktu,jarak,tajam,lebar,status\n")
#         fl.write("\n".join(baris) + "\n")


# def _milik(box_orang, f) -> bool:
#     """Apakah pusat kotak wajah f berada di dalam kotak orang?"""
#     x, y, w, h = box_orang
#     cx = f["box"][0] + f["box"][2] / 2
#     cy = f["box"][1] + f["box"][3] / 2
#     return x <= cx <= x + w and y <= cy <= y + h


# def proses(img_bgr) -> dict:
#     """Satu frame -> daftar orang + wajahnya + status pemilik/asing + waktu tiap tahap."""
#     h, w = img_bgr.shape[:2]

#     t0 = time.time()
#     with _lock_yolo:
#         hasil = _yolo.predict(
#             img_bgr, imgsz=YOLO_IMGSZ, classes=[0], conf=YOLO_CONF, verbose=False
#         )
#     ms_yolo = (time.time() - t0) * 1000

#     ms_wajah = 0.0
#     semua_dekat, semua_jauh = [], []
#     if MTCNN_SELURUH_FRAME and len(hasil[0].boxes):
#         t1 = time.time()
#         semua_dekat, semua_jauh = _wajah_di(img_bgr, 0, 0)
#         ms_wajah = (time.time() - t1) * 1000

#     orang = []
#     for b in hasil[0].boxes:
#         x1, y1, x2, y2 = b.xyxy[0].tolist()
#         box = [int(x1), int(y1), int(x2 - x1), int(y2 - y1)]

#         if MTCNN_SELURUH_FRAME:
#             wajah = [f for f in semua_dekat if _milik(box, f)]
#             jauh = [f for f in semua_jauh if _milik(box, f)]
#         else:
#             mx, my = (x2 - x1) * MARGIN_ORANG, (y2 - y1) * MARGIN_ORANG
#             cx1, cy1 = max(int(x1 - mx), 0), max(int(y1 - my), 0)
#             cx2, cy2 = min(int(x2 + mx), w), min(int(y2 + my), h)
#             crop = img_bgr[cy1:cy2, cx1:cx2]
#             t1 = time.time()
#             wajah, jauh = _wajah_di(crop, cx1, cy1) if crop.size else ([], [])
#             ms_wajah += (time.time() - t1) * 1000

#         orang.append(
#             {"box": box, "conf": round(float(b.conf[0]), 3), "wajah": wajah, "jauh": jauh}
#         )

#     _catat(orang)

#     asing = any(not f["pemilik"] for o in orang for f in o["wajah"])
#     return {
#         "orang": orang,
#         "asing": asing,
#         "ms": {"yolo": round(ms_yolo), "wajah": round(ms_wajah), "total": round(ms_yolo + ms_wajah)},
#     }

# _________________________________________________________________________________

# import os

# os.environ["TF_ENABLE_ONEDNN_OPTS"] = "0"

# import threading
# import time

# import cv2
# import numpy as np
# from deepface import DeepFace
# from ultralytics import YOLO

# import face  # memakai MODEL, DETECTOR, dan _lock yang sama dengan enrollment

# # ====== PENGATURAN ======
# YOLO_MODEL = "yolo11l.pt"
# YOLO_IMGSZ = 320        # 640 / 480 / 320 (lebih kecil = lebih cepat; orang jauh memang tidak dipakai karena wajahnya difilter)
# YOLO_CONF = 0.4         # ngoprek memakai 0.5; naikkan jika benda bukan orang sering terdeteksi
# MARGIN_ORANG = 0.10     # kotak orang diperlebar 10% sebelum dipotong
# MTCNN_MAX_SISI = 320    # potongan orang diperkecil sampai sisi terpanjang segini sebelum MTCNN (lebih cepat)
# MIN_FACE_CONF = 0.95    # keyakinan MTCNN minimum
# MIN_FACE_WIDTH = 60     # lebih dari jarak ± 1 meter wajah tidak akan terdeteksi (60 px kira-kira 1 meter)
# JAUH_CONF = 0.80        # keyakinan MTCNN minimum agar wajah kecil ditandai "terlalu jauh"
# JARAK_MAKS = 0.68       # cosine distance; kurang dari atau sama dengan ini dianggap PEMILIK
# JARAK_MODE = "min"      # "min": jarak terkecil ke 3 foto enrollment, "mean": rata-rata

# # SEMENTARA (kalibrasi): catatan jarak/tajam/lebar tiap wajah, ditulis otomatis ke file ini
# LOG_UJI = os.path.join(os.path.dirname(os.path.abspath(__file__)), "log_uji_watch.csv")

# # SEMENTARA (debug): simpan crop wajah yang dinilai BUKAN PEMILIK supaya bisa dilihat
# DEBUG_SIMPAN_WAJAH = True
# DEBUG_MAKS = 40  # maksimal jumlah kejadian yang disimpan per sesi
# DEBUG_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "debug_wajah")
# # ========================

# _lock_yolo = threading.Lock()
# _yolo = None
# _pemilik = None  # embedding pemilik (n x 512), sudah dinormalisasi
# _debug_n = 0


# def siap() -> bool:
#     return _yolo is not None and _pemilik is not None


# def mulai(embeddings: list[list[float]]) -> None:
#     """Dipanggil saat Mode Pengawasan dimulai: muat YOLO (sekali) + simpan embedding pemilik di memori."""
#     global _yolo, _pemilik
#     if _yolo is None:
#         t0 = time.time()
#         _yolo = YOLO(YOLO_MODEL)
#         _yolo.predict(
#             np.zeros((360, 640, 3), np.uint8), imgsz=YOLO_IMGSZ, classes=[0], verbose=False
#         )  # pemanasan
#         print(f"[watch] YOLO siap ({time.time() - t0:.1f} detik)", flush=True)
#     print(
#         f"[watch] YOLO={YOLO_MODEL} | detektor wajah={face.DETECTOR} | pengenalan={face.MODEL}",
#         flush=True,
#     )
#     e = np.array(embeddings, dtype=np.float32)
#     _pemilik = e / np.linalg.norm(e, axis=1, keepdims=True)


# def berhenti() -> None:
#     global _pemilik
#     _pemilik = None


# def orang_cepat(img_bgr) -> list[dict]:
#     """Hanya YOLO (ringan): melacak posisi orang di antara dua hasil pengenalan wajah."""
#     with _lock_yolo:
#         hasil = _yolo.predict(
#             img_bgr, imgsz=YOLO_IMGSZ, classes=[0], conf=YOLO_CONF, verbose=False
#         )
#     keluar = []
#     for b in hasil[0].boxes:
#         x1, y1, x2, y2 = b.xyxy[0].tolist()
#         keluar.append(
#             {
#                 "box": [int(x1), int(y1), int(x2 - x1), int(y2 - y1)],
#                 "conf": round(float(b.conf[0]), 3),
#             }
#         )
#     return keluar


# def _ke_bgr_uint8(face_rgb) -> np.ndarray:
#     """Crop RGB dari extract_faces -> BGR uint8 (rentang 0-255) untuk ArcFace."""
#     f = np.asarray(face_rgb)
#     if np.issubdtype(f.dtype, np.floating) and f.size and np.nanmax(f) <= 1.0:
#         f = f * 255.0
#     f = np.clip(f, 0, 255).astype(np.uint8)
#     return cv2.cvtColor(f, cv2.COLOR_RGB2BGR)


# def _tajam(wajah_bgr) -> float:
#     """Ketajaman wajah (variance of Laplacian pada bagian tengah, ukuran dinormalkan): kecil = buram."""
#     h, w = wajah_bgr.shape[:2]
#     tengah = wajah_bgr[int(h * 0.15) : int(h * 0.85), int(w * 0.15) : int(w * 0.85)]
#     abu = cv2.cvtColor(cv2.resize(tengah, (64, 64), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)
#     return float(cv2.Laplacian(abu, cv2.CV_64F).var())


# def _simpan_debug(wajah_bgr, d: float, tajam: float, crop_kecil) -> None:
#     """SEMENTARA: simpan gambar yang diterima ArcFace (_wajah) dan potongan orang sebelum MTCNN (_crop)."""
#     global _debug_n
#     if _debug_n >= DEBUG_MAKS:
#         return
#     _debug_n += 1
#     os.makedirs(DEBUG_DIR, exist_ok=True)
#     nama = f"{time.strftime('%H%M%S')}_j{d:.2f}_t{tajam:.0f}"
#     cv2.imwrite(os.path.join(DEBUG_DIR, nama + "_wajah.png"), wajah_bgr)
#     cv2.imwrite(os.path.join(DEBUG_DIR, nama + "_crop.png"), crop_kecil)


# def _wajah_di(crop, off_x: int, off_y: int) -> tuple[list[dict], list[dict]]:
#     """MTCNN -> filter ukuran -> ArcFace pada potongan satu orang.
#     Mengembalikan (wajah yang dinilai, wajah yang terlalu jauh/dilewati), koordinat dalam koordinat frame."""
#     # MTCNN lambat pada gambar besar, jadi potongan diperkecil dulu (seperti SKALA di ngoprek)
#     tinggi, lebar_crop = crop.shape[:2]
#     s = min(1.0, MTCNN_MAX_SISI / max(tinggi, lebar_crop))
#     if s < 1.0:
#         kecil = cv2.resize(
#             crop,
#             (max(1, round(lebar_crop * s)), max(1, round(tinggi * s))),
#             interpolation=cv2.INTER_AREA,
#         )
#     else:
#         kecil = crop

#     # 1) MTCNN: cari wajah dulu (belum menghitung embedding)
#     try:
#         with face._lock:
#             area_wajah = DeepFace.extract_faces(
#                 img_path=kecil,
#                 detector_backend=face.DETECTOR,
#                 enforce_detection=True,
#                 align=True,
#                 color_face="rgb",
#                 normalize_face=False,
#             )
#     except ValueError as e:
#         if "Face could not be detected" in str(e):
#             return [], []  # tidak ada wajah di potongan ini
#         raise

#     dekat, jauh = [], []
#     for wj in area_wajah:
#         a = wj["facial_area"]
#         conf = float(wj.get("confidence") or 0)

#         # ukuran dikembalikan ke skala asli sebelum dibandingkan dengan MIN_FACE_WIDTH
#         fx, fy = a["x"] / s, a["y"] / s
#         fw, fh = a["w"] / s, a["h"] / s
#         box = [off_x + int(fx), off_y + int(fy), int(fw), int(fh)]

#         # 2) FILTER UKURAN: wajah kecil/jauh dilewati, tidak diteruskan ke ArcFace
#         if fw < MIN_FACE_WIDTH:
#             if conf >= JAUH_CONF:
#                 jauh.append({"lebar": int(fw), "conf": round(conf, 3), "box": box})
#             continue
#         if conf < MIN_FACE_CONF:
#             continue

#         # 3) ArcFace hanya untuk wajah yang lolos filter
#         wajah_bgr = _ke_bgr_uint8(wj["face"])
#         with face._lock:
#             hasil = DeepFace.represent(
#                 img_path=wajah_bgr,
#                 model_name=face.MODEL,
#                 detector_backend="skip",
#                 enforce_detection=False,
#                 align=False,
#             )
#         v = np.array(hasil[0]["embedding"], dtype=np.float32)
#         v /= np.linalg.norm(v)
#         jarak = 1.0 - _pemilik @ v
#         d = float(jarak.min() if JARAK_MODE == "min" else jarak.mean())
#         tajam = _tajam(wajah_bgr)

#         if DEBUG_SIMPAN_WAJAH and d > JARAK_MAKS:
#             _simpan_debug(wajah_bgr, d, tajam, kecil)

#         dekat.append(
#             {
#                 "jarak": round(d, 3),
#                 "pemilik": d <= JARAK_MAKS,
#                 "lebar": int(fw),
#                 "conf": round(conf, 3),
#                 "tajam": round(tajam, 1),
#                 "box": box,
#             }
#         )
#     return dekat, jauh


# def _catat(orang: list[dict]) -> None:
#     """SEMENTARA (kalibrasi): tulis jarak/tajam/lebar tiap wajah ke CSV supaya tidak perlu dicatat manual."""
#     waktu = time.strftime("%H:%M:%S")
#     baris = []
#     for o in orang:
#         for f in o["wajah"]:
#             baris.append(f"{waktu},{f['jarak']},{f['tajam']},{f['lebar']},dinilai")
#         for j in o["jauh"]:
#             baris.append(f"{waktu},,,{j['lebar']},jauh")
#     if not baris:
#         return
#     baru = not os.path.exists(LOG_UJI)
#     with open(LOG_UJI, "a", encoding="utf-8") as fl:
#         if baru:
#             fl.write("waktu,jarak,tajam,lebar,status\n")
#         fl.write("\n".join(baris) + "\n")


# def proses(img_bgr) -> dict:
#     """Satu frame -> daftar orang + wajahnya + status pemilik/asing + waktu tiap tahap."""
#     h, w = img_bgr.shape[:2]

#     t0 = time.time()
#     with _lock_yolo:
#         hasil = _yolo.predict(
#             img_bgr, imgsz=YOLO_IMGSZ, classes=[0], conf=YOLO_CONF, verbose=False
#         )
#     ms_yolo = (time.time() - t0) * 1000

#     orang = []
#     ms_wajah = 0.0
#     for b in hasil[0].boxes:
#         x1, y1, x2, y2 = b.xyxy[0].tolist()
#         mx, my = (x2 - x1) * MARGIN_ORANG, (y2 - y1) * MARGIN_ORANG
#         cx1, cy1 = max(int(x1 - mx), 0), max(int(y1 - my), 0)
#         cx2, cy2 = min(int(x2 + mx), w), min(int(y2 + my), h)
#         crop = img_bgr[cy1:cy2, cx1:cx2]

#         t1 = time.time()
#         wajah, jauh = _wajah_di(crop, cx1, cy1) if crop.size else ([], [])
#         ms_wajah += (time.time() - t1) * 1000

#         orang.append(
#             {
#                 "box": [int(x1), int(y1), int(x2 - x1), int(y2 - y1)],
#                 "conf": round(float(b.conf[0]), 3),
#                 "wajah": wajah,
#                 "jauh": jauh,
#             }
#         )

#     _catat(orang)

#     asing = any(not f["pemilik"] for o in orang for f in o["wajah"])
#     return {
#         "orang": orang,
#         "asing": asing,
#         "ms": {"yolo": round(ms_yolo), "wajah": round(ms_wajah), "total": round(ms_yolo + ms_wajah)},
#     }