import { GuestPage } from '../features/auth/GuestPage';
import { LoginForm } from '../features/auth/LoginForm';

export default function LoginPage() {
  return (
    <GuestPage
      title="Login"
      other={{ question: 'No account yet?', label: 'Sign up', to: '/signup' }}
    >
      <LoginForm />
    </GuestPage>
  );
}
