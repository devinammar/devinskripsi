# =========================================================
# ini agar sesuai dgn cosine similarity (berdasarkan kemiripan)
# =========================================================

import base64
from pathlib import Path
import sys
import time

import cv2
import requests

API = "http://127.0.0.1:8000"


def data_url(path, lebar=640):
    img = cv2.imread(path)
    if img is None:
        raise SystemExit(f"gambar tidak terbaca: {path}")
    if img.shape[1] > lebar:
        k = lebar / img.shape[1]
        img = cv2.resize(img, (lebar, round(img.shape[0] * k)), interpolation=cv2.INTER_AREA)
    ok, buf = cv2.imencode(".jpg", img, [cv2.IMWRITE_JPEG_QUALITY, 85])
    if not ok:
        raise SystemExit(f"gagal encode gambar: {path}")
    return "data:image/jpeg;base64," + base64.b64encode(buf).decode()


def nama_ringkas(path_str):
    parts = Path(path_str).parts
    return "/".join(parts[-2:]) if len(parts) >= 2 else path_str


if len(sys.argv) < 4:
    raise SystemExit("Pakai: python script.py <enroll1> <enroll2> <enroll3> [uji1 uji2 ...]")

enroll, uji = sys.argv[1:4], sys.argv[4:]

r = requests.post(f"{API}/enroll/embed", json={"images": [data_url(p) for p in enroll]}, timeout=300)
r.raise_for_status()
emb = r.json().get("embeddings", [])
print("embedding pemilik:", len(emb))

r = requests.post(f"{API}/watch/start", json={"embeddings": emb}, timeout=300)
print("watch/start:", r.status_code, r.text)

for p in uji:
    t = time.time()
    r = requests.post(f"{API}/watch/frame", json={"image": data_url(p)}, timeout=300)
    dt = (time.time() - t) * 1000
    print("\n===", nama_ringkas(p), f"({dt:.0f} ms total)")
    if r.status_code != 200:
        print(r.status_code, r.text)
        continue
    hasil = r.json()
    orang_list = hasil.get("orang") or []
    print("waktu (ms):", hasil.get("ms"), "| asing:", hasil.get("asing"), "| jumlah orang:", len(orang_list))
    for i, o in enumerate(orang_list):
        wajah_list = o.get("wajah") or []
        print(f"  orang {i + 1}: conf={o.get('conf')}, wajah valid={len(wajah_list)}")
        for f in wajah_list:
            label = "PEMILIK" if f.get("pemilik") else "ASING"
            print(f"    -> {label}  kemiripan={f.get('kemiripan')}  lebar wajah={f.get('lebar')}px")

# ============================================================================

# import base64
# from pathlib import Path
# import sys
# import time

# import cv2
# import requests

# API = "http://127.0.0.1:8000"


# def data_url(path, lebar=640):
#     img = cv2.imread(path)
#     if img is None:
#         raise SystemExit(f"gambar tidak terbaca: {path}")
#     if img.shape[1] > lebar:
#         k = lebar / img.shape[1]
#         img = cv2.resize(img, (lebar, round(img.shape[0] * k)), interpolation=cv2.INTER_AREA)
#     ok, buf = cv2.imencode(".jpg", img, [cv2.IMWRITE_JPEG_QUALITY, 85])
#     if not ok:
#         raise SystemExit(f"gagal encode gambar: {path}")
#     return "data:image/jpeg;base64," + base64.b64encode(buf).decode()


# def nama_ringkas(path_str):
#     parts = Path(path_str).parts
#     return "/".join(parts[-2:]) if len(parts) >= 2 else path_str


# if len(sys.argv) < 4:
#     raise SystemExit("Pakai: python script.py <enroll1> <enroll2> <enroll3> [uji1 uji2 ...]")

# enroll, uji = sys.argv[1:4], sys.argv[4:]

# r = requests.post(f"{API}/enroll/embed", json={"images": [data_url(p) for p in enroll]}, timeout=300)
# r.raise_for_status()
# emb = r.json().get("embeddings", [])
# print("embedding pemilik:", len(emb))

# r = requests.post(f"{API}/watch/start", json={"embeddings": emb}, timeout=300)
# print("watch/start:", r.status_code, r.text)

# for p in uji:
#     t = time.time()
#     r = requests.post(f"{API}/watch/frame", json={"image": data_url(p)}, timeout=300)
#     dt = (time.time() - t) * 1000
#     print("\n===", nama_ringkas(p), f"({dt:.0f} ms total)")
#     if r.status_code != 200:
#         print(r.status_code, r.text)
#         continue
#     hasil = r.json()
#     orang_list = hasil.get("orang") or []
#     print("waktu (ms):", hasil.get("ms"), "| asing:", hasil.get("asing"), "| jumlah orang:", len(orang_list))
#     for i, o in enumerate(orang_list):
#         wajah_list = o.get("wajah") or []
#         print(f"  orang {i + 1}: conf={o.get('conf')}, wajah valid={len(wajah_list)}")
#         for f in wajah_list:
#             label = "PEMILIK" if f.get("pemilik") else "ASING"
#             print(f"    -> {label}  jarak={f.get('jarak')}  lebar wajah={f.get('lebar')}px")