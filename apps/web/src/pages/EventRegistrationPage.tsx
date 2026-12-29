import { LoadingState } from '../shared/components';
import { RegistrationWizard } from '../features/registrations/RegistrationWizard/RegistrationWizard';
import { useAuth } from '../features/auth/useAuth';

export default function EventRegistrationPage() {
  const { status, user } = useAuth();

  if (status !== 'authenticated' || !user) {
    return <LoadingState label="Loading your account" />;
  }

  return (
    <main>
      <RegistrationWizard user={user} />
    </main>
  );
}
