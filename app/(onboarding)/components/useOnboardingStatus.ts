import { useUser } from '@clerk/clerk-expo';
import { useEffect, useState } from 'react';

export function useOnboardingStatus() {
  const { user, isLoaded } = useUser();
  const [isOnboarded, setIsOnboarded] = useState<boolean | null>(null);

  useEffect(() => {
    if (!isLoaded) return;
    
    // If no user, set loading to false and isOnboarded to false
    if (!user || !user.primaryEmailAddress) {
      setIsOnboarded(false);
      return;
    }

    const checkOnboarding = async () => {
      try {
        const email = user.primaryEmailAddress?.emailAddress;
        if (!email) {
          setIsOnboarded(false);
          return;
        }
        const response = await fetch(`https://hash-backend-eight.vercel.app/api/screen7?user_id=${encodeURIComponent(email)}`);
        if (response.ok) {
          const data = await response.json();
          setIsOnboarded(data && data.length > 0); // true if user found
        } else {
          setIsOnboarded(false);
        }
      } catch {
        setIsOnboarded(false);
      }
    };

    checkOnboarding();
  }, [isLoaded, user]);

  return { isOnboarded, loading: isOnboarded === null };
} 