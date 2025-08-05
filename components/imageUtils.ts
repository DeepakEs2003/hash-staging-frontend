import * as FileSystem from 'expo-file-system';
import * as ImageManipulator from 'expo-image-manipulator';

/**
 * Converts an image at the given URI to a base64 string.
 * @param uri The local URI of the image file.
 * @returns Promise<string> The base64-encoded string of the image.
 */
export async function imageUriToBase64(uri: string): Promise<string> {
  return await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
}

/**
 * Compresses a base64 image with specified max width and quality.
 * This is the React Native equivalent of the canvas-based compression.
 * @param base64Image The base64 string of the image to compress.
 * @param maxWidth Maximum width for the compressed image (default 800).
 * @param quality Compression quality from 0 to 1 (default 0.7).
 * @returns Promise<string> The compressed base64 string.
 */
export async function compressImage(base64Image: string, maxWidth: number = 800, quality: number = 0.7): Promise<string> {
  try {
    // Create a temporary file from the base64 data
    const tempUri = `${FileSystem.cacheDirectory}temp_${Date.now()}.jpg`;
    await FileSystem.writeAsStringAsync(tempUri, base64Image, {
      encoding: FileSystem.EncodingType.Base64,
    });

    // Get image info to calculate dimensions
    const manipResult = await ImageManipulator.manipulateAsync(
      tempUri,
      [],
      { format: ImageManipulator.SaveFormat.JPEG, base64: true }
    );

    // Calculate new dimensions while maintaining aspect ratio
    let { width, height } = manipResult;
    if (width > maxWidth) {
      height = (height * maxWidth) / width;
      width = maxWidth;
    }

    // Resize and compress the image
    const compressedResult = await ImageManipulator.manipulateAsync(
      tempUri,
      [{ resize: { width, height } }],
      { compress: quality, format: ImageManipulator.SaveFormat.JPEG, base64: true }
    );

    // Clean up temporary file
    await FileSystem.deleteAsync(tempUri, { idempotent: true });

    return compressedResult.base64!;
  } catch (error) {
    console.error('Error compressing image:', error);
    throw new Error('Failed to compress image');
  }
}

/**
 * Compresses an image if it exceeds the maxSizeBytes. Returns the new URI and base64 string.
 * @param uri The local URI of the image file.
 * @param maxSizeBytes The maximum allowed size in bytes (default 1MB).
 * @returns Promise<{ uri: string; base64: string; compressed: boolean }>
 */
export async function compressImageIfTooLarge(uri: string, maxSizeBytes = 1 * 1024 * 1024): Promise<{ uri: string; base64: string; compressed: boolean }> {
  const info = await FileSystem.getInfoAsync(uri);
  console.log(`📸 Original image size: ${info.exists && info.size ? (info.size / 1024 / 1024).toFixed(2) : 'unknown'} MB`);
  
  // Get original base64
  const originalBase64 = await imageUriToBase64(uri);
  
  if (info.exists && info.size && info.size > maxSizeBytes) {
    console.log(`🔄 Compressing image with new method...`);
    
    // Use the new compressImage function with quality levels
    const qualityLevels = [0.8, 0.6, 0.4, 0.3, 0.2, 0.15, 0.1, 0.08, 0.06, 0.04];
    const maxWidthLevels = [800, 600, 500, 400, 300, 250, 200, 150, 120, 100];
    
    for (let i = 0; i < qualityLevels.length; i++) {
      const quality = qualityLevels[i];
      const maxWidth = maxWidthLevels[i];
      
      console.log(`🔄 Compressing with quality: ${quality} (${Math.round(quality * 100)}%), maxWidth: ${maxWidth}px`);
      
      try {
        const compressedBase64 = await compressImage(originalBase64, maxWidth, quality);
        
        // Check if compressed size is acceptable
        const compressedSizeBytes = (compressedBase64.length * 3) / 4; // Approximate base64 to bytes conversion
        
        if (compressedSizeBytes <= maxSizeBytes) {
          console.log(`✅ Compression successful! Quality: ${quality} (${Math.round(quality * 100)}%), maxWidth: ${maxWidth}px`);
          console.log(`📏 Final size: ${(compressedSizeBytes / 1024 / 1024).toFixed(2)} MB`);
          console.log(`📊 Base64 string length: ${compressedBase64.length} characters`);
          
          // Save compressed image to file
          const compressedUri = `${FileSystem.cacheDirectory}compressed_${Date.now()}.jpg`;
          await FileSystem.writeAsStringAsync(compressedUri, compressedBase64, {
            encoding: FileSystem.EncodingType.Base64,
          });
          
          return {
            uri: compressedUri,
            base64: compressedBase64,
            compressed: true,
          };
        }
        
        console.log(`⚠️ Still too large: ${(compressedSizeBytes / 1024 / 1024).toFixed(2)} MB, trying next level...`);
      } catch (error) {
        console.error(`❌ Compression failed with quality ${quality}:`, error);
        continue;
      }
    }
    
    // If still too large after all attempts, use the most aggressive compression
    console.log(`⚠️ Using most aggressive compression...`);
    const finalCompressedBase64 = await compressImage(originalBase64, 80, 0.02);
    const compressedUri = `${FileSystem.cacheDirectory}compressed_${Date.now()}.jpg`;
    await FileSystem.writeAsStringAsync(compressedUri, finalCompressedBase64, {
      encoding: FileSystem.EncodingType.Base64,
    });
    
    return {
      uri: compressedUri,
      base64: finalCompressedBase64,
      compressed: true,
    };
  } else {
    // No compression needed
    return {
      uri,
      base64: originalBase64,
      compressed: false,
    };
  }
}

/**
 * Compresses multiple images ensuring total payload size doesn't exceed maxTotalSizeBytes.
 * @param uris Array of image URIs to compress.
 * @param maxTotalSizeBytes Maximum total size for all images combined (default 1MB).
 * @returns Promise<Array<{ uri: string; base64: string; compressed: boolean }>>
 */
export async function compressMultipleImages(
  uris: string[], 
  maxTotalSizeBytes = 1 * 1024 * 1024
): Promise<Array<{ uri: string; base64: string; compressed: boolean }>> {
  console.log(`🖼️ Compressing ${uris.length} images with max total size: ${(maxTotalSizeBytes / 1024 / 1024).toFixed(2)} MB`);
  
  // First, compress each image individually with a reasonable size limit
  const maxPerImage = Math.floor(maxTotalSizeBytes / uris.length);
  console.log(`📏 Max size per image: ${(maxPerImage / 1024 / 1024).toFixed(2)} MB`);
  
  const compressedImages = await Promise.all(
    uris.map(async (uri, index) => {
      console.log(`🔄 Compressing image ${index + 1}/${uris.length}`);
      return await compressImageIfTooLarge(uri, maxPerImage);
    })
  );
  
  // Calculate total payload size
  const totalBase64Length = compressedImages.reduce((total, img) => total + img.base64.length, 0);
  const totalPayloadSizeMB = (totalBase64Length * 3) / (4 * 1024 * 1024); // More accurate base64 to bytes conversion
  
  console.log(`📊 Total payload size: ${totalPayloadSizeMB.toFixed(2)} MB`);
  
  // If total size is still too large, apply additional compression
  if (totalPayloadSizeMB > (maxTotalSizeBytes / 1024 / 1024)) {
    console.log(`⚠️ Total payload still too large (${totalPayloadSizeMB.toFixed(2)} MB), applying additional compression...`);
    
    // Calculate how much we need to reduce by
    const reductionFactor = (maxTotalSizeBytes / 1024 / 1024) / totalPayloadSizeMB;
    console.log(`📉 Need to reduce by factor: ${reductionFactor.toFixed(3)}`);
    
    // Re-compress each image with more aggressive compression
    const additionalCompressedImages = await Promise.all(
      compressedImages.map(async (img, index) => {
        console.log(`🔄 Re-compressing image ${index + 1} with additional compression`);
        
        // Calculate target base64 length for this image
        const targetBase64Length = Math.floor(img.base64.length * reductionFactor);
        
        // Apply additional compression if needed
        if (img.base64.length > targetBase64Length) {
          const qualityLevels = [0.5, 0.3, 0.2, 0.15, 0.1, 0.08, 0.06, 0.04, 0.03, 0.02];
          const maxWidthLevels = [400, 300, 250, 200, 150, 120, 100, 80, 60, 50];
          
          for (let i = 0; i < qualityLevels.length; i++) {
            const quality = qualityLevels[i];
            const maxWidth = maxWidthLevels[i];
            
            try {
              const recompressedBase64 = await compressImage(img.base64, maxWidth, quality);
              
              if (recompressedBase64.length <= targetBase64Length) {
                console.log(`✅ Additional compression successful for image ${index + 1}! Quality: ${quality}, maxWidth: ${maxWidth}`);
                
                // Save recompressed image to file
                const recompressedUri = `${FileSystem.cacheDirectory}recompressed_${Date.now()}_${index}.jpg`;
                await FileSystem.writeAsStringAsync(recompressedUri, recompressedBase64, {
                  encoding: FileSystem.EncodingType.Base64,
                });
                
                return {
                  uri: recompressedUri,
                  base64: recompressedBase64,
                  compressed: true,
                };
              }
            } catch (error) {
              console.error(`❌ Re-compression failed for image ${index + 1}:`, error);
              continue;
            }
          }
          
          // If still too large, use the most compressed version
          const finalCompressedBase64 = await compressImage(img.base64, 40, 0.01);
          const finalUri = `${FileSystem.cacheDirectory}final_compressed_${Date.now()}_${index}.jpg`;
          await FileSystem.writeAsStringAsync(finalUri, finalCompressedBase64, {
            encoding: FileSystem.EncodingType.Base64,
          });
          
          return {
            uri: finalUri,
            base64: finalCompressedBase64,
            compressed: true,
          };
        }
        
        return img;
      })
    );
    
    // Calculate final total size
    const finalTotalBase64Length = additionalCompressedImages.reduce((total, img) => total + img.base64.length, 0);
    const finalTotalPayloadSizeMB = (finalTotalBase64Length * 3) / (4 * 1024 * 1024);
    
    console.log(`✅ Final total payload size: ${finalTotalPayloadSizeMB.toFixed(2)} MB`);
    return additionalCompressedImages;
  }
  
  return compressedImages;
} 