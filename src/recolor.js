function recolorPixels(sourceImageData, targetColor, replacementHex, quantized)
{
	const selectedRed = parseInt(replacementHex.slice(1, 3), 16);
	const selectedGreen = parseInt(replacementHex.slice(3, 5), 16);
	const selectedBlue = parseInt(replacementHex.slice(5, 7), 16);
	const imageData = new ImageData(new Uint8ClampedArray(sourceImageData.data), sourceImageData.width, sourceImageData.height);
	const pixels = imageData.data;

	for(let index = 0; index < pixels.length; index += 4)
	{
		if(pixels[index + 3] < 128)
		{
			continue;
		}

		// Quantized palettes match by bucket; exact palettes match the precise color.
		const matches = quantized ? (pixels[index] >> 4) === (targetColor.red >> 4) && (pixels[index + 1] >> 4) === (targetColor.green >> 4) && (pixels[index + 2] >> 4) === (targetColor.blue >> 4) : pixels[index] === targetColor.red && pixels[index + 1] === targetColor.green && pixels[index + 2] === targetColor.blue;

		if(matches)
		{
			pixels[index] = selectedRed;
			pixels[index + 1] = selectedGreen;
			pixels[index + 2] = selectedBlue;
		}
	}

	return imageData;
}

export { recolorPixels };
