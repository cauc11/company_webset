/* Browser-side upload preparation; no external services or dependencies. */
globalThis.prepareUploadImage = async function (file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('请选择 JPG、PNG 或 WebP 图片');
  }
  if (!file.size || file.size > 30 * 1024 * 1024) {
    throw new Error('图片不能为空，且不能超过 30MB');
  }
  const url = URL.createObjectURL(file);
  const img = new Image();
  try {
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(new Error('无法读取图片，请选择有效的图片文件'));
      img.src = url;
    });
    const originalWidth = img.naturalWidth, originalHeight = img.naturalHeight;
    if (!originalWidth || !originalHeight) throw new Error('图片尺寸无效');
    const scale = Math.min(1, 1600 / Math.max(originalWidth, originalHeight));
    const width = Math.max(1, Math.round(originalWidth * scale));
    const height = Math.max(1, Math.round(originalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('浏览器无法处理图片，请使用新版 Chrome 或 Edge');
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.drawImage(img, 0, 0, width, height);
    let best;
    try {
      // WebP preserves transparent backgrounds. Unsupported browsers return PNG.
      for (const quality of [0.85, 0.75, 0.65]) {
        const candidate = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', quality));
        if (!candidate) throw new Error('图片压缩失败，请换一张图片重试');
        if (!best || candidate.size < best.size) best = candidate;
        if (best.size <= 500 * 1024 || candidate.type !== 'image/webp') break;
      }
    } finally {
      canvas.width = canvas.height = 0;
    }
    // An already optimized small image should not become larger after encoding.
    const blob = scale === 1 && file.size <= best.size ? file : best;
    return {blob, width, height, originalWidth, originalHeight, originalSize: file.size};
  } finally {
    URL.revokeObjectURL(url);
  }
};
