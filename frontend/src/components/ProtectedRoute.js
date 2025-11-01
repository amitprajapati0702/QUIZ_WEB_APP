// frontend/src/components/ProtectedRoute.js
import React from "react";
import { Navigate } from "react-router-dom";

export default function ProtectedRoute({ children, isAuthenticated, authInitialized }) {
  // While we are waiting for the app to silently refresh the access token,
  // don't redirect to login immediately; show nothing (or a loader) so the
  // refresh can complete and restore session automatically.
  if (!authInitialized) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
}
