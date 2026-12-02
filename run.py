import os
import sys

# Ensure backend directory is in pythonpath
current_dir = os.path.dirname(os.path.abspath(__file__))
if current_dir not in sys.path:
    sys.path.insert(0, current_dir)

# Ensure KERAS_HOME is inside workspace
keras_home = os.path.join(current_dir, ".keras")
os.makedirs(keras_home, exist_ok=True)
os.environ.setdefault("KERAS_HOME", keras_home)

import uvicorn

if __name__ == "__main__":
    print("=" * 60)
    print("BlueNeuron AI Shrimp Aquaculture Intelligence Platform")
    print("Server: http://127.0.0.1:8000")
    print("Swagger Docs: http://127.0.0.1:8000/docs")
    print("=" * 60)
    uvicorn.run("app.main:app", host="127.0.0.1", port=8000, reload=False)
