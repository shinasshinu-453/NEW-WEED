# Faster R-CNN Weed Detection Backend

This is the backend for the weed detection system using Faster R-CNN model with PyTorch.

## Project Structure

```
backend/
├── config.py              # Configuration settings
├── data_loader.py         # Dataset loading and preprocessing
├── model.py               # Faster R-CNN model definition
├── train.py               # Training script
├── inference.py           # Inference and detection logic
├── app.py                 # FastAPI server
├── requirements.txt       # Python dependencies
├── checkpoints/           # Model checkpoints (auto-created)
└── logs/                  # Training logs (auto-created)
```

## Installation

1. Install Python dependencies:
```bash
pip install -r requirements.txt
```

## Dataset Preparation

Your dataset should be structured as follows:

```
data/weed_dataset/
├── train/
│   ├── images/           # Training images (.jpg, .png)
│   └── annotations/      # JSON annotation files
└── val/
    ├── images/           # Validation images
    └── annotations/      # JSON annotation files
```

### Annotation Format

Each image should have a corresponding JSON file with the same name:

```json
{
  "image_name": "image_001.jpg",
  "width": 800,
  "height": 600,
  "objects": [
    {
      "category": "weed",
      "bbox": {
        "x_min": 100,
        "y_min": 150,
        "x_max": 250,
        "y_max": 300
      }
    },
    {
      "category": "crop",
      "bbox": {
        "x_min": 400,
        "y_min": 200,
        "x_max": 600,
        "y_max": 500
      }
    }
  ]
}
```

## Training

To train the Faster R-CNN model:

```bash
python train.py
```

The training script will:
- Load your dataset
- Create and train the Faster R-CNN model
- Save checkpoints every 5 epochs
- Save the best model based on validation loss
- Log training progress to `logs/training.log`
- Save training history to `logs/training_history.json`

You can modify training parameters in `config.py`:
- `batch_size`: Batch size (default: 4)
- `num_epochs`: Number of epochs (default: 50)
- `learning_rate`: Learning rate (default: 0.005)
- `device`: Training device ('cuda' or 'cpu')

## Inference API

Start the FastAPI server:

```bash
python app.py
```

Or using uvicorn directly:

```bash
uvicorn app:app --host 0.0.0.0 --port 8000 --reload
```

### API Endpoints

#### 1. Health Check
```
GET /health
```
Check if the API is running and model is loaded.

#### 2. Single Image Detection
```
POST /detect
Content-Type: multipart/form-data

Body: file (image file)
```

Response:
```json
{
  "status": "success",
  "detections": [
    {
      "bbox": {
        "x_min": 100.5,
        "y_min": 150.2,
        "x_max": 250.8,
        "y_max": 300.3
      },
      "confidence": 0.95,
      "class": "weed",
      "class_id": 1
    }
  ],
  "summary": {
    "total_detections": 1,
    "weeds": 1,
    "crops": 0,
    "average_confidence": 0.95
  }
}
```

#### 3. Detection with Visualization
```
POST /detect_with_image
Content-Type: multipart/form-data

Body: file (image file)
```

Returns the image with bounding boxes drawn on it (JPEG format).

#### 4. Model Information
```
GET /model/info
```

Returns model configuration and thresholds.

#### 5. Batch Detection
```
POST /batch_detect
Content-Type: multipart/form-data

Body: files[] (multiple image files)
```

Returns detection results for all images.

## Configuration

Edit `config.py` to customize:

```python
TRAIN_CONFIG = {
    "batch_size": 4,
    "num_epochs": 50,
    "learning_rate": 0.005,
    "weight_decay": 0.0005,
    "momentum": 0.9,
    "num_workers": 4,
    "device": "cuda",
    "num_classes": 2,
    "image_size": (800, 800),
}

INFERENCE_CONFIG = {
    "confidence_threshold": 0.5,
    "nms_threshold": 0.3,
    "device": "cuda",
}
```

## Model Details

- **Architecture**: Faster R-CNN with ResNet50 backbone and FPN
- **Backbone**: ResNet50 pretrained on ImageNet
- **Number of Classes**: 2 (weed, crop)
- **Input Size**: 800x800 (adjustable)
- **Framework**: PyTorch with TorchVision

## Classes

- **Class 0**: Crop
- **Class 1**: Weed

## Requirements

- Python 3.8+
- CUDA 11.0+ (for GPU acceleration)
- 4GB+ VRAM (for training)

## Troubleshooting

1. **Out of Memory (OOM) Error**:
   - Reduce `batch_size` in config.py
   - Reduce `image_size`
   - Use GPU with more VRAM

2. **Model not loading**:
   - Ensure checkpoint exists in `backend/checkpoints/best_model.pt`
   - Train the model first if not present

3. **Dataset not found**:
   - Verify dataset structure matches the required format
   - Check that `DATASET_PATH` in config.py points to correct location
