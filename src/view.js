function createViewState()
{
	return {
		zoomLevel: 1,
		moveX: 0,
		moveY: 0
	};
}

function applyImageTransform(picturePreview, view)
{
	picturePreview.style.transform = 'translate(' + view.moveX + 'px, ' + view.moveY + 'px) scale(' + view.zoomLevel + ')';
}

function attachViewControls(picturePreview, previewArea, view)
{
	let isDragging = false;
	let dragOffsetX = 0;
	let dragOffsetY = 0;

	picturePreview.addEventListener('pointerdown', event =>
	{
		event.preventDefault();
		isDragging = true;
		dragOffsetX = event.clientX - view.moveX;
		dragOffsetY = event.clientY - view.moveY;
		picturePreview.style.cursor = 'grabbing';
	});

	window.addEventListener('pointermove', event =>
	{
		if(!isDragging)
		{
			return;
		}

		view.moveX = event.clientX - dragOffsetX;
		view.moveY = event.clientY - dragOffsetY;
		applyImageTransform(picturePreview, view);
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
		view.zoomLevel = Math.min(8, Math.max(0.25, view.zoomLevel * (event.deltaY < 0 ? 1.1 : 1 / 1.1)));
		applyImageTransform(picturePreview, view);
	}, { passive: false });
}

export { createViewState, applyImageTransform, attachViewControls };
