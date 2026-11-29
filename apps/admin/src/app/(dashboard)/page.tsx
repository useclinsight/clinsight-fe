import Link from 'next/link';
import { Stethoscope, Users, FileCheck2, ClipboardList, ArrowRight } from 'lucide-react';
import {
  Card, CardContent, CardHeader, CardTitle, Badge, Button,
  Table, TableHeader, TableRow, TableHead, TableBody, TableCell,
} from '@clinsight/ui';

import { adminFetch } from '@/lib/admin-api';

type Stats = {
  total_patients: number;
  total_doctors: number;
  pending_verifications: number;
  approved_doctors: number;
  total_cases: number;
  completed_cases: number;
};
type PendingRequest = {
  id: string;
  doctor_name: string;
  doctor_email: string;
  license_number: string;
  specialty: string;
  created_at: string;
};

export default async function AdminOverviewPage() {
  let stats: Stats | null = null;
  let pending: PendingRequest[] = [];
  let error = '';
  try {
    const [statsRes, pendingRes] = await Promise.all([
      adminFetch('/api/v1/admin/stats'),
      adminFetch('/api/v1/admin/doctor-requests?status=pending&limit=5'),
    ]);
    const statsJson = (await statsRes.json()) as { status?: string; data?: Stats };
    const pendingJson = (await pendingRes.json()) as {
      status?: string;
      data?: { items: PendingRequest[] };
    };
    if (!statsRes.ok || !statsJson.data) error = 'Unable to load platform statistics.';
    else stats = statsJson.data;
    if (pendingRes.ok && pendingJson.data) pending = pendingJson.data.items;
  } catch {
    error = 'Unable to reach the clinical API.';
  }

  const metrics = [
    { label: 'Total Doctors', value: stats?.total_doctors ?? '—', subtext: 'registered', icon: Stethoscope, color: 'text-blue-600 bg-blue-50' },
    { label: 'Active Patients', value: stats?.total_patients ?? '—', subtext: 'registered', icon: Users, color: 'text-emerald-600 bg-emerald-50' },
    { label: 'Pending Verifications', value: stats?.pending_verifications ?? '—', subtext: 'action required', icon: FileCheck2, color: 'text-amber-600 bg-amber-50' },
    { label: 'Completed Analyses', value: stats?.completed_cases ?? '—', subtext: `of ${stats?.total_cases ?? '—'} total`, icon: ClipboardList, color: 'text-purple-600 bg-purple-50' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-gray-900">Admin Control Center</h2>
        <p className="mt-1 text-sm text-gray-500">Platform overview, credential review queues, and system activity.</p>
        {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <Card key={m.label}>
              <CardContent className="flex items-center gap-4 p-6">
                <div className={`rounded-xl p-3 ${m.color}`}><Icon className="h-6 w-6" /></div>
                <div>
                  <p className="text-sm font-medium text-gray-500">{m.label}</p>
                  <p className="text-2xl font-bold text-gray-900">{m.value}</p>
                  <p className="mt-0.5 text-xs text-gray-400">{m.subtext}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base font-semibold">Doctor Credential Verification Queue</CardTitle>
            <p className="mt-1 text-xs text-gray-500">Doctors awaiting credential approval to practice on Clinsight.</p>
          </div>
          <Link href="/verifications">
            <Button size="sm" variant="outline" className="gap-1">View All <ArrowRight className="h-3 w-3" /></Button>
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Doctor Name</TableHead><TableHead>Specialty</TableHead>
                <TableHead>License #</TableHead><TableHead>Submitted</TableHead>
                <TableHead>Status</TableHead><TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pending.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="p-6 text-center text-sm text-gray-500">No pending verification requests.</TableCell></TableRow>
              ) : pending.map((doc) => (
                <TableRow key={doc.id}>
                  <TableCell className="font-medium text-gray-900">
                    <div><p>{doc.doctor_name}</p><p className="text-xs text-gray-400">{doc.doctor_email}</p></div>
                  </TableCell>
                  <TableCell>{doc.specialty}</TableCell>
                  <TableCell className="font-mono text-xs">{doc.license_number}</TableCell>
                  <TableCell className="text-gray-500">{new Date(doc.created_at).toLocaleDateString()}</TableCell>
                  <TableCell><Badge variant="warning">Pending Review</Badge></TableCell>
                  <TableCell className="text-right">
                    <Link href={`/verifications/${doc.id}`}>
                      <Button size="xs" variant="brand">Review credentials</Button>
                    </Link>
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
