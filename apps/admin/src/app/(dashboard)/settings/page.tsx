import { Card, CardContent, CardHeader, CardTitle, CardDescription, Badge } from '@clinsight/ui';

import { adminFetch } from '@/lib/admin-api';

export default async function AdminSettingsPage() {
  let healthy = false;
  let statusCode = 0;
  try {
    const response = await adminFetch('/api/v1/health');
    statusCode = response.status;
    healthy = response.ok;
  } catch {
    healthy = false;
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-gray-900">
          Platform Settings &amp; Security
        </h2>
        <p className="text-sm text-gray-500">Current backend connection status.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>System Health &amp; API Connection</CardTitle>
          <CardDescription>Current status of the backend clinical API.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className={`flex items-center justify-between rounded-lg border p-4 ${healthy ? 'border-emerald-100 bg-emerald-50' : 'border-red-100 bg-red-50'}`}>
            <div>
              <p className={`text-sm font-semibold ${healthy ? 'text-emerald-900' : 'text-red-900'}`}>Clinical API</p>
              <p className={`text-xs ${healthy ? 'text-emerald-700' : 'text-red-700'}`}>
                HTTP {statusCode || 'unreachable'}
              </p>
            </div>
            <Badge variant={healthy ? 'success' : 'destructive'}>{healthy ? 'Operational' : 'Unavailable'}</Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
