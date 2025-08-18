export const fetchOnboardingData = async (userEmail: string, retryCount = 0, isNewUser = false): Promise<any> => {
  const maxRetries = isNewUser ? 5 : 3; // More retries for new users
  const retryDelay = isNewUser ? 3000 : 2000; // Longer delay for new users

  try {
    console.log(`[OnboardingService] Fetching onboarding data for user: ${userEmail} (attempt ${retryCount + 1}, newUser: ${isNewUser})`);
    
    const response = await fetch(
      `https://hash-backend-eight.vercel.app/api/onboarding-data?user_id=${encodeURIComponent(userEmail)}`
    );
    
    if (!response.ok) {
      if (response.status === 404 && retryCount < maxRetries) {
        // For new users, data might not be immediately available
        console.log(`[OnboardingService] Data not found (404), retrying in ${retryDelay}ms... (attempt ${retryCount + 1}/${maxRetries})`);
        await new Promise(resolve => setTimeout(resolve, retryDelay));
        return fetchOnboardingData(userEmail, retryCount + 1, isNewUser);
      }
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    console.log('[OnboardingService] Data fetched successfully:', data);
    return data;
  } catch (error) {
    console.error(`[OnboardingService] Error fetching onboarding data (attempt ${retryCount + 1}):`, error);
    
    // Retry on network errors or 5xx server errors
    if (retryCount < maxRetries && (
      error instanceof TypeError || // Network error
      (error instanceof Error && error.message.includes('500')) ||
      (error instanceof Error && error.message.includes('502')) ||
      (error instanceof Error && error.message.includes('503'))
    )) {
      console.log(`[OnboardingService] Retrying in ${retryDelay}ms... (attempt ${retryCount + 1}/${maxRetries})`);
      await new Promise(resolve => setTimeout(resolve, retryDelay));
      return fetchOnboardingData(userEmail, retryCount + 1, isNewUser);
    }
    
    throw error;
  }
};

export const saveScreen1Data = async (userEmail: string, data: { FirstName: string; LastName: string; PhoneNumber?: string }) => {
  try {
    const response = await fetch('https://hash-backend-eight.vercel.app/api/screen1', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userEmail, ...data }),
    });
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    return await response.json();
  } catch (error) {
    console.error('[OnboardingService] Error saving screen1 data:', error);
    throw error;
  }
};

export const saveScreen2Data = async (userEmail: string, data: { gender: string; activity_level: string }) => {
  try {
    const response = await fetch('https://hash-backend-eight.vercel.app/api/screen2', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userEmail, ...data }),
    });
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    return await response.json();
  } catch (error) {
    console.error('[OnboardingService] Error saving screen2 data:', error);
    throw error;
  }
};

export const saveScreen3Data = async (userEmail: string, data: { age: string; Day?: number | null; Month?: number | null; Year?: number | null }) => {
  try {
    const response = await fetch('https://hash-backend-eight.vercel.app/api/screen3', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userEmail, ...data }),
    });
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    return await response.json();
  } catch (error) {
    console.error('[OnboardingService] Error saving screen3 data:', error);
    throw error;
  }
};

export const saveScreen4Data = async (userEmail: string, data: { 
  height_ft?: string; 
  height_inches?: string; 
  height_cm?: string; 
  weight_kg?: string; 
  weight_lb?: string; 
}) => {
  try {
    const response = await fetch('https://hash-backend-eight.vercel.app/api/screen4', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userEmail, ...data }),
    });
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    return await response.json();
  } catch (error) {
    console.error('[OnboardingService] Error saving screen4 data:', error);
    throw error;
  }
};

export const saveScreen6Data = async (userEmail: string, data: { 
  nutrition_goal: string; 
  custom_goal: string; 
  custom_note: string; 
}) => {
  try {
    const response = await fetch('https://hash-backend-eight.vercel.app/api/screen6', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userEmail, ...data }),
    });
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    return await response.json();
  } catch (error) {
    console.error('[OnboardingService] Error saving screen6 data:', error);
    throw error;
  }
};

export const fetchFamilyMembers = async (userEmail: string) => {
  try {
    const response = await fetch(
      `https://hash-backend-eight.vercel.app/api/screen8?user_id=${encodeURIComponent(userEmail)}`
    );
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    const data = await response.json();
    return data.map((member: any) => ({
      id: member.id.toString(),
      name: member.name,
      relationship: member.relationship,
      age: member.age ? member.age.toString() : undefined
    }));
  } catch (error) {
    console.error('[OnboardingService] Error fetching family members:', error);
    throw error;
  }
};

export const addFamilyMember = async (userEmail: string, data: { name: string; relationship: string; age?: number }) => {
  try {
    const response = await fetch('https://hash-backend-eight.vercel.app/api/screen8', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userEmail, ...data }),
    });
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    const result = await response.json();
    return {
      id: result.data.id.toString(),
      name: result.data.name,
      relationship: result.data.relationship,
      age: result.data.age ? result.data.age.toString() : undefined
    };
  } catch (error) {
    console.error('[OnboardingService] Error adding family member:', error);
    throw error;
  }
};

export const removeFamilyMember = async (userEmail: string, memberId: string) => {
  try {
    const response = await fetch(
      `https://hash-backend-eight.vercel.app/api/screen8?id=${memberId}&user_id=${encodeURIComponent(userEmail)}`,
      { method: 'DELETE' }
    );
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    return true;
  } catch (error) {
    console.error('[OnboardingService] Error removing family member:', error);
    throw error;
  }
}; 