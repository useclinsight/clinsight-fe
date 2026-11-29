import {
  Card, CardContent, Badge, Table, TableHeader, TableRow, TableHead,
  TableBody, TableCell, Input,
} from '@clinsight/ui';

import { adminFetch } from '@/lib/admin-api';

type Patient = {
  id: string;
  name: string;
  email: string;
  records_count: number;
  created_at: string;
  is_active: boolean;
};

export default async function AdminUsersPage() {
  let patients: Patient[] = [];
  let total = 0;
  let error = '';
  try {
    const response = await adminFetch('/api/v1/admin/patients?limit=100');
    const data = (await response.json()) as {
      status?: string;
      message?: string;
      data?: { items: Patient[]; total: number };
    };
    if (!response.ok || !data.data) error = data.message ?? 'Unable to load patients.';
    else {
      patients = data.data.items;
      total = data.data.total;
    }
  } catch {
    error = 'Unable to reach the clinical API.';
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-gray-900">Patient Directory</h2>
          <p className="text-sm text-gray-500">Registered patients on Clinsight ({total}).</p>
        </div>
        <Input placeholder="Search patient by name or email..." className="w-64" />
      </div>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Patient</TableHead><TableHead>Lab Reports</TableHead>
                <TableHead>Member Since</TableHead><TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {patients.length === 0 ? (
                <TableRow><TableCell colSpan={4} className="p-6 text-center text-sm text-gray-500">No patients found.</TableCell></TableRow>
              ) : patients.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="font-medium text-gray-900">
                    <div><p>{u.name}</p><p className="text-xs text-gray-400">{u.email}</p></div>
                  </TableCell>
                  <TableCell>{u.records_count}</TableCell>
                  <TableCell className="text-gray-500">{new Date(u.created_at).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <Badge variant={u.is_active ? 'success' : 'destructive'}>
                      {u.is_active ? 'Active' : 'Disabled'}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
