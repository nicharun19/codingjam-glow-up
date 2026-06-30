document.addEventListener('DOMContentLoaded', () => {
    // Screen Elements
    const inputScreen = document.getElementById('input-screen');
    const loadingScreen = document.getElementById('loading-screen');
    const resultsScreen = document.getElementById('results-screen');
    
    // Upload Elements
    const fileInput = document.getElementById('file-input');
    const dropZone = document.getElementById('drop-zone');
    const uploadPlaceholder = document.getElementById('upload-placeholder');
    const previewContainer = document.getElementById('preview-container');
    const selfiePreview = document.getElementById('selfie-preview');
    const btnClearImage = document.getElementById('btn-clear-image');

    // Preset & Submission Elements
    const presetButtons = document.querySelectorAll('.preset-btn');
    const btnSubmit = document.getElementById('btn-submit');
    const loadingText = document.getElementById('loading-text');

    // Results Elements
    const imgBefore = document.getElementById('img-before');
    const imgAfter = document.getElementById('img-after');
    const comparisonContainer = document.getElementById('comparison-container');
    const afterImageWrapper = document.getElementById('after-image-wrapper');
    const sliderHandle = document.getElementById('slider-handle');
    const btnReset = document.getElementById('btn-reset');
    
    // Receipt Elements
    const receiptDate = document.getElementById('receipt-date');
    const receiptHairstyle = document.getElementById('receipt-hairstyle');
    const stylistCommentary = document.getElementById('stylist-commentary');
    const vibeRating = document.getElementById('vibe-rating');
    const stylistName = document.getElementById('stylist-name');

    // State Variables
    let uploadedImageBase64 = null;
    let selectedPreset = null;
    let isDragging = false;

    // Loading Screen Subtitles
    const loadingPhrases = [
        "Vivian is reviewing your angles...",
        "Checking the lighting...",
        "Consulting the style guides...",
        "Applying precision scissors...",
        "Perfecting the volume...",
        "Almost ready..."
    ];
    let loadingInterval = null;

    // 1. File Upload Logic
    dropZone.addEventListener('click', () => {
        if (!uploadedImageBase64) {
            fileInput.click();
        }
    });

    fileInput.addEventListener('change', (e) => {
        handleFileSelect(e.target.files[0]);
    });

    // Drag and Drop
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('drag-over');
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('drag-over');
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('drag-over');
        if (e.dataTransfer.files.length > 0) {
            handleFileSelect(e.dataTransfer.files[0]);
        }
    });

    function handleFileSelect(file) {
        if (!file || !file.type.startsWith('image/')) {
            alert('Please upload a valid image file.');
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            uploadedImageBase64 = e.target.result;
            selfiePreview.src = uploadedImageBase64;
            uploadPlaceholder.classList.add('hidden');
            previewContainer.classList.remove('hidden');
            checkFormReady();
        };
        reader.readAsDataURL(file);
    }

    btnClearImage.addEventListener('click', (e) => {
        e.stopPropagation();
        uploadedImageBase64 = null;
        fileInput.value = '';
        selfiePreview.src = '';
        previewContainer.classList.add('hidden');
        uploadPlaceholder.classList.remove('hidden');
        checkFormReady();
    });

    // 2. Preset Selection
    presetButtons.forEach(button => {
        button.addEventListener('click', () => {
            presetButtons.forEach(btn => btn.classList.remove('selected'));
            button.classList.add('selected');
            selectedPreset = button.dataset.preset;
            checkFormReady();
        });
    });

    function checkFormReady() {
        if (uploadedImageBase64 && selectedPreset) {
            btnSubmit.removeAttribute('disabled');
        } else {
            btnSubmit.setAttribute('disabled', 'true');
        }
    }

    // 3. API Submission
    btnSubmit.addEventListener('click', async () => {
        if (!uploadedImageBase64 || !selectedPreset) return;

        // Switch to Loading Screen
        inputScreen.classList.remove('active');
        loadingScreen.classList.add('active');
        
        // Cycle loading messages
        let messageIndex = 0;
        loadingInterval = setInterval(() => {
            messageIndex = (messageIndex + 1) % loadingPhrases.length;
            loadingText.textContent = loadingPhrases[messageIndex];
        }, 1500);

        try {
            const response = await fetch('/api/glowup', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    image: uploadedImageBase64,
                    preset: selectedPreset
                })
            });

            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.detail || 'Failed to generate hairstyle try-on.');
            }

            const data = await response.json();
            showResults(data);

        } catch (error) {
            alert(`Error: ${error.message}`);
            // Return to Input Screen
            loadingScreen.classList.remove('active');
            inputScreen.classList.add('active');
        } finally {
            clearInterval(loadingInterval);
        }
    });

    // 4. Results Presentation
    function showResults(data) {
        // Set images
        imgBefore.src = data.originalImage;
        imgAfter.src = data.transformedImage;

        // Format Date
        const now = new Date();
        receiptDate.textContent = now.toLocaleString();
        
        // Fill receipt
        receiptHairstyle.textContent = selectedPreset.toUpperCase();
        stylistName.textContent = data.review.stylistName.toUpperCase();
        stylistCommentary.textContent = `"${data.review.commentary}"`;
        
        // Fill Stars
        const rating = data.review.vibeScore || 8;
        vibeRating.textContent = '★'.repeat(rating) + '☆'.repeat(Math.max(0, 10 - rating));

        // Switch Screens
        loadingScreen.classList.remove('active');
        resultsScreen.classList.add('active');

        // Reset Slider to 50%
        updateSlider(50);
    }

    // 5. Slider Logic (Buttery-smooth 60fps)
    function updateSlider(percentage) {
        percentage = Math.max(0, Math.min(100, percentage));
        afterImageWrapper.style.width = `${percentage}%`;
        sliderHandle.style.left = `${percentage}%`;
    }

    function handleSliderMove(clientX) {
        const rect = comparisonContainer.getBoundingClientRect();
        const offsetX = clientX - rect.left;
        const percentage = (offsetX / rect.width) * 100;
        requestAnimationFrame(() => updateSlider(percentage));
    }

    // Mouse Events
    sliderHandle.addEventListener('mousedown', (e) => {
        isDragging = true;
        e.preventDefault();
    });

    window.addEventListener('mouseup', () => {
        isDragging = false;
    });

    window.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        handleSliderMove(e.clientX);
    });

    // Touch Events (Mobile)
    sliderHandle.addEventListener('touchstart', () => {
        isDragging = true;
    });

    window.addEventListener('touchend', () => {
        isDragging = false;
    });

    window.addEventListener('touchmove', (e) => {
        if (!isDragging) return;
        handleSliderMove(e.touches[0].clientX);
    });

    // Keyboard support (Accessibility)
    window.addEventListener('keydown', (e) => {
        if (!resultsScreen.classList.contains('active')) return;
        
        const currentLeft = parseFloat(sliderHandle.style.left) || 50;
        if (e.key === 'ArrowLeft') {
            updateSlider(currentLeft - 5);
        } else if (e.key === 'ArrowRight') {
            updateSlider(currentLeft + 5);
        }
    });

    // Reset Logic
    btnReset.addEventListener('click', () => {
        resultsScreen.classList.remove('active');
        inputScreen.classList.add('active');
        // Keep image but reset preset selection
        presetButtons.forEach(btn => btn.classList.remove('selected'));
        selectedPreset = null;
        checkFormReady();
    });
});
