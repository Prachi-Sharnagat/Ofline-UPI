import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { PublicLayout } from '../layouts/PublicLayout';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { PublicRoute } from './PublicRoute';

import { Landing } from '../pages/Landing';
import { Login } from '../pages/Login';
import { Register } from '../pages/Register';

import { Dashboard } from '../pages/Dashboard';
import { Wallet } from '../pages/Wallet';
import { SendMoney } from '../pages/SendMoney';
import { ReceiveMoney } from '../pages/ReceiveMoney';
import { NearbyDevices } from '../pages/NearbyDevices';
import { Transactions } from '../pages/Transactions';
import { OfflineQueue } from '../pages/OfflineQueue';
import { SecurityCenter } from '../pages/SecurityCenter';
import { Settings } from '../pages/Settings';
import { NotFound } from '../pages/NotFound';

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* 1. Public Routes Wrapped in PublicLayout */}
      <Route element={<PublicLayout />}>
        {/* Root Landing Page - accessible to everyone */}
        <Route path="/" element={<Landing />} />

        {/* Public-only routes: redirect authenticated users to /dashboard */}
        <Route element={<PublicRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>
      </Route>

      {/* 2. Protected Routes: Unauthenticated users are redirected to /login */}
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/wallet" element={<Wallet />} />
          <Route path="/send" element={<SendMoney />} />
          <Route path="/receive" element={<ReceiveMoney />} />
          <Route path="/nearby-devices" element={<NearbyDevices />} />
          <Route path="/transactions" element={<Transactions />} />
          <Route path="/offline-queue" element={<OfflineQueue />} />
          <Route path="/security" element={<SecurityCenter />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
      </Route>

      {/* 3. 404 Page for Unknown Routes */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};
