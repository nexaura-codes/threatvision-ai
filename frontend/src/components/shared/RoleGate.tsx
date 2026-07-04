import React from 'react';
import { useAuthStore } from '../../store/authStore';

interface RoleGateProps {
  children: React.ReactNode;
  allowedRoles: ('guest' | 'community_member' | 'researcher' | 'moderator' | 'admin')[];
  fallback?: React.ReactNode;
}

export const RoleGate: React.FC<RoleGateProps> = ({ 
  children, 
  allowedRoles, 
  fallback = (
    <div className="flex flex-col items-center justify-center rounded-lg border border-red-500/20 bg-red-500/10 p-6 text-center text-red-200">
      <h3 className="text-lg font-bold">Access Denied</h3>
      <p className="mt-2 text-sm text-red-300">You do not have permission to view this section.</p>
    </div>
  )
}) => {
  const { user } = useAuthStore();

  if (!user || !allowedRoles.includes(user.role)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
};
