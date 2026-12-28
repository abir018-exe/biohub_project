'use client';

import { useStudentProfile } from './profile-completion-provider';

export function EditProfileButton() {
  const { openProfileModal, isProfileComplete } = useStudentProfile();

  return (
    <button
      type="button"
      onClick={() => openProfileModal()}
      className="w-full mt-3 py-2.5 rounded-xl bg-white/10 border border-white/15 text-sm font-semibold text-white hover:bg-lime hover:text-navy transition-colors"
    >
      {isProfileComplete ? 'Edit Profile' : 'Complete Profile'}
    </button>
  );
}
