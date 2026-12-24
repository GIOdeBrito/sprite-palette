const pictureUpload = document.getElementById('picture-upload');
const previewSection = document.getElementById('preview-section');
const picturePreview = document.getElementById('picture-preview');
const pictureFileName = document.getElementById('picture-file-name');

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
	pictureFileName.textContent = file.name;
	previewSection.hidden = false;
});
