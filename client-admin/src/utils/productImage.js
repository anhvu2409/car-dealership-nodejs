export default function productImage(image) {
  const type = image.startsWith('iVBOR') ? 'png' : image.startsWith('UklGR') ? 'webp' : 'jpeg';
  return 'data:image/' + type + ';base64,' + image;
}
