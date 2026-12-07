import base64
import sys

import requests


def b64(path):
    with open(path, "rb") as f:
        return base64.b64encode(f.read()).decode()


r = requests.post(
    "http://127.0.0.1:8000/enroll/embed",
    json={"images": [b64(p) for p in sys.argv[1:4]]},
)
j = r.json()
if r.status_code == 200:
    print(j["model"], len(j["embeddings"]), "embedding,", len(j["embeddings"][0]), "dimensi")
else:
    print(r.status_code, j)