const pictureUpload = document.getElementById('picture-upload');
const picturePreview = document.getElementById('picture-preview');
const paletteCubes = document.getElementById('palette-cubes');

let currentPreviewUrl = null;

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
	paletteCubes.replaceChildren();
});

picturePreview.addEventListener('load', () =>
{
	if(!picturePreview.naturalWidth)
	{
		return;
	}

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
	if(exactColors.size > 256)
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

	// Shrink the cubes as the palette grows so every extracted color stays visible.
	const cubeSize = palette.length <= 16 ? 32 : palette.length <= 64 ? 24 : palette.length <= 256 ? 16 : palette.length <= 1024 ? 10 : 5;

	paletteCubes.replaceChildren();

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

		paletteCubes.appendChild(cube);
	}
});
