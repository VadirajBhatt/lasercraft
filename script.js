class LaserEngravingConverter {
    constructor() {
        this.originalImage = null;
        this.processedImageData = null;
        this.cropSettings = { x: 0, y: 0, width: 0, height: 0 };
        this.resizeSettings = { width: 100, height: 100 };
        this.originalAspectRatio = 1;
        this.initializeElements();
        this.bindEvents();
    }

    initializeElements() {
        this.imageInput = document.getElementById('imageInput');
        this.controlsSection = document.getElementById('controlsSection');
        this.imageSection = document.getElementById('imageSection');
        this.outputSection = document.getElementById('outputSection');
        this.originalCanvas = document.getElementById('originalCanvas');
        this.previewCanvas = document.getElementById('previewCanvas');
        this.originalCtx = this.originalCanvas.getContext('2d');
        this.previewCtx = this.previewCanvas.getContext('2d');

        // Controls
        this.engravingEnabled = document.getElementById('engravingEnabled');
        this.laserWidth = document.getElementById('laserWidth');
        this.intensity = document.getElementById('intensity');
        this.engravingSpeed = document.getElementById('engravingSpeed');
        this.travelSpeed = document.getElementById('travelSpeed');

        // Laser commands
        this.laserOnCommand = document.getElementById('laserOnCommand');
        this.laserOffCommand = document.getElementById('laserOffCommand');
        this.powerCommand = document.getElementById('powerCommand');

        // Resize controls
        this.resizeWidth = document.getElementById('resizeWidth');
        this.resizeHeight = document.getElementById('resizeHeight');
        this.aspectLock = document.getElementById('aspectLock');
        this.applyResize = document.getElementById('applyResize');

        // Crop controls
        this.cropX = document.getElementById('cropX');
        this.cropY = document.getElementById('cropY');
        this.cropWidth = document.getElementById('cropWidth');
        this.cropHeight = document.getElementById('cropHeight');

        // Buttons
        this.applyCrop = document.getElementById('applyCrop');
        this.resetCrop = document.getElementById('resetCrop');
        this.generateGcode = document.getElementById('generateGcode');
        this.downloadGcode = document.getElementById('downloadGcode');

        // Output
        this.gcodeOutput = document.getElementById('gcodeOutput');
    }

    bindEvents() {
        this.imageInput.addEventListener('change', (e) => this.handleImageUpload(e));

        // Update value displays
        this.laserWidth.addEventListener('input', () => {
            document.getElementById('laserWidthValue').textContent = this.laserWidth.value;
            this.updatePreview();
        });

        this.intensity.addEventListener('input', () => {
            document.getElementById('intensityValue').textContent = this.intensity.value;
            this.updatePreview();
        });

        this.engravingSpeed.addEventListener('input', () => {
            document.getElementById('engravingSpeedValue').textContent = this.engravingSpeed.value;
        });

        this.travelSpeed.addEventListener('input', () => {
            document.getElementById('travelSpeedValue').textContent = this.travelSpeed.value;
        });

        // Resize events
        this.resizeWidth.addEventListener('input', () => this.handleResizeInput('width'));
        this.resizeHeight.addEventListener('input', () => this.handleResizeInput('height'));
        this.applyResize.addEventListener('click', () => this.applyResizeSettings());

        this.engravingEnabled.addEventListener('change', () => this.updatePreview());

        // Crop events
        this.applyCrop.addEventListener('click', () => this.applyCropSettings());
        this.resetCrop.addEventListener('click', () => this.resetCropSettings());

        // G-code generation
        this.generateGcode.addEventListener('click', () => this.generateGCode());
        this.downloadGcode.addEventListener('click', () => this.downloadGCodeFile());
    }

    handleImageUpload(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                this.originalImage = img;
                this.originalAspectRatio = img.width / img.height;
                this.setupCanvases();
                this.initializeResizeSettings();
                this.showSections();
                this.updatePreview();
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }

    setupCanvases() {
        const maxSize = 400;
        const scale = Math.min(maxSize / this.originalImage.width, maxSize / this.originalImage.height);

        this.originalCanvas.width = this.originalImage.width * scale;
        this.originalCanvas.height = this.originalImage.height * scale;
        this.previewCanvas.width = this.originalCanvas.width;
        this.previewCanvas.height = this.originalCanvas.height;

        // Draw original image
        this.originalCtx.drawImage(this.originalImage, 0, 0, this.originalCanvas.width, this.originalCanvas.height);

        // Initialize crop settings
        this.cropSettings = {
            x: 0,
            y: 0,
            width: this.originalCanvas.width,
            height: this.originalCanvas.height
        };

        this.updateCropInputs();
    }

    initializeResizeSettings() {
        // Set initial resize values based on image dimensions (assuming 0.1mm per pixel)
        this.resizeSettings.width = (this.originalImage.width * 0.1).toFixed(1);
        this.resizeSettings.height = (this.originalImage.height * 0.1).toFixed(1);
        this.updateResizeInputs();
    }

    handleResizeInput(dimension) {
        const width = parseFloat(this.resizeWidth.value);
        const height = parseFloat(this.resizeHeight.value);

        if (this.aspectLock.checked) {
            if (dimension === 'width') {
                this.resizeHeight.value = (width / this.originalAspectRatio).toFixed(1);
            } else {
                this.resizeWidth.value = (height * this.originalAspectRatio).toFixed(1);
            }
        }
    }

    updateResizeInputs() {
        this.resizeWidth.value = this.resizeSettings.width;
        this.resizeHeight.value = this.resizeSettings.height;
    }

    applyResizeSettings() {
        this.resizeSettings.width = parseFloat(this.resizeWidth.value);
        this.resizeSettings.height = parseFloat(this.resizeHeight.value);

        // No need to adjust crop settings based on resize - they are independent
        // Crop is in canvas pixels, resize is output dimensions
        console.log(`Resize applied: ${this.resizeSettings.width}mm x ${this.resizeSettings.height}mm`);

        this.updatePreview();
    }

    showSections() {
        // Hide info section when image is uploaded
        const infoSection = document.getElementById('infoSection');
        if (infoSection) {
            infoSection.style.display = 'none';
        }

        this.controlsSection.style.display = 'block';
        document.getElementById('laserCommandsSection').style.display = 'block';
        this.imageSection.style.display = 'block';
        document.getElementById('resizeSection').style.display = 'block';
        document.getElementById('cropSection').style.display = 'block';
        this.outputSection.style.display = 'block';
    }

    updatePreview() {
        if (!this.originalImage) return;

        // Clear preview canvas
        this.previewCtx.clearRect(0, 0, this.previewCanvas.width, this.previewCanvas.height);

        if (!this.engravingEnabled.checked) {
            this.previewCtx.fillStyle = '#f0f0f0';
            this.previewCtx.fillRect(0, 0, this.previewCanvas.width, this.previewCanvas.height);
            this.previewCtx.fillStyle = '#666';
            this.previewCtx.font = '16px Arial';
            this.previewCtx.textAlign = 'center';
            this.previewCtx.fillText('Engraving Disabled', this.previewCanvas.width / 2, this.previewCanvas.height / 2);
            return;
        }

        // Get image data from original canvas
        const imageData = this.originalCtx.getImageData(0, 0, this.originalCanvas.width, this.originalCanvas.height);
        const data = imageData.data;

        // Convert to grayscale and apply intensity
        for (let i = 0; i < data.length; i += 4) {
            const gray = (data[i] + data[i + 1] + data[i + 2]) / 3;
            const intensity = this.intensity.value / 100;
            const adjustedGray = 255 - ((255 - gray) * intensity);

            data[i] = adjustedGray;     // Red
            data[i + 1] = adjustedGray; // Green
            data[i + 2] = adjustedGray; // Blue
        }

        this.previewCtx.putImageData(imageData, 0, 0);
        this.processedImageData = imageData;

        // Draw crop overlay
        this.drawCropOverlay();
    }

    drawCropOverlay() {
        this.previewCtx.strokeStyle = '#ff0000';
        this.previewCtx.lineWidth = 2;
        this.previewCtx.setLineDash([5, 5]);
        this.previewCtx.strokeRect(
            this.cropSettings.x,
            this.cropSettings.y,
            this.cropSettings.width,
            this.cropSettings.height
        );
        this.previewCtx.setLineDash([]);
    }

    updateCropInputs() {
        this.cropX.value = Math.round(this.cropSettings.x);
        this.cropY.value = Math.round(this.cropSettings.y);
        this.cropWidth.value = Math.round(this.cropSettings.width);
        this.cropHeight.value = Math.round(this.cropSettings.height);

        // Set max values
        this.cropX.max = this.originalCanvas.width;
        this.cropY.max = this.originalCanvas.height;
        this.cropWidth.max = this.originalCanvas.width;
        this.cropHeight.max = this.originalCanvas.height;
    }

    applyCropSettings() {
        this.cropSettings.x = Math.max(0, parseInt(this.cropX.value));
        this.cropSettings.y = Math.max(0, parseInt(this.cropY.value));
        this.cropSettings.width = Math.min(this.originalCanvas.width - this.cropSettings.x, parseInt(this.cropWidth.value));
        this.cropSettings.height = Math.min(this.originalCanvas.height - this.cropSettings.y, parseInt(this.cropHeight.value));

        this.updateCropInputs();
        this.updatePreview();
    }

    resetCropSettings() {
        this.cropSettings = {
            x: 0,
            y: 0,
            width: this.originalCanvas.width,
            height: this.originalCanvas.height
        };
        this.updateCropInputs();
        this.updatePreview();
    }

    generateGCode() {
        if (!this.processedImageData || !this.engravingEnabled.checked) {
            alert('Please upload an image and enable engraving first.');
            return;
        }

        const gcode = this.createGCode();
        this.gcodeOutput.textContent = gcode;
        this.downloadGcode.style.display = 'inline-block';
    }

    createGCode() {
        const laserWidth = parseFloat(this.laserWidth.value);
        const maxIntensity = parseInt(this.intensity.value);
        const engravingSpeed = parseInt(this.engravingSpeed.value);
        const travelSpeed = parseInt(this.travelSpeed.value);
        const laserOn = this.laserOnCommand.value || 'M3';
        const laserOff = this.laserOffCommand.value || 'M5';
        const powerCmd = this.powerCommand.value || 'S';

        // Calculate actual output dimensions based on current resize settings
        const outputWidth = parseFloat(this.resizeWidth.value);
        const outputHeight = parseFloat(this.resizeHeight.value);

        let gcode = '; Laser Engraving G-Code\n';
        gcode += '; Generated by LaserCraft\n';
        gcode += `; Laser Width: ${laserWidth}mm\n`;
        gcode += `; Max Intensity: ${maxIntensity}%\n`;
        gcode += `; Engraving Speed: ${engravingSpeed}mm/min\n`;
        gcode += `; Travel Speed: ${travelSpeed}mm/min\n`;
        gcode += `; Output Size: ${outputWidth}mm x ${outputHeight}mm\n`;
        gcode += `; Laser On Command: ${laserOn}\n`;
        gcode += `; Laser Off Command: ${laserOff}\n`;
        gcode += `; Power Command: ${powerCmd}\n\n`;

        // G-code header
        gcode += 'G21 ; Set units to millimeters\n';
        gcode += 'G90 ; Absolute positioning\n';
        gcode += `${laserOff} ; Ensure laser is off\n`;
        gcode += `F${travelSpeed} ; Set travel speed\n\n`;

        // Process image data within crop area
        const data = this.processedImageData.data;
        const width = this.originalCanvas.width;

        // Calculate scaling factors based on crop area to output size
        const scaleX = outputWidth / this.cropSettings.width;
        const scaleY = outputHeight / this.cropSettings.height;

        // Calculate step size based on laser width and output scale
        const avgScale = (scaleX + scaleY) / 2;
        const stepSize = Math.max(1, Math.floor(laserWidth / avgScale));

        for (let y = this.cropSettings.y; y < this.cropSettings.y + this.cropSettings.height; y += stepSize) {
            let lineStarted = false;
            let currentX = 0;

            for (let x = this.cropSettings.x; x < this.cropSettings.x + this.cropSettings.width; x += stepSize) {
                const index = (y * width + x) * 4;
                const gray = data[index]; // Red channel (since we made it grayscale)

                // Convert grayscale to laser power (darker = more power)
                const laserPower = Math.round(((255 - gray) / 255) * maxIntensity);

                // Calculate actual position with scaling
                // Fix Y-axis mirroring: flip Y coordinate so Y=0 is at bottom
                const actualX = ((x - this.cropSettings.x) * scaleX);
                const actualY = outputHeight - ((y - this.cropSettings.y) * scaleY);

                if (laserPower > 5) { // Only engrave if power is significant
                    if (!lineStarted) {
                        gcode += `F${travelSpeed}\n`;
                        gcode += `G0 X${actualX.toFixed(2)} Y${actualY.toFixed(2)}\n`;
                        gcode += `F${engravingSpeed}\n`;
                        lineStarted = true;
                    }

                    const powerValue = powerCmd === 'S' ? Math.round((laserPower / 100) * 255) : laserPower;
                    gcode += `${laserOn} ${powerCmd}${powerValue}\nG4 P0\n`;

                    currentX = ((x + stepSize - this.cropSettings.x) * scaleX);
                    gcode += `G1 X${currentX.toFixed(2)}\n`;
                } else if (lineStarted) {
                    gcode += `${laserOff}\nG4 P0\n`;
                    lineStarted = false;
                }
            }

            if (lineStarted) {
                gcode += `${laserOff} ; Laser off\n`;
            }
        }

        // G-code footer
        gcode += `\n${laserOff} ; Ensure laser is off\n`;
        gcode += `F${travelSpeed} ; Reset to travel speed\n`;
        gcode += 'G1 X0 Y0; Home all axes\n';
        gcode += 'M30 ; Program end\n';

        return gcode;
    }

    downloadGCodeFile() {
        const gcode = this.gcodeOutput.textContent;
        const blob = new Blob([gcode], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = 'laser_engraving.gcode';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    new LaserEngravingConverter();
});