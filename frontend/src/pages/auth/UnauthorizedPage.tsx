import PageShell from '../../components/common/PageShell';
import { Icon } from '../../components/common/ui';

export default function UnauthorizedPage() {
  return (
    <PageShell title="Access Denied" subtitle="You don't have permission to access this page">
      <div className="min-h-screen flex items-center justify-center p-8">
        <div className="text-center">
          <Icon name="fa-ban" className="w-16 h-16 text-zinc-400 mb-4" />
          <h2 className="text-2xl font-bold mb-2">Access Denied</h2>
          <p className="text-zinc-500 mb-6">You don't have permission to access this page.</p>
          <button
            onClick={() => window.history.back()}
            className="btn btn-primary"
          >
            Go Back
          </button>
        </div>
      </div>
    </PageShell>
  );
}