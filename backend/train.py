import os
import sys
import torch
import torch.nn as nn
import time
import json
from pathlib import Path
from datetime import datetime
import logging

from config import TRAIN_CONFIG, CHECKPOINT_PATH, LOG_PATH, DATASET_PATH
from data_loader import create_dataloaders
from model import create_model, get_optimizer, get_scheduler

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler(os.path.join(LOG_PATH, 'training.log')),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

class WeedDetectionTrainer:
    def __init__(self, config):
        self.config = config
        self.device = torch.device(config["device"] if torch.cuda.is_available() else "cpu")
        self.best_loss = float('inf')
        self.history = {
            'train_loss': [],
            'val_loss': [],
            'epochs': []
        }
        
        logger.info(f"Using device: {self.device}")
    
    def train_epoch(self, model, train_loader, optimizer, epoch):
        model.train()
        total_loss = 0
        num_batches = 0
        
        for batch_idx, (images, targets) in enumerate(train_loader):
            images = [img.to(self.device) for img in images]
            targets = [{k: v.to(self.device) if isinstance(v, torch.Tensor) else v 
                       for k, v in t.items()} for t in targets]
            
            optimizer.zero_grad()
            
            loss_dict = model(images, targets)
            losses = sum(loss for loss in loss_dict.values())
            
            losses.backward()
            optimizer.step()
            
            total_loss += losses.item()
            num_batches += 1
            
            if (batch_idx + 1) % 10 == 0:
                avg_loss = total_loss / num_batches
                logger.info(f"Epoch [{epoch+1}], Batch [{batch_idx+1}], Loss: {avg_loss:.4f}")
        
        return total_loss / num_batches
    
    def validate(self, model, val_loader):
        model.eval()
        total_loss = 0
        num_batches = 0
        
        with torch.no_grad():
            for images, targets in val_loader:
                images = [img.to(self.device) for img in images]
                targets = [{k: v.to(self.device) if isinstance(v, torch.Tensor) else v 
                           for k, v in t.items()} for t in targets]
                
                loss_dict = model(images, targets)
                losses = sum(loss for loss in loss_dict.values())
                
                total_loss += losses.item()
                num_batches += 1
        
        return total_loss / num_batches
    
    def save_checkpoint(self, model, optimizer, epoch, loss, is_best=False):
        checkpoint = {
            'epoch': epoch,
            'model_state_dict': model.state_dict(),
            'optimizer_state_dict': optimizer.state_dict(),
            'loss': loss,
            'config': self.config
        }
        
        filepath = os.path.join(CHECKPOINT_PATH, f'checkpoint_epoch_{epoch+1}.pt')
        torch.save(checkpoint, filepath)
        logger.info(f"Saved checkpoint: {filepath}")
        
        if is_best:
            best_path = os.path.join(CHECKPOINT_PATH, 'best_model.pt')
            torch.save(checkpoint, best_path)
            logger.info(f"Saved best model: {best_path}")
    
    def train(self, model, train_loader, val_loader, num_epochs):
        optimizer = get_optimizer(
            model,
            learning_rate=self.config["learning_rate"],
            weight_decay=self.config["weight_decay"]
        )
        scheduler = get_scheduler(optimizer, num_epochs)
        
        logger.info(f"Starting training for {num_epochs} epochs")
        
        for epoch in range(num_epochs):
            start_time = time.time()
            
            train_loss = self.train_epoch(model, train_loader, optimizer, epoch)
            val_loss = self.validate(model, val_loader)
            
            scheduler.step()
            
            epoch_time = time.time() - start_time
            logger.info(f"Epoch [{epoch+1}/{num_epochs}] - Train Loss: {train_loss:.4f}, "
                       f"Val Loss: {val_loss:.4f}, Time: {epoch_time:.2f}s")
            
            self.history['train_loss'].append(train_loss)
            self.history['val_loss'].append(val_loss)
            self.history['epochs'].append(epoch + 1)
            
            is_best = val_loss < self.best_loss
            if is_best:
                self.best_loss = val_loss
            
            if (epoch + 1) % 5 == 0 or is_best:
                self.save_checkpoint(model, optimizer, epoch, val_loss, is_best)
        
        return self.history

def main():
    if not os.path.exists(DATASET_PATH):
        logger.error(f"Dataset path not found: {DATASET_PATH}")
        logger.error("Please ensure your dataset is structured as:")
        logger.error("  data/weed_dataset/")
        logger.error("  ├── train/")
        logger.error("  │   ├── images/")
        logger.error("  │   └── annotations/")
        logger.error("  └── val/")
        logger.error("      ├── images/")
        logger.error("      └── annotations/")
        sys.exit(1)
    
    logger.info("Loading datasets...")
    train_loader, val_loader = create_dataloaders(
        DATASET_PATH,
        batch_size=TRAIN_CONFIG["batch_size"],
        num_workers=TRAIN_CONFIG["num_workers"]
    )
    logger.info(f"Train batches: {len(train_loader)}, Val batches: {len(val_loader)}")
    
    logger.info("Creating model...")
    model = create_model(
        num_classes=TRAIN_CONFIG["num_classes"],
        pretrained=True,
        device=TRAIN_CONFIG["device"]
    )
    
    trainer = WeedDetectionTrainer(TRAIN_CONFIG)
    history = trainer.train(
        model,
        train_loader,
        val_loader,
        num_epochs=TRAIN_CONFIG["num_epochs"]
    )
    
    history_path = os.path.join(LOG_PATH, 'training_history.json')
    with open(history_path, 'w') as f:
        json.dump(history, f, indent=2)
    
    logger.info(f"Training completed. History saved to {history_path}")

if __name__ == "__main__":
    main()
