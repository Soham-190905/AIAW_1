import { Role } from '@event-portal/shared';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { HomeRedirect } from '../features/auth/HomeRedirect';
import { RequireAuth } from '../features/auth/RequireAuth';
import { RequireRole } from '../features/auth/RequireRole';
import { AppLayout } from './AppLayout';
import DashboardPage from '../pages/DashboardPage';
import EventDetailsPage from '../pages/EventDetailsPage';
import EventListPage from '../pages/EventListPage';
import EventRegistrationPage from '../pages/EventRegistrationPage';
import ForbiddenPage from '../pages/ForbiddenPage';
import LoginPage from '../pages/LoginPage';
import MyEventsPage from '../pages/MyEventsPage';
import NotFoundPage from '../pages/NotFoundPage';
import OrganizerEventCreatePage from '../pages/OrganizerEventCreatePage';
import OrganizerEventEditPage from '../pages/OrganizerEventEditPage';
import ParticipantListPage from '../pages/ParticipantListPage';
import SignupPage from '../pages/SignupPage';

/** The routes without the browser router, so tests can open any path. */
export function AppRoutes() {
  return (
    <AppLayout>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route element={<RequireAuth />}>
          <Route path="/" element={<HomeRedirect />} />
          <Route path="/events" element={<EventListPage />} />
          <Route path="/events/:id" element={<EventDetailsPage />} />
          <Route
            element={
              <RequireRole role={Role.ORGANIZER} fallback={<Navigate to="/events" replace />} />
            }
          >
            <Route path="/dashboard" element={<DashboardPage />} />
          </Route>
          <Route element={<RequireRole role={Role.PARTICIPANT} fallback={<ForbiddenPage />} />}>
            <Route path="/events/:id/register" element={<EventRegistrationPage />} />
          </Route>
          <Route element={<RequireRole role={Role.ORGANIZER} fallback={<ForbiddenPage />} />}>
            <Route path="/organizer/events" element={<MyEventsPage />} />
            <Route path="/organizer/events/new" element={<OrganizerEventCreatePage />} />
            <Route path="/organizer/events/:id/edit" element={<OrganizerEventEditPage />} />
            <Route path="/organizer/events/:id/registrations" element={<ParticipantListPage />} />
          </Route>
        </Route>
        <Route path="/403" element={<ForbiddenPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AppLayout>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
