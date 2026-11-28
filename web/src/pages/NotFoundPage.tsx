import { Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../components/ui';

export function NotFoundPage() {
  return (
    <div className="card">
      <EmptyState
        icon={Compass}
        title="Page not found"
        action={
          <Link to="/" className="text-sm font-medium text-indigo-600 hover:underline">
            Back to overview
          </Link>
        }
      >
        The page you're looking for doesn't exist.
      </EmptyState>
    </div>
  );
}
