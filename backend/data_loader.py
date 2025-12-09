import os
import json
import torch
import torchvision.transforms as transforms
from torch.utils.data import Dataset, DataLoader
from PIL import Image
import numpy as np
from pathlib import Path
from config import TRAIN_CONFIG

class WeedDetectionDataset(Dataset):
    def __init__(self, dataset_path, split="train", transforms=None):
        self.dataset_path = Path(dataset_path)
        self.split = split
        self.transforms = transforms
        
        self.image_dir = self.dataset_path / split / "images"
        self.annotations_dir = self.dataset_path / split / "annotations"
        
        if not self.image_dir.exists():
            raise FileNotFoundError(f"Image directory not found: {self.image_dir}")
        if not self.annotations_dir.exists():
            raise FileNotFoundError(f"Annotations directory not found: {self.annotations_dir}")
        
        self.image_files = sorted([f for f in os.listdir(self.image_dir) 
                                  if f.endswith(('.jpg', '.jpeg', '.png'))])
    
    def __len__(self):
        return len(self.image_files)
    
    def __getitem__(self, idx):
        img_name = self.image_files[idx]
        img_path = self.image_dir / img_name
        
        image = Image.open(img_path).convert("RGB")
        
        annotation_name = img_name.replace(Path(img_name).suffix, ".json")
        annotation_path = self.annotations_dir / annotation_name
        
        with open(annotation_path, 'r') as f:
            annotation = json.load(f)
        
        boxes = []
        labels = []
        
        for obj in annotation.get("objects", []):
            x_min = obj["bbox"]["x_min"]
            y_min = obj["bbox"]["y_min"]
            x_max = obj["bbox"]["x_max"]
            y_max = obj["bbox"]["y_max"]
            
            boxes.append([x_min, y_min, x_max, y_max])
            label = 1 if obj.get("category", "weed").lower() == "weed" else 0
            labels.append(label)
        
        boxes = torch.as_tensor(boxes, dtype=torch.float32)
        labels = torch.as_tensor(labels, dtype=torch.int64)
        
        if self.transforms:
            image = self.transforms(image)
        else:
            image = transforms.ToTensor()(image)
        
        target = {
            "boxes": boxes,
            "labels": labels,
            "image_id": torch.tensor(idx),
        }
        
        return image, target
    
    @staticmethod
    def collate_fn(batch):
        images = []
        targets = []
        
        for img, target in batch:
            images.append(img)
            targets.append(target)
        
        images = torch.stack(images, dim=0)
        return images, targets

def get_transforms(augment=False):
    transform_list = [
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406],
                           std=[0.229, 0.224, 0.225])
    ]
    
    if augment:
        transform_list = [
            transforms.RandomHorizontalFlip(p=0.5),
            transforms.RandomVerticalFlip(p=0.3),
            transforms.ColorJitter(brightness=0.2, contrast=0.2),
            transforms.RandomRotation(15),
        ] + transform_list
    
    return transforms.Compose(transform_list)

def create_dataloaders(dataset_path, batch_size=4, num_workers=4):
    train_dataset = WeedDetectionDataset(
        dataset_path, 
        split="train",
        transforms=get_transforms(augment=True)
    )
    
    val_dataset = WeedDetectionDataset(
        dataset_path,
        split="val",
        transforms=get_transforms(augment=False)
    )
    
    train_loader = DataLoader(
        train_dataset,
        batch_size=batch_size,
        shuffle=True,
        num_workers=num_workers,
        collate_fn=WeedDetectionDataset.collate_fn
    )
    
    val_loader = DataLoader(
        val_dataset,
        batch_size=batch_size,
        shuffle=False,
        num_workers=num_workers,
        collate_fn=WeedDetectionDataset.collate_fn
    )
    
    return train_loader, val_loader
