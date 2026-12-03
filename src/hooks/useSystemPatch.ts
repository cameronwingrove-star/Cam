import { useState, useCallback } from 'react';
import { useToast } from '../components/toast/ToastContext';

export interface SystemPatch {
  type: 'css' | 'config' | 'logic';
  target: string;
  value: any;
  description: string;
}

export const useSystemPatch = () => {
  const toast = useToast();

  const applyPatch = useCallback((patch: SystemPatch) => {
    console.log('Applying system patch:', patch);
    
    // In a real scenario, this would dynamically update the application state or inject styles
    // For now, we simulate applying the patch and notify the user
    toast.success(
      'System Patch Applied',
      `${patch.description} (Target: ${patch.target})`
    );
    
    // Note: Actual dynamic logic injection is complex and security-sensitive.
    // For this demonstration, we focus on the UI/Feedback loop.
  }, [toast]);

  const detectAndApplyPatches = useCallback((reply: string) => {
    const patchMatches = reply.matchAll(/```system-patch\s*([\s\S]*?)\s*```/g);
    let cleanedReply = reply;
    
    for (const match of patchMatches) {
      try {
        const patch: SystemPatch = JSON.parse(match[1]);
        applyPatch(patch);
        cleanedReply = cleanedReply.replace(match[0], '');
      } catch (e) {
        console.error('Failed to parse system patch:', e);
      }
    }
    
    return cleanedReply.trim();
  }, [applyPatch]);

  return { detectAndApplyPatches };
};
