import { AuthForm } from '@/features/auth/auth-form';
export default function Signup() {
  return (
    <div className="auth-wrap">
      <div className="auth-story">
        <p className="eyebrow">GATHER. SHUFFLE. PLAY.</p>
        <h1>
          GOOD GAMES
          <br />
          START WITH
          <br />
          <span className="accent">GOOD PEOPLE.</span>
        </h1>
      </div>
      <AuthForm signup />
    </div>
  );
}
