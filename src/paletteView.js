function renderPalette(colors, paletteCubes, paletteHex, onColorSelected)
{
	// Shrink the cubes as the palette grows so every extracted color stays visible.
	const cubeSize = colors.length <= 16 ? 32 : colors.length <= 64 ? 24 : colors.length <= 256 ? 16 : colors.length <= 1024 ? 10 : 5;

	paletteCubes.replaceChildren();
	paletteHex.textContent = '';

	for(const color of colors)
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
			onColorSelected(color, hex);
		});

		paletteCubes.appendChild(cube);
	}
}

export { renderPalette };
