import { GuestPage } from '../features/auth/GuestPage';
import { SignupForm } from '../features/auth/SignupForm';

export default function SignupPage() {
  return (
    <GuestPage
      title="Sign up"
      other={{ question: 'Already have an account?', label: 'Log in', to: '/login' }}
    >
      <SignupForm />
    </GuestPage>
  );
}
