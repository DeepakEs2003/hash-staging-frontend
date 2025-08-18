import { compressImageIfTooLarge, compressMultipleImages } from '../imageUtils';
import { eventBus } from '@/services/eventBus';

export const handleComparison = async (
  capturedImages: string[],
  userId: string,
  medsForNowMapped: any[],
  setLoading: (loading: boolean) => void,
  setComparisonResult: (result: any) => void,
  setIsInCaptureMode: (mode: boolean) => void,
  setCapturedImages: (images: string[]) => void,
  familyMember?: any
) => {
  if (capturedImages.length >= 2) {
    setLoading(true);
    try {
      // 1. Compress multiple images ensuring total payload size doesn't exceed 1MB
      const compressedImages = await compressMultipleImages(capturedImages, 1 * 1024 * 1024);
      
      // 2. Prepare before and after images as base64
      const beforeBase64 = compressedImages[0].base64;
      const afterBase64 = compressedImages[1].base64;

      // 3. Prepare payload
      const payload = {
        beforeImage: beforeBase64,
        afterImage: afterBase64,
        medications: medsForNowMapped,
      };

      // Log payload size for debugging
      const payloadString = JSON.stringify(payload);
      const payloadSizeMB = (payloadString.length * 2) / (1024 * 1024); // Approximate size in MB
      console.log(`📦 Before/After payload size: ${payloadSizeMB.toFixed(2)} MB`);
      console.log(`📊 Before image base64 length: ${beforeBase64.length} chars`);
      console.log(`📊 After image base64 length: ${afterBase64.length} chars`);

      // 4. Send to before-after API
      try {
        const response = await fetch('https://hash-backend-eight.vercel.app/api/before-after', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const contentType = response.headers.get('content-type');
        let data = null;
        if (contentType && contentType.includes('application/json')) {
          data = await response.json();
          console.log('Comparison (before/after) response:', data);
          setComparisonResult(data); // Store the comparison response
        } else {
          console.error('Before-after API error details:', {
            status: response.status,
            statusText: response.statusText,
            headers: Object.fromEntries(response.headers.entries()),
          });
          const text = await response.text();
          console.error('Non-JSON response from before-after API:', text);
          setComparisonResult(null);
        }
        // Store before/after analysis in history (fire and forget)
        try {
          const beforeBase64Url = `data:image/jpeg;base64,${beforeBase64}`;
          const afterBase64Url = `data:image/jpeg;base64,${afterBase64}`;
          const historyPayload = {
            user_id: userId,
            type: 'beforeafter',
            before_image_uri: beforeBase64Url,
            after_image_uri: afterBase64Url,
            analysis: data?.analysis,
            medication_alert: data?.medication_alert || data?.medicationAlert, // Use snake_case to match backend
            family_member: familyMember ? (familyMember.name || 'me') : 'me', // Store family member name or 'me'
          };
          fetch('https://hash-backend-eight.vercel.app/api/history', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(historyPayload),
          })
            .then(res => res.json())
            .then(() => eventBus.emit('analysis:completed'))
            .then(res => console.log('Before/After history stored:', res))
            .catch(err => console.error('Failed to store before/after history:', err));
        } catch (err) {
          console.error('Error preparing before/after history:', err);
        }
      } catch (error) {
        if (error instanceof Error) {
          console.error('Error sending images for before/after comparison:', error, error.stack);
        } else {
          console.error('Error sending images for before/after comparison:', error);
        }
      }
      setIsInCaptureMode(false);
      setCapturedImages([]);
    } catch (error) {
      console.error('Error sending images for before/after comparison:', error);
    } finally {
      setLoading(false);
    }
  }
}; 