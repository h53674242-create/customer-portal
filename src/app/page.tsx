import { redirect } from 'next/navigation';

// Root page - middleware handles actual redirect logic
// This is a fallback that redirects to login
export default function Home() {
  redirect('/auth/login');
}
