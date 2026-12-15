'use client';

import React, { createContext, useContext, useEffect, useState, PropsWithChildren } from 'react';
import {
  clearVerificationStorage,
  loadVerificationDraft,
  loadVerificationFiles,
  saveVerificationDraft,
  saveVerificationFiles,
  type VerificationDraftFiles,
  type VerificationDraftTextFields,
} from '@/lib/verification-storage';

interface VerificationState {
  specialization: string;
  yearsOfExperience: string;
  hospitalName: string;
  address: string;
  city: string;
  state: string;
  passportPhoto: File | null;
  nin: string;
  licenseExpiryDate: string;
  medicalDegree: File | null;
  mdcnLicense: File | null;
}

interface VerificationContextType {
  state: VerificationState;
  isHydrated: boolean;
  updateState: (updates: Partial<VerificationState>) => void;
  clearState: () => void;
}

const defaultState: VerificationState = {
  specialization: '',
  yearsOfExperience: '',
  hospitalName: '',
  address: '',
  city: '',
  state: '',
  passportPhoto: null,
  nin: '',
  licenseExpiryDate: '',
  medicalDegree: null,
  mdcnLicense: null,
};

const VerificationContext = createContext<VerificationContextType | undefined>(undefined);

export function VerificationProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<VerificationState>(defaultState);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    let active = true;

    async function hydrate() {
      const draftText = loadVerificationDraft();
      const draftFiles = await loadVerificationFiles();
      if (!active) return;

      setState((prev) => ({
        ...prev,
        ...draftText,
        ...draftFiles,
      }));
      setIsHydrated(true);
    }

    void hydrate();

    return () => {
      active = false;
    };
  }, []);

  const updateState = (updates: Partial<VerificationState>) => {
    setState((prev) => ({ ...prev, ...updates }));

    const textUpdates: Partial<VerificationDraftTextFields> = {};
    const fileUpdates: Partial<VerificationDraftFiles> = {};

    if ('specialization' in updates) textUpdates.specialization = updates.specialization;
    if ('yearsOfExperience' in updates) textUpdates.yearsOfExperience = updates.yearsOfExperience;
    if ('hospitalName' in updates) textUpdates.hospitalName = updates.hospitalName;
    if ('address' in updates) textUpdates.address = updates.address;
    if ('city' in updates) textUpdates.city = updates.city;
    if ('state' in updates) textUpdates.state = updates.state;
    if ('nin' in updates) textUpdates.nin = updates.nin;
    if ('licenseExpiryDate' in updates) textUpdates.licenseExpiryDate = updates.licenseExpiryDate;

    if ('passportPhoto' in updates) fileUpdates.passportPhoto = updates.passportPhoto ?? null;
    if ('medicalDegree' in updates) fileUpdates.medicalDegree = updates.medicalDegree ?? null;
    if ('mdcnLicense' in updates) fileUpdates.mdcnLicense = updates.mdcnLicense ?? null;

    if (Object.keys(textUpdates).length > 0) {
      saveVerificationDraft(textUpdates);
    }
    if (Object.keys(fileUpdates).length > 0) {
      void saveVerificationFiles(fileUpdates);
    }
  };

  const clearState = () => {
    setState(defaultState);
    void clearVerificationStorage();
  };

  return (
    <VerificationContext.Provider value={{ state, isHydrated, updateState, clearState }}>
      {children}
    </VerificationContext.Provider>
  );
}

export function useVerification() {
  const context = useContext(VerificationContext);
  if (!context) {
    throw new Error('useVerification must be used within a VerificationProvider');
  }
  return context;
}
