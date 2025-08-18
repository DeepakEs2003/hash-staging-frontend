import { compressImageIfTooLarge, compressMultipleImages } from '../imageUtils';
import { eventBus } from '@/services/eventBus';

export const handleSaveImages = async (
  capturedImages: string[],
  userId: string,
  medsForNowMapped: any[],
  setLoading: (loading: boolean) => void,
  setAnalysisResult: (result: any) => void,
  setAnalysisImageUri: (uri: string | null) => void,
  setIsInCaptureMode: (mode: boolean) => void,
  setCapturedImages: (images: string[]) => void,
  setMultiItemAnalysisResult: (result: any) => void,
  setMultiItemImages: (images: string[]) => void,
  setSelectedMultiItem: (item: number | 'summary' | null) => void,
  familyMember?: any
) => {
  if (capturedImages.length === 1) {
    setLoading(true);
    try {
      // 1. Compress and convert image to base64
      const { uri: processedUri, base64 } = await compressImageIfTooLarge(capturedImages[0]);
      const base64Url = `data:image/jpeg;base64,${base64}`;

      // 2. Prepare payload
      const payload = {
        messages: [
          {
            role: 'user',
            content: JSON.stringify({
              type: 'analysis_request',
              image: base64Url,
              medications: medsForNowMapped,
            }),
          },
        ],
      };

                  console.log('🔄 imageAnalysisHandlers - Payload being sent to backend (base64 image omitted)');

      // 3. Send to food analysis API
      const response = await fetch('https://hash-backend-eight.vercel.app/api/food-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      console.log('🔄 Setting analysis result:', data);
      setAnalysisResult(data); // Store the backend response
      setAnalysisImageUri(processedUri);
      setIsInCaptureMode(false);
      setCapturedImages([]);

      // Store analysis in history (fire and forget)
      try {
        const historyPayload = {
          user_id: userId,
          type: 'analysis', // <-- Ensure type is set for analysis
          image_uri: base64Url, // storing the base64 image
          family_member: familyMember ? (familyMember.name || 'me') : 'me', // Store family member name or 'me'
          ...data, // include the full analysis result
        };
        fetch('https://hash-backend-eight.vercel.app/api/history', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(historyPayload),
        })
          .then(res => res.json())
          .then(() => eventBus.emit('analysis:completed'))
          .catch(err => console.error('Failed to store analysis history:', err));
      } catch (err) {
        console.error('Error preparing analysis history:', err);
      }
    } catch (error) {
      console.error('Error sending image for analysis:', error);
    } finally {
      setLoading(false);
    }
  } else if (capturedImages.length >= 2) {
    setLoading(true);
    try {
      // 1. Compress multiple images ensuring total payload size doesn't exceed 1MB
      const compressedImages = await compressMultipleImages(capturedImages, 1 * 1024 * 1024);
      
      // 2. Prepare all images as base64 data URLs
      const base64Images: string[] = compressedImages.map(img => `data:image/jpeg;base64,${img.base64}`);

      // 3. Prepare payload for summarize API
      const payload = {
        images: base64Images,
        medications: medsForNowMapped,
      };

      // 4. Send to summarize API
      const response = await fetch('https://hash-backend-eight.vercel.app/api/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      // If response has items, show MultiItemAnalysisScreen
      if (data && data.synthesis) {
        let parsed;
        try {
          parsed = typeof data.synthesis === 'string' ? JSON.parse(data.synthesis) : data.synthesis;
        } catch (e) {
          parsed = null;
        }
        if (parsed && Array.isArray(parsed.items) && parsed.items.length > 0) {
          setMultiItemAnalysisResult(parsed);
          setMultiItemImages(base64Images); // keep images in order
          setSelectedMultiItem(null);
          setIsInCaptureMode(false);
          setCapturedImages([]);
          setLoading(false);
          // Store meal stitch analysis in history (fire and forget)
          try {
            const historyPayload = {
              user_id: userId,
              type: 'meal-stitch',
              images: base64Images,
              analysis: parsed,
              family_member: familyMember ? (familyMember.name || 'me') : 'me', // Store family member name or 'me'
              medication_alert: data?.medication_alert || data?.medicationAlert, // Add medication alert
            };
            fetch('https://hash-backend-eight.vercel.app/api/history', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(historyPayload),
            })
              .then(res => res.json())
              .then(() => eventBus.emit('analysis:completed'))
              .catch(err => console.error('Failed to store meal stitch history:', err));
          } catch (err) {
            console.error('Error preparing meal stitch history:', err);
          }
          return;
        }
      }
      setIsInCaptureMode(false);
      setCapturedImages([]);
    } catch (error) {
      console.error('Error sending images for meal stitch analysis:', error);
    } finally {
      setLoading(false);
    }
  }
}; 