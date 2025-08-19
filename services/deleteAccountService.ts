const API_URL = 'http://192.168.1.8:3000/api/delete-account';

export interface DeleteAccountResult {
  success: boolean;
  message: string;
  deletedTables?: string[];
  errors?: string[];
  user_id?: string;
}

export const deleteAccountService = {
  async deleteAccount(userId: string): Promise<DeleteAccountResult> {
    try {
      console.log('[DeleteAccountService] Starting account deletion for user:', userId);
      
      const response = await fetch(`${API_URL}?user_id=${encodeURIComponent(userId)}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        console.error('[DeleteAccountService] API Error Response:', errorData);
        throw new Error(`Failed to delete account: ${errorData.error || response.statusText}`);
      }

      const result = await response.json();
      console.log('[DeleteAccountService] Account deletion result:', result);
      
      return result;
    } catch (error) {
      console.error('[DeleteAccountService] Error deleting account:', error);
      throw error;
    }
  },

  // Helper method to check if deletion was successful
  isDeletionSuccessful(result: DeleteAccountResult): boolean {
    return result.success === true && (!result.errors || result.errors.length === 0);
  },

  // Helper method to get user-friendly error message
  getErrorMessage(result: DeleteAccountResult): string {
    if (result.success) {
      if (result.errors && result.errors.length > 0) {
        return `Account deleted with some issues: ${result.errors.join(', ')}`;
      }
      return 'Account deleted successfully';
    }
    
    return result.message || 'Failed to delete account';
  }
}; 