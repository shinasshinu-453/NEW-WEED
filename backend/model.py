import torch
import torch.nn as nn
import torchvision
from torchvision.models.detection import fasterrcnn_resnet50_fpn, FasterRCNN
from torchvision.models.detection.backbone_utils import BackboneWithFPN
from torchvision.models.detection.rpn import AnchorGenerator, RegionProposalNetwork, RPNHead
from torchvision.models.detection.roi_heads import RoIHeads
from torchvision.models.detection.transform import GeneralizedRCNNTransform
from config import MODEL_CONFIG, TRAIN_CONFIG

class FasterRCNNWeedDetector(nn.Module):
    def __init__(self, num_classes=2, pretrained_backbone=True):
        super(FasterRCNNWeedDetector, self).__init__()
        
        self.num_classes = num_classes
        
        model = fasterrcnn_resnet50_fpn(
            pretrained=pretrained_backbone,
            num_classes=num_classes,
            image_mean=[0.485, 0.456, 0.406],
            image_std=[0.229, 0.224, 0.225],
            min_size=MODEL_CONFIG["min_size"],
            max_size=MODEL_CONFIG["max_size"]
        )
        
        self.model = model
        self.backbone = model.backbone
        self.rpn = model.rpn
        self.roi_heads = model.roi_heads
        self.transform = model.transform
        
    def forward(self, images, targets=None):
        return self.model(images, targets)
    
    def extract_features(self, images):
        return self.backbone(images)

def create_model(num_classes=2, pretrained=True, device='cuda'):
    model = FasterRCNNWeedDetector(
        num_classes=num_classes,
        pretrained_backbone=pretrained
    )
    
    model = model.to(device)
    return model

def get_optimizer(model, learning_rate=0.005, weight_decay=0.0005):
    params = [p for p in model.parameters() if p.requires_grad]
    optimizer = torch.optim.SGD(
        params,
        lr=learning_rate,
        momentum=0.9,
        weight_decay=weight_decay
    )
    return optimizer

def get_scheduler(optimizer, num_epochs):
    scheduler = torch.optim.lr_scheduler.StepLR(
        optimizer,
        step_size=max(1, num_epochs // 3),
        gamma=0.1
    )
    return scheduler
