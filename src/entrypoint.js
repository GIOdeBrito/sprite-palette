import { extractPalette } from './palette.js';
import { renderPalette } from './paletteView.js';
import { recolorPixels } from './recolor.js';
import { applyImageTransform, attachViewControls, createViewState } from './view.js';

const pictureUpload = document.getElementById('picture-upload');
const picturePreview = document.getElementById('picture-preview');
const paletteCubes = document.getElementById('palette-cubes');
const paletteHex = document.getElementById('palette-hex');
const previewArea = document.getElementById('preview-area');
const colorPicker = document.getElementById('color-picker');
const editCanvas = document.createElement('canvas');
const editContext = editCanvas.getContext('2d', { willReadFrequently: true });
const view = createViewState();

let currentPreviewUrl = null;
let paletteQuantized = false;
let replacementTarget = null;
let colorEditSource = null;

function applySelectedColor()
{
	if(!replacementTarget || !colorEditSource)
	{
		return;
	}

	// Rebuild from the snapshot taken on cube click so live picker updates do not compound matches.
	const imageData = recolorPixels(colorEditSource, replacementTarget, colorPicker.value, paletteQuantized);

	editContext.putImageData(imageData, 0, 0);
	picturePreview.src = editCanvas.toDataURL('image/png');
}

colorPicker.addEventListener('input', applySelectedColor);
colorPicker.addEventListener('change', applySelectedColor);

pictureUpload.addEventListener('change', () =>
{
	const file = pictureUpload.files[0];

	if(!file)
	{
		return;
	}

	// Release the previous preview URL when a picture is replaced.
	if(currentPreviewUrl)
	{
		URL.revokeObjectURL(currentPreviewUrl);
	}

	currentPreviewUrl = URL.createObjectURL(file);
	picturePreview.src = currentPreviewUrl;
	picturePreview.hidden = false;
	view.zoomLevel = 1;
	view.moveX = 0;
	view.moveY = 0;
	applyImageTransform(picturePreview, view);
	paletteCubes.replaceChildren();
	paletteHex.textContent = '';
});

attachViewControls(picturePreview, previewArea, view);

picturePreview.addEventListener('load', () =>
{
	if(!picturePreview.naturalWidth)
	{
		return;
	}

	editCanvas.width = picturePreview.naturalWidth;
	editCanvas.height = picturePreview.naturalHeight;
	editContext.drawImage(picturePreview, 0, 0);

	// Sample at most 128 px on the longest side; small sprites stay at native size.
	const sampleScale = Math.min(1, 128 / Math.max(picturePreview.naturalWidth, picturePreview.naturalHeight));
	const sampleCanvas = document.createElement('canvas');
	sampleCanvas.width = Math.max(1, Math.round(picturePreview.naturalWidth * sampleScale));
	sampleCanvas.height = Math.max(1, Math.round(picturePreview.naturalHeight * sampleScale));

	const sampleContext = sampleCanvas.getContext('2d', { willReadFrequently: true });
	sampleContext.drawImage(picturePreview, 0, 0, sampleCanvas.width, sampleCanvas.height);

	const pixels = sampleContext.getImageData(0, 0, sampleCanvas.width, sampleCanvas.height).data;
	const extracted = extractPalette(pixels);

	paletteQuantized = extracted.quantized;
	renderPalette(extracted.colors, paletteCubes, paletteHex, (color, hex) =>
	{
		replacementTarget = { red: color.red, green: color.green, blue: color.blue };
		colorEditSource = editContext.getImageData(0, 0, editCanvas.width, editCanvas.height);
		colorPicker.value = hex;
		colorPicker.click();
	});
});
