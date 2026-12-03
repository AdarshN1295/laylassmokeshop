import { useState } from 'react';
import { Lock, MonitorSmartphone, Shield } from 'lucide-react';
import ChangePasswordPanel from '../page/ChangePasswordPanel';
import SessionsPanel from '../page/SessionsPanel';
import { useAuth } from '../auth/AuthContext';

export default function Security() {
  const { admin } = useAuth();
  const [panel, setPanel] = useState(null);
  return <div className="space-y-5">
    <section className="rounded-2xl border border-gray-100 bg-admin-panel p-6">
      <Shield className="mb-3 h-7 w-7 text-emerald-600" />
      <h2 className="text-xl font-semibold">Account security</h2>
      <p className="mt-2 text-sm text-gray-500">Manage your password and signed-in devices.</p>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <button onClick={() => setPanel('password')} className="rounded-xl border border-gray-200 p-5 text-left hover:bg-gray-50"><Lock className="mb-3 h-5 w-5" /><span className="block font-medium">Change password</span><span className="mt-1 block text-sm text-gray-500">Update your admin account password.</span></button>
        <button onClick={() => setPanel('sessions')} className="rounded-xl border border-gray-200 p-5 text-left hover:bg-gray-50"><MonitorSmartphone className="mb-3 h-5 w-5" /><span className="block font-medium">Signed-in devices</span><span className="mt-1 block text-sm text-gray-500">Review and manage your active sessions.</span></button>
      </div>
    </section>
    <section className="rounded-2xl border border-dashed border-gray-200 bg-admin-panel p-6"><h3 className="font-semibold">Additional security settings</h3><p className="mt-2 text-sm text-gray-500">Future security features will appear here as they are added.</p></section>
    {panel === 'password' && <ChangePasswordPanel email={admin?.email} onClose={() => setPanel(null)} />}
    {panel === 'sessions' && <SessionsPanel onClose={() => setPanel(null)} />}
  </div>;
}
