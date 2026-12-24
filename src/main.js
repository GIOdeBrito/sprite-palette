const pictureUpload = document.getElementById('picture-upload');
const picturePreview = document.getElementById('picture-preview');
const paletteCubes = document.getElementById('palette-cubes');
const paletteHex = document.getElementById('palette-hex');
const previewArea = document.getElementById('preview-area');
const colorPicker = document.getElementById('color-picker');
const editCanvas = document.createElement('canvas');
const editContext = editCanvas.getContext('2d', { willReadFrequently: true });

let currentPreviewUrl = null;
let paletteQuantized = false;
let replacementTarget = null;
let colorEditSource = null;
let zoomLevel = 1;
let moveX = 0;
let moveY = 0;

function applyImageTransform()
{
	picturePreview.style.transform = 'translate(' + moveX + 'px, ' + moveY + 'px) scale(' + zoomLevel + ')';
}

function applySelectedColor()
{
	if(!replacementTarget || !colorEditSource)
	{
		return;
	}

	const selectedRed = parseInt(colorPicker.value.slice(1, 3), 16);
	const selectedGreen = parseInt(colorPicker.value.slice(3, 5), 16);
	const selectedBlue = parseInt(colorPicker.value.slice(5, 7), 16);
	const imageData = new ImageData(new Uint8ClampedArray(colorEditSource.data), colorEditSource.width, colorEditSource.height);
	const pixels = imageData.data;

	for(let index = 0; index < pixels.length; index += 4)
	{
		if(pixels[index + 3] < 128)
		{
			continue;
		}

		// Quantized palettes match by bucket; exact palettes match the precise color.
		const matches = paletteQuantized ? (pixels[index] >> 4) === (replacementTarget.red >> 4) && (pixels[index + 1] >> 4) === (replacementTarget.green >> 4) && (pixels[index + 2] >> 4) === (replacementTarget.blue >> 4) : pixels[index] === replacementTarget.red && pixels[index + 1] === replacementTarget.green && pixels[index + 2] === replacementTarget.blue;

		if(matches)
		{
			pixels[index] = selectedRed;
			pixels[index + 1] = selectedGreen;
			pixels[index + 2] = selectedBlue;
		}
	}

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
	zoomLevel = 1;
	moveX = 0;
	moveY = 0;
	applyImageTransform();
	paletteCubes.replaceChildren();
	paletteHex.textContent = '';
});

let isDragging = false;
let dragOffsetX = 0;
let dragOffsetY = 0;

picturePreview.addEventListener('pointerdown', event =>
{
	event.preventDefault();
	isDragging = true;
	dragOffsetX = event.clientX - moveX;
	dragOffsetY = event.clientY - moveY;
	picturePreview.style.cursor = 'grabbing';
});

window.addEventListener('pointermove', event =>
{
	if(!isDragging)
	{
		return;
	}

	moveX = event.clientX - dragOffsetX;
	moveY = event.clientY - dragOffsetY;
	applyImageTransform();
});

window.addEventListener('pointerup', () =>
{
	isDragging = false;
	picturePreview.style.cursor = '';
});

window.addEventListener('pointercancel', () =>
{
	isDragging = false;
	picturePreview.style.cursor = '';
});

previewArea.addEventListener('wheel', event =>
{
	if(picturePreview.hidden || !event.deltaY)
	{
		return;
	}

	event.preventDefault();
	zoomLevel = Math.min(8, Math.max(0.25, zoomLevel * (event.deltaY < 0 ? 1.1 : 1 / 1.1)));
	applyImageTransform();
}, { passive: false });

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
	const exactColors = new Map();

	for(let index = 0; index < pixels.length; index += 4)
	{
		if(pixels[index + 3] < 128)
		{
			continue;
		}

		const red = pixels[index];
		const green = pixels[index + 1];
		const blue = pixels[index + 2];
		const colorKey = (red << 16) | (green << 8) | blue;
		const color = exactColors.get(colorKey);

		if(color)
		{
			color.count += 1;
		}
		else
		{
			exactColors.set(colorKey, { red: red, green: green, blue: blue, count: 1 });
		}
	}

	let palette = Array.from(exactColors.values());

	// Merge near identical colors when exact sampling finds too many.
	paletteQuantized = exactColors.size > 256;

	if(paletteQuantized)
	{
		const buckets = new Map();

		for(let index = 0; index < pixels.length; index += 4)
		{
			if(pixels[index + 3] < 128)
			{
				continue;
			}

			const red = pixels[index];
			const green = pixels[index + 1];
			const blue = pixels[index + 2];
			const bucketKey = ((red >> 4) << 8) | ((green >> 4) << 4) | (blue >> 4);
			const bucket = buckets.get(bucketKey);

			if(bucket)
			{
				bucket.red += red;
				bucket.green += green;
				bucket.blue += blue;
				bucket.count += 1;
			}
			else
			{
				buckets.set(bucketKey, { red: red, green: green, blue: blue, count: 1 });
			}
		}

		palette = Array.from(buckets.values()).map(bucket => {
			return {
				red: Math.round(bucket.red / bucket.count),
				green: Math.round(bucket.green / bucket.count),
				blue: Math.round(bucket.blue / bucket.count)
			};
		});
	}

	// Put neutrals first, then hue families, with shades ordered darkest to lightest inside each family.
	for(const color of palette)
	{
		const maxChannel = Math.max(color.red, color.green, color.blue);
		const minChannel = Math.min(color.red, color.green, color.blue);
		const chroma = maxChannel - minChannel;
		let hue = 0;

		if(chroma)
		{
			if(maxChannel === color.red)
			{
				hue = 60 * (((color.green - color.blue) / chroma) % 6);
			}
			else if(maxChannel === color.green)
			{
				hue = 60 * ((color.blue - color.red) / chroma + 2);
			}
			else
			{
				hue = 60 * ((color.red - color.green) / chroma + 4);
			}
		}

		if(hue < 0)
		{
			hue += 360;
		}

		color.lightness = (maxChannel + minChannel) / 510;
		color.saturation = chroma ? chroma / (255 - Math.abs(maxChannel + minChannel - 255)) : 0;
		color.colorGroup = chroma <= 10 ? -1 : Math.floor(((hue + 22.5) % 360) / 45);
		color.sortHue = color.colorGroup === 0 && hue > 180 ? hue - 360 : hue;
	}

	palette.sort((first, second) => first.colorGroup - second.colorGroup || first.lightness - second.lightness || first.sortHue - second.sortHue || second.saturation - first.saturation);

	// Shrink the cubes as the palette grows so every extracted color stays visible.
	const cubeSize = palette.length <= 16 ? 32 : palette.length <= 64 ? 24 : palette.length <= 256 ? 16 : palette.length <= 1024 ? 10 : 5;

	paletteCubes.replaceChildren();
	paletteHex.textContent = '';

	for(const color of palette)
	{
		const cube = document.createElement('div');
		const hex = '#' + [color.red, color.green, color.blue].map(channel => channel.toString(16).padStart(2, '0')).join('').toUpperCase();

		cube.className = 'palette-cube';
		cube.style.width = cubeSize + 'px';
		cube.style.height = cubeSize + 'px';
		cube.style.backgroundColor = 'rgb(' + color.red + ', ' + color.green + ', ' + color.blue + ')';
		cube.dataset.color = hex;
		cube.title = hex;
		cube.addEventListener('mouseenter', () =>
		{
			paletteHex.textContent = hex;
		});
		cube.addEventListener('mouseleave', () =>
		{
			paletteHex.textContent = '';
		});
		cube.addEventListener('click', () =>
		{
			replacementTarget = { red: color.red, green: color.green, blue: color.blue };
			colorEditSource = editContext.getImageData(0, 0, editCanvas.width, editCanvas.height);
			colorPicker.value = hex;
			colorPicker.click();
		});

		paletteCubes.appendChild(cube);
	}
});
