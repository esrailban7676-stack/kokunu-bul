/** Telefonla çekilen fotoğrafı sitenin kart ölçüsüne getirir ve WebP yapar. */
const WIDTH = 960;
const HEIGHT = 720;

function drawFitted(context, image, scale) {
  const width = image.width * scale;
  const height = image.height * scale;
  context.drawImage(image, (WIDTH - width) / 2, (HEIGHT - height) / 2, width, height);
}

/** Şişe hiç kesilmez; boş kalan kenarlar fotoğrafın bulanık haliyle dolar. */
export async function preparePhoto(file) {
  let image;
  try {
    image = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch (_error) {
    throw new Error("Bu dosya açılamadı. JPG, PNG veya WebP bir fotoğraf seç.");
  }
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d");
  context.filter = "blur(28px)";
  drawFitted(context, image, Math.max(WIDTH / image.width, HEIGHT / image.height) * 1.15);
  context.filter = "none";
  drawFitted(context, image, Math.min(WIDTH / image.width, HEIGHT / image.height));
  const blob = await new Promise((resolve) => { canvas.toBlob(resolve, "image/webp", 0.86); });
  if (blob?.type !== "image/webp") throw new Error("Tarayıcın fotoğrafı dönüştüremedi. Chrome veya Edge ile dene.");
  return blob;
}
