function extractPalette(pixels)
{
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
	const quantized = exactColors.size > 256;

	if(quantized)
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

	return { colors: palette, quantized: quantized };
}

export { extractPalette };
