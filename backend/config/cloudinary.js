const cloudinary = require('cloudinary').v2;

function isCloudinaryConfigured() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    return false;
  }
  const placeholders = [
    'your_cloudinary_cloud_name',
    'your_cloudinary_api_key',
    'your_cloudinary_api_secret',
  ];
  return (
    !placeholders.includes(CLOUDINARY_CLOUD_NAME) &&
    !placeholders.includes(CLOUDINARY_API_KEY) &&
    !placeholders.includes(CLOUDINARY_API_SECRET)
  );
}

function configureCloudinary() {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

/**
 * Uploads an image buffer directly to Cloudinary using upload_stream.
 * Never persists Base64 strings or local disk files.
 */
function uploadImageBuffer(buffer, folder = 'taskplanet_social/posts') {
  if (!isCloudinaryConfigured()) {
    const err = new Error(
      'Image upload failed: Cloudinary credentials are not configured on the server.'
    );
    err.statusCode = 503;
    throw err;
  }

  configureCloudinary();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [{ quality: 'auto', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error || !result) {
          const uploadError = new Error(error?.message || 'Cloudinary upload failed');
          uploadError.statusCode = 502;
          return reject(uploadError);
        }
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );

    stream.end(buffer);
  });
}

/**
 * Deletes a stored asset from Cloudinary by its public_id.
 */
async function deleteCloudinaryImage(publicId) {
  if (!publicId || !isCloudinaryConfigured()) {
    return null;
  }
  configureCloudinary();
  try {
    return await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
  } catch (err) {
    // Log but do not crash post deletion if asset was already removed
    console.error('Cloudinary asset cleanup warning:', err.message);
    return null;
  }
}

module.exports = {
  cloudinary,
  isCloudinaryConfigured,
  uploadImageBuffer,
  deleteCloudinaryImage,
};
