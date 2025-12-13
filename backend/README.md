# PlateWatch Backend - Setup Guide

## Quick Start (Windows)

### 1️⃣ Install Python
- Download from: https://www.python.org/downloads/
- **IMPORTANT**: Check ✅ "Add Python to PATH" during installation
- Minimum version: Python 3.10

### 2️⃣ Install Dependencies
Double-click: **`install_dependencies.bat`**

This will:
- Install FastAPI, PyTorch, YOLO, EasyOCR, OpenCV
- Download ~3-5 GB of packages
- Take 5-10 minutes

### 3️⃣ Start the Backend
Double-click: **`start_backend.bat`**

The server will start at: **http://localhost:8000**

### 4️⃣ Test the API
Open browser: **http://localhost:8000/docs**

You'll see the interactive API documentation (Swagger UI)

---

## Manual Commands

If you prefer command line:

```bash
# Install dependencies

python -m pip install -r requirements.txt

# Start server
python -m uvicorn main:app --reload

# Or with custom host/port
python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

---

## Testing the ML Model

Before starting the server, test the ML model:

```bash
# Run all tests
python test_model.py --all-tests

# Test with a sample image
python test_model.py path/to/image.jpg

# Interactive mode
python test_model.py
```

---

## Configuration

Create `.env` file from template:

```bash
copy .env.example .env
```

Edit `.env` to customize settings:
- Confidence thresholds
- OCR settings
- Visualization options
- Plate validation rules

---

## Troubleshooting

### "Python not found"
- Make sure Python is installed
- Check "Add Python to PATH" was selected
- Restart terminal/command prompt
- Try `py --version` instead of `python --version`

### "uvicorn not found"
- Run: `python -m pip install uvicorn`
- Or re-run: `install_dependencies.bat`

### "Model file not found"
- Make sure `nepalibest.pt` exists in `backend/ml/` folder
- Check file path in logs

### GPU/CUDA errors
- If you don't have NVIDIA GPU, edit `requirements.txt`:
- Remove `+cu121` from torch lines
- Use: `torch==2.1.2` instead of `torch==2.1.2+cu121`

### Dependencies taking too long
- PyTorch is large (~2GB)
- EasyOCR downloads models on first run (~100MB)
- Be patient, this is normal

---

## What's Running

When the backend starts, you'll see:

```
INFO: Starting PlateWatch Backend...
INFO: Initializing database...
INFO: Database initialized successfully
INFO: Preloading YOLO model...
INFO: Loading YOLO model from backend/ml/nepalibest.pt
INFO: YOLO model loaded successfully
INFO: YOLO model preloaded successfully
INFO: PlateWatch Backend startup complete
INFO: Uvicorn running on http://0.0.0.0:8000
```

---

## API Endpoints

Once running:

- **Health Check**: http://localhost:8000/health
- **API Docs**: http://localhost:8000/docs
- **Analyze Image**: POST http://localhost:8000/analyze/image
- **Search Plates**: GET http://localhost:8000/search?plate=BA1
- **List Users**: GET http://localhost:8000/users/

---

## Next Steps

1. ✅ Install Python
2. ✅ Run `install_dependencies.bat`
3. ✅ Test with `python test_model.py --all-tests`
4. ✅ Start server with `start_backend.bat`
5. ✅ Test frontend connection
6. ✅ Upload test images

---

## Need Help?

- Check logs in terminal for error messages
- Verify Python version: `python --version`
- Check installed packages: `python -m pip list`
- Test ML model separately: `python test_model.py`
