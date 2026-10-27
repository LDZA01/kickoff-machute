import { AuthForm } from '@/features/auth/auth-form';
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return (
    <div className="auth-wrap">
      <div className="auth-story">
        <p className="eyebrow">LESS ADMIN. MORE FOOTBALL.</p>
        <h1>
          YOUR PEOPLE.
          <br />
          YOUR PITCH.
          <br />
          <span className="accent">YOUR GAME.</span>
        </h1>
      </div>
      <AuthForm next={next} />
    </div>
  );
}
