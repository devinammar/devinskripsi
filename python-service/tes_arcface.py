import os
import time

import numpy as np
import tensorflow as tf

print("CPU logical:", os.cpu_count())
print("TF:", tf.__version__)
print(
    "thread intra/inter:",
    tf.config.threading.get_intra_op_parallelism_threads(),
    tf.config.threading.get_inter_op_parallelism_threads(),
)
print("TF_ENABLE_ONEDNN_OPTS =", os.environ.get("TF_ENABLE_ONEDNN_OPTS"))

# 1) kecepatan CPU mentah
a = np.random.rand(1500, 1500).astype(np.float32)
a @ a
t = time.time()
for _ in range(5):
    a @ a
dt = time.time() - t
print(f"numpy matmul: {5 * 2 * 1500**3 / dt / 1e9:.1f} GFLOPS")

x = tf.random.normal((1500, 1500))
tf.matmul(x, x).numpy()
t = time.time()
for _ in range(5):
    tf.matmul(x, x).numpy()
dt = time.time() - t
print(f"TF matmul: {5 * 2 * 1500**3 / dt / 1e9:.1f} GFLOPS")

# 2) ArcFace dipanggil langsung
from deepface import DeepFace

try:
    from deepface.modules import modeling

    m = modeling.build_model(task="facial_recognition", model_name="ArcFace")
except Exception:
    m = DeepFace.build_model("ArcFace")
keras_model = m.model
print("input:", keras_model.input_shape, "| parameter:", f"{keras_model.count_params():,}")

img = np.random.rand(1, 112, 112, 3).astype(np.float32)
for _ in range(3):
    t = time.time()
    keras_model(img, training=False).numpy()
    print(f"model(img): {time.time() - t:.2f} detik")
for _ in range(2):
    t = time.time()
    keras_model.predict(img, verbose=0)
    print(f"model.predict: {time.time() - t:.2f} detik")