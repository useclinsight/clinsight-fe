import Link from 'next/link';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { Badge, Card, CardContent } from '@clinsight/ui';

import { VerificationActions } from '@/components/VerificationActions';
import { adminFetch } from '@/lib/admin-api';

type Document = {
  id: string;
  document_type: string;
  filename: string;
  file_size: number;
  mime_type: string;
  created_at: string;
};

const DOCUMENT_LABELS: Record<string, string> = {
  medical_license: 'Medical license',
  government_id: 'Identity document (passport photograph)',
  board_certification: 'Board certification',
};
type Request = {
  id: string;
  doctor_name: string;
  doctor_email: string;
  license_number: string;
  issuing_state: string;
  license_expiry_date: string;
  specialty: string;
  status: string;
  rejection_reason: string | null;
  created_at: string;
  documents: Document[];
};

export default async function VerificationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let request: Request | null = null;
  let error = '';
  try {
    const response = await adminFetch(`/api/v1/admin/doctor-requests/${id}`);
    const data = (await response.json()) as { status?: string; message?: string; data?: Request };
    if (!response.ok || !data.data) error = data.message ?? 'Unable to load this request.';
    else request = data.data;
  } catch {
    error = 'Unable to reach the clinical API.';
  }

  return (
    <div className="space-y-6">
      <Link href="/verifications" className="inline-flex items-center gap-1 text-sm text-[#1565c0]">
        <ArrowLeft className="h-4 w-4" /> Back to verifications
      </Link>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {request ? (
        <Card>
          <CardContent className="space-y-6 p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-3">
                  <h2 className="text-xl font-semibold text-gray-900">{request.doctor_name}</h2>
                  <Badge variant={request.status === 'approved' ? 'success' : request.status === 'rejected' ? 'destructive' : 'warning'}>
                    {request.status}
                  </Badge>
                </div>
                <p className="mt-1 text-sm text-gray-500">{request.doctor_email} · {request.specialty}</p>
              </div>
              {request.status === 'pending' ? <VerificationActions id={request.id} name={request.doctor_name} /> : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div><p className="text-xs text-gray-500">License number</p><p className="font-mono text-sm">{request.license_number}</p></div>
              <div><p className="text-xs text-gray-500">Issuing state</p><p className="text-sm">{request.issuing_state}</p></div>
              <div><p className="text-xs text-gray-500">Expiry</p><p className="text-sm">{new Date(request.license_expiry_date).toLocaleDateString()}</p></div>
            </div>
            {request.rejection_reason ? <p className="text-sm text-red-700">Reason: {request.rejection_reason}</p> : null}

            <div>
              <h3 className="text-sm font-semibold text-gray-900">Submitted credentials</h3>
              {request.documents.length === 0 ? (
                <p className="mt-2 text-sm text-gray-500">No documents were attached to this application.</p>
              ) : (
                <div className="mt-3 grid gap-2">
                  {request.documents.map((document) => (
                    <a
                      key={document.id}
                      href={`/api/admin/documents/${document.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm hover:bg-gray-100"
                    >
                      <span className="flex items-center gap-2 font-medium text-gray-800">
                        <ExternalLink className="h-4 w-4 text-gray-400" />
                        {document.filename || document.document_type}
                      </span>
                      <span className="text-xs text-gray-500">
                        {DOCUMENT_LABELS[document.document_type] ?? document.document_type}
                      </span>
                    </a>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
