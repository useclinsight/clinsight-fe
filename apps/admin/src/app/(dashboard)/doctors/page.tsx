import {
  Card, CardContent, Badge, Table, TableHeader, TableRow, TableHead,
  TableBody, TableCell, Input,
} from '@clinsight/ui';

import { adminFetch } from '@/lib/admin-api';

type Doctor = {
  id: string;
  name: string;
  email: string;
  specialty: string | null;
  license_number: string | null;
  verification_status: string | null;
  completed_reviews: number;
  created_at: string;
};

export default async function AdminDoctorsDirectoryPage() {
  let doctors: Doctor[] = [];
  let total = 0;
  let error = '';
  try {
    const response = await adminFetch('/api/v1/admin/doctors?limit=100');
    const data = (await response.json()) as {
      status?: string;
      message?: string;
      data?: { items: Doctor[]; total: number };
    };
    if (!response.ok || !data.data) error = data.message ?? 'Unable to load doctors.';
    else {
      doctors = data.data.items;
      total = data.data.total;
    }
  } catch {
    error = 'Unable to reach the clinical API.';
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-gray-900">Registered Doctors</h2>
          <p className="text-sm text-gray-500">Verified clinicians on the Clinsight platform ({total}).</p>
        </div>
        <Input placeholder="Search doctor by name or specialty..." className="w-64" />
      </div>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Doctor Name</TableHead><TableHead>Specialty</TableHead>
                <TableHead>License #</TableHead><TableHead>Reviews Done</TableHead>
                <TableHead>Joined</TableHead><TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {doctors.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="p-6 text-center text-sm text-gray-500">No doctors found.</TableCell></TableRow>
              ) : doctors.map((doc) => (
                <TableRow key={doc.id}>
                  <TableCell className="font-medium text-gray-900">
                    <div><p>{doc.name}</p><p className="text-xs text-gray-400">{doc.email}</p></div>
                  </TableCell>
                  <TableCell>{doc.specialty ?? '—'}</TableCell>
                  <TableCell className="font-mono text-xs">{doc.license_number ?? '—'}</TableCell>
                  <TableCell>{doc.completed_reviews}</TableCell>
                  <TableCell className="text-gray-500">{new Date(doc.created_at).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <Badge variant={doc.verification_status === 'approved' ? 'success' : 'warning'}>
                      {doc.verification_status ?? 'unverified'}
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
